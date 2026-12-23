import { openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export const MODEL_ENV = "OPENAI_MODEL";

/**
 * The model this feature calls, read from configuration rather than the
 * request.
 *
 * Reading it per request rather than at import time is what keeps `/health`
 * answering while the AI configuration is missing or wrong: only the AI route
 * ever asks for this value. `@supabase/server` and `@ai-sdk/openai` read the
 * rest of the server's environment themselves, so this file does not repeat
 * those names. Workers fills `process.env` from the Worker's own variables and
 * secrets.
 */
export function resolveModel(): LanguageModel {
  const modelId = process.env[MODEL_ENV]?.trim();

  if (!modelId) {
    throw new Error(
      `${MODEL_ENV} is not set. Set it in apps/api/cloudflare.config.ts.`
    );
  }

  return openai(modelId);
}
