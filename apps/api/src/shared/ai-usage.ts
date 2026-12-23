import type { Context } from "hono";
import { PostHog } from "posthog-node";

import { readTelemetryEnv } from "./telemetry-env";

export interface AiUsage {
  /** Which part of the product asked, such as `chat`. */
  feature: string;
  inputTokens: number | undefined;
  latencySeconds: number;
  model: string;
  outputTokens: number | undefined;
  provider: string;
  userId: string;
}

export type RecordAiUsage = (c: Context, usage: AiUsage) => void;

/**
 * Sends one finished model call to PostHog, which works out its cost from the
 * model and the token counts. The conversation itself is never sent.
 *
 * `waitUntil` keeps the Worker alive until the event is out without making the
 * person wait for it, and a failed send never reaches them.
 */
export const recordAiUsage: RecordAiUsage = (c, usage) => {
  const { POSTHOG_HOST, POSTHOG_PROJECT_TOKEN } = readTelemetryEnv();
  const posthog = new PostHog(POSTHOG_PROJECT_TOKEN, { host: POSTHOG_HOST });

  c.executionCtx.waitUntil(
    posthog
      .captureAiImmediate({
        distinctId: usage.userId,
        event: "$ai_generation",
        properties: {
          $ai_input_tokens: usage.inputTokens,
          $ai_latency: usage.latencySeconds,
          $ai_model: usage.model,
          $ai_output_tokens: usage.outputTokens,
          $ai_provider: usage.provider,
          $ai_trace_id: crypto.randomUUID(),
          environment: process.env.SENTRY_ENVIRONMENT,
          feature: usage.feature,
        },
      })
      .catch((error: unknown) => {
        console.error(
          "AI usage was not recorded:",
          error instanceof Error ? error.message : "unknown error"
        );
      })
  );
};
