import { withSentry } from "@sentry/cloudflare";

import { createApp } from "./app";
import { recordAiUsage } from "./shared/ai-usage";
import { readTelemetryEnv } from "./shared/telemetry-env";

/**
 * The deployed server. Workers calls the `fetch` of the default export, which
 * is what a Hono app already is. Sentry wraps it so that a failure recorded
 * with `logRequestFailure` also arrives there with the request it belongs to.
 *
 * Reading the environment here makes every request fail while a value is
 * missing, `/health` included, so a deployment that would report nothing is
 * caught by the first health check.
 */
export default withSentry(
  () => ({
    // Sentry collects request bodies unless told not to, and the body of a chat
    // request is the person's whole conversation.
    dataCollection: { httpBodies: [], userInfo: false },
    dsn: readTelemetryEnv().SENTRY_DSN,
  }),
  createApp({ recordAiUsage })
);
