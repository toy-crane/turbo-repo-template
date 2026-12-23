import { useSegments } from "expo-router";
import { useEffect } from "react";

import type { ProtectedArea } from "@/core/navigation/protected-area";
import { useAuthSession } from "@/features/auth/state/auth-session";
import { setErrorReportingUser } from "@/shared/telemetry/error-reporting";
import {
  getProductAnalytics,
  setProductAnalyticsUser,
} from "@/shared/telemetry/product-analytics";

/**
 * The route as the files name it: `/story/[id]`, not `/story/42`. One screen
 * stays one screen in the reports, and no id ends up in them.
 */
function screenName(segments: string[]): string {
  return `/${segments.filter((segment) => !segment.startsWith("(")).join("/")}`;
}

/**
 * Whether the route is one the open area actually shows. For a moment after
 * the area changes the router still names a route of the previous one, or of
 * the app before anyone signed in, and nobody sees that screen.
 */
function isRouteOfArea(group: string | undefined, area: ProtectedArea) {
  switch (area) {
    case "app":
      return group !== "(auth)" && group !== "(onboarding)";
    case "onboarding":
      return group === "(onboarding)";
    case "signedOut":
      return group === "(auth)";
    default:
      return false;
  }
}

/**
 * Tells Sentry and PostHog who is using the app and which screen is open.
 *
 * `area` is null while the update screen covers everything.
 */
export function useTelemetry(area: ProtectedArea | null): void {
  const { session, status } = useAuthSession();
  const userId = session?.user.id ?? null;
  const isUserKnown = status === "signedIn" || status === "signedOut";
  const segments: string[] = useSegments();
  const isShown = area !== null && isRouteOfArea(segments[0], area);
  const screen = isShown ? screenName(segments) : null;

  // Before the screen below, so the first screen already belongs to its person.
  useEffect(() => {
    if (isUserKnown) {
      setErrorReportingUser(userId);
      setProductAnalyticsUser(userId);
    }
  }, [isUserKnown, userId]);

  useEffect(() => {
    if (screen) {
      getProductAnalytics().screen(screen);
    }
  }, [screen]);
}
