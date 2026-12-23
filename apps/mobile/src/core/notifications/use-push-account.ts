import { useEffect } from "react";

import { useAuthSession } from "@/features/auth/state/auth-session";
import { setPushUser, startPush } from "@/features/notifications/api/push";

/** Starts push once and keeps it pointed at whoever is signed in. */
export function usePushAccount(): void {
  const { session, status } = useAuthSession();
  const userId = session?.user.id ?? null;
  const isUserKnown = status === "signedIn" || status === "signedOut";

  useEffect(() => {
    // Not while the environment is missing: the setup screen is already up and
    // has the reason.
    if (isUserKnown) {
      startPush();
    }
  }, [isUserKnown]);

  useEffect(() => {
    if (isUserKnown) {
      setPushUser(userId);
    }
  }, [isUserKnown, userId]);
}
