import { getMobileEnv } from "@env";
import Storage from "expo-sqlite/kv-store";
import { PostHog } from "posthog-react-native";

import { telemetryEnvironment } from "./environment";

/**
 * Read synchronously, so the client knows who it last saw the moment it is
 * created. With the async methods it answers with an empty id until the file is
 * loaded, and the first sign-out check and screen would run before that.
 */
const storage = {
  getItem: (key: string) => Storage.getItemSync(key),
  removeItem: (key: string) => {
    Storage.removeItemSync(key);
  },
  setItem: (key: string, value: string) => Storage.setItemSync(key, value),
};

let client: PostHog | undefined;

/**
 * The app's one PostHog client, created on first use for the same reason as
 * the Supabase client. Opening, closing, installing and updating the app are
 * recorded by the SDK itself. Record anything else with `capture`, and never
 * put what a person wrote into an event.
 */
export function getProductAnalytics(): PostHog {
  if (!client) {
    const env = getMobileEnv();

    client = new PostHog(env.EXPO_PUBLIC_POSTHOG_PROJECT_TOKEN, {
      // On every event rather than registered once: `reset` on sign-out would
      // drop a registered property.
      before_send: (event) =>
        event && {
          ...event,
          properties: {
            ...event.properties,
            environment: telemetryEnvironment,
          },
        },
      customStorage: storage,
      host: env.EXPO_PUBLIC_POSTHOG_HOST,
    });
  }

  return client;
}

/**
 * Links what happens from here on to the signed-in account.
 *
 * Signed out, only an identified device is reset. Every reset makes a new
 * anonymous person, so resetting on each signed-out launch would count one
 * visitor as many.
 */
export function setProductAnalyticsUser(userId: string | null): void {
  const analytics = getProductAnalytics();

  if (userId) {
    analytics.identify(userId);
  } else if (analytics.getDistinctId() !== analytics.getAnonymousId()) {
    analytics.reset();
  }
}
