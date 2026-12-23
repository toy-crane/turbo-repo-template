import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      config: true,
      // These win over `.env.local`, so a test never sees a real key.
      miniflare: {
        bindings: {
          OPENAI_API_KEY: "test-openai-key",
          OPENAI_MODEL: "test-model",
          POSTHOG_HOST: "https://posthog.test",
          POSTHOG_PROJECT_TOKEN: "test-posthog-token",
          SENTRY_DSN: "https://public@sentry.test/1",
          SUPABASE_JWKS_URL: "https://supabase.test/jwks.json",
          SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
          SUPABASE_URL: "https://supabase.test",
        },
      },
    }),
  ],
  test: {
    include: ["worker-tests/**/*.test.ts"],
    // The first request loads the whole Worker, SDKs included. That alone took
    // longer than the default five seconds on a CI runner.
    testTimeout: 30_000,
  },
});
