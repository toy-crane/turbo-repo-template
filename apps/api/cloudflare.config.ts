import { bindings, defineConfig } from "cf/config";

import project from "../../package.json" with { type: "json" };
// biome-ignore lint/performance/noNamespaceImport: cf takes a Worker as its whole module.
import * as fixedAi from "./src/fixed-ai.ts" with { type: "cf-worker" };
// biome-ignore lint/performance/noNamespaceImport: cf takes a Worker as its whole module.
import * as api from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode }) => ({
  worker: {
    // Late enough that `request.signal` fires when the app hangs up, which is
    // what stops the model call.
    compatibilityDate: "2026-12-17",
    // `bun run dev <platform> --fixed-ai` is the only thing that passes this
    // mode. A build runs as "production" and never sees the fixed answers.
    entrypoint: mode === "fixed-ai" ? fixedAi : api,
    env: {
      OPENAI_API_KEY: bindings.secret(),
      OPENAI_MODEL: bindings.text("gpt-6-luna"),
      POSTHOG_HOST: bindings.secret(),
      POSTHOG_PROJECT_TOKEN: bindings.secret(),
      SENTRY_DSN: bindings.secret(),
      // Sentry reads this name itself.
      SENTRY_ENVIRONMENT: bindings.text(
        mode === "production" ? "production" : "development"
      ),
      // Public values, but every project and environment has its own.
      SUPABASE_JWKS_URL: bindings.secret(),
      SUPABASE_PUBLISHABLE_KEY: bindings.secret(),
      SUPABASE_URL: bindings.secret(),
    },
    // Taken from the project name, so `bun run setup` renames the Worker too.
    // Two apps that share a name in one Cloudflare account would deploy over
    // each other.
    name: `${project.name}-api`,
    observability: { enabled: true, traces: { enabled: true } },
  },
}));
