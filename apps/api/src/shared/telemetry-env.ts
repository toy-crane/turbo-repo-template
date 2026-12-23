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
 */
export function readTelemetryEnv() {
  const result = telemetryEnvSchema.safeParse(process.env);

  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join("."));

    throw new Error(
      `Missing or invalid server environment variables: ${names.join(", ")}`
    );
  }

  return result.data;
}
