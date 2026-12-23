import type { OpenAILanguageModelResponsesOptions } from "@ai-sdk/openai";
import { zValidator } from "@hono/zod-validator";
import { setUser } from "@sentry/cloudflare";
import type { SupabaseContext } from "@supabase/server";
import { withSupabase } from "@supabase/server/adapters/hono";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  type LanguageModel,
  streamText,
  toUIMessageStream,
} from "ai";
import { Hono, type MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";

import type { RecordAiUsage } from "../../shared/ai-usage";
import { logRequestAbort, logRequestFailure } from "../../shared/request-log";
import { resolveModel } from "./config";
import { chatRequestSchema } from "./request";

export interface AiChatDependencies {
  /**
   * Authentication middleware for the AI route. Tests replace it to reach the
   * handler without a real Supabase project; nothing else should.
   */
  authMiddleware?: MiddlewareHandler;
  /**
   * The model to call. Left unset, the server reads `OPENAI_MODEL` per
   * request. Tests set it so that they never reach OpenAI.
   */
  model?: LanguageModel;
  /**
   * Reports each finished answer. Only the deployed entry sets it, so the
   * fixed answers of journey tests are not counted as usage.
   */
  recordAiUsage?: RecordAiUsage;
}

export function createAiChatRoutes(dependencies: AiChatDependencies = {}) {
  // Built once per app rather than per request, and applied to the AI route
  // only. An `app.use('*')` middleware would run before route middleware and
  // would take `/health` with it.
  //
  // The secret key override is a workaround, not a configuration choice.
  // `@supabase/server@1.4.1` builds `supabaseAdmin` eagerly for every auth
  // mode, so `auth: "user"` refuses to run without a secret key even though
  // its own docs say one is needed only for `auth: "secret"` or for actually
  // using `supabaseAdmin`. This route does neither, and giving the server a
  // real secret key would hand a route that never needs admin rights the power
  // to bypass every RLS policy. The placeholder keeps that power out of the
  // deployment; if a later route does call `supabaseAdmin`, it fails loudly
  // with this string instead of quietly succeeding. Remove it once the package
  // creates the admin client lazily.
  const requireUser =
    dependencies.authMiddleware ??
    withSupabase({
      auth: "user",
      env: { secretKeys: { default: "unused-ai-chat-never-calls-admin" } },
    });

  const requireCurrentUser = createMiddleware<{
    Variables: { supabaseContext: SupabaseContext; userId: string };
  }>(async (c, next) => {
    const { data, error } = await c.var.supabaseContext.supabase.auth.getUser();

    // Not reaching Supabase Auth says nothing about the person. Answering 401
    // would hide an outage behind what looks like a signed-out app, so it goes
    // to `app.onError`, which records it.
    if (isAuthRetryableFetchError(error)) {
      throw error;
    }

    if (error || !data.user) {
      return c.json({ error: "Unauthorized." }, 401);
    }

    c.set("userId", data.user.id);
    setUser({ id: data.user.id });

    await next();
  });

  return new Hono().post(
    "/",
    requireUser,
    requireCurrentUser,
    // After authentication, so a stranger learns nothing about the body, and
    // before the model, so a bad request never costs a generation.
    zValidator("json", chatRequestSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: "Invalid request body." }, 400);
      }
    }),
    async (c) => {
      const { messages } = c.req.valid("json");

      // The request's own signal: when the app stops generation or the
      // connection drops, the model call stops burning tokens with it.
      const { signal } = c.req.raw;

      // Not `streamText`'s `onAbort`: nobody reads the stream once the app has
      // hung up, so on Workers the request ends before that callback runs.
      signal.addEventListener("abort", () => {
        logRequestAbort(c.req.method, c.req.path);
      });

      const startedAt = Date.now();

      const result = streamText({
        abortSignal: signal,
        messages: await convertToModelMessages(messages),
        model: dependencies.model ?? resolveModel(),
        onEnd: ({ model, totalUsage }) => {
          dependencies.recordAiUsage?.(c, {
            feature: "chat",
            inputTokens: totalUsage.inputTokens,
            latencySeconds: (Date.now() - startedAt) / 1000,
            model: model.modelId,
            outputTokens: totalUsage.outputTokens,
            provider: model.provider,
            userId: c.var.userId,
          });
        },
        // A provider failure after the response has started does not throw, so
        // `app.onError` never sees it. Without this the AI SDK's own default
        // runs `console.error(error)` on an error whose properties carry the
        // request it sent — the person's whole conversation — straight into
        // the server log.
        onError: ({ error }) => {
          logRequestFailure(c.req.method, c.req.path, error);
        },
        providerOptions: {
          openai: {
            // OpenAI keeps every response for later retrieval unless told not
            // to. The app sends the whole conversation each time, so nothing
            // here needs a copy to stay there.
            store: false,
          } satisfies OpenAILanguageModelResponsesOptions,
        },
      });

      // The standalone helpers, not `result.toUIMessageStreamResponse()`: the
      // methods on the result are deprecated in ai 7 and go away in the next
      // major. Same bytes on the wire, and `toUIMessageStream` still masks
      // provider error text by default.
      return createUIMessageStreamResponse({
        stream: toUIMessageStream({
          // Explicit rather than the default: the response contract is text
          // only, and it has to hold whether or not `OPENAI_MODEL` names a
          // reasoning model.
          sendReasoning: false,
          stream: result.stream,
        }),
      });
    }
  );
}
