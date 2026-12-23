import { getMobileEnv } from "@env";
import type { AppType } from "@repo/api";
import { fetch as expoFetch } from "expo/fetch";
import { hc } from "hono/client";

/**
 * `expo/fetch` is what delivers a response in pieces on iOS and Android. The
 * global fetch in React Native waits for the whole body first, which would turn
 * a stream into a single late answer.
 */
export const apiFetch = expoFetch as unknown as typeof globalThis.fetch;

/**
 * The app's typed view of `apps/api`. Paths, requests and responses come from
 * the server's own code, so a change there that the app does not follow fails
 * the type check instead of the running app.
 *
 * The address is one the Simulator and the Emulator have to actually reach, so
 * it stays a value the person sets per machine.
 */
export function createApiClient() {
  return hc<AppType>(getMobileEnv().EXPO_PUBLIC_API_URL, { fetch: apiFetch });
}
