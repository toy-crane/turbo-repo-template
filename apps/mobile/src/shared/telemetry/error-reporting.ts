import { getMobileEnv } from "@env";
import { init, setUser } from "@sentry/react-native";

import { telemetryEnvironment } from "./environment";

/**
 * Starts before React mounts, so an error on the very first render is already
 * reported. JavaScript errors and native crashes both go to Sentry.
 *
 * A missing environment variable is not thrown from here. This runs while the
 * root layout's module body evaluates, where no screen could show it; the
 * session provider reads the same environment and opens the setup screen.
 */
export function startErrorReporting(): void {
  let dsn: string;

  try {
    dsn = getMobileEnv().EXPO_PUBLIC_SENTRY_DSN;
  } catch {
    return;
  }

  init({ dsn, environment: telemetryEnvironment });
}

/** The internal account id only, never an email address or a name. */
export function setErrorReportingUser(userId: string | null): void {
  setUser(userId ? { id: userId } : null);
}
