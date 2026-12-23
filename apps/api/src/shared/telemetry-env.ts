import { z } from "zod";

const telemetryEnvSchema = z.object({
  POSTHOG_HOST: z.url(),
  POSTHOG_PROJECT_TOKEN: z.string().trim().min(1),
  SENTRY_DSN: z.url(),
});

/**
 * Where the server reports errors and AI usage. All three are required: a
 * server that quietly reports nothing looks healthy until the day someone
 * needs the report. Only names go into the message, never a value.
 *
 * `bun run dev` passes what it read from `.env.local`, so a missing name stops
 * the session before anything is built.
 */
export function readTelemetryEnv(
  source: Record<string, string | undefined> = process.env
) {
  const result = telemetryEnvSchema.safeParse(source);

  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join("."));

    throw new Error(
      `Missing or invalid server environment variables: ${names.join(", ")}`
    );
  }

  return result.data;
}
