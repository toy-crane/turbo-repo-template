import { nativeApplicationVersion } from "expo-application";
import { useEffect } from "react";
import { AppState } from "react-native";

import { useMinimumVersion } from "@/features/app-version/query/minimum-version";
import { isOlderVersion } from "@/features/app-version/state/is-older-version";

/**
 * Where to update, when the installed app is too old to keep using.
 *
 * Read at launch and every time the app comes back to the front, which is also
 * how the screen goes away once the minimum is lowered again. A read that fails
 * blocks nobody, but it does not lift a block that an earlier read put up: the
 * query keeps its last answer.
 */
export function useRequiredUpdate(): { storeUrl: string } | null {
  const { data: minimum, refetch } = useMinimumVersion();

  useEffect(() => {
    const appState = AppState.addEventListener("change", (status) => {
      if (status === "active") {
        refetch();
      }
    });

    return () => appState.remove();
  }, [refetch]);

  return minimum &&
    nativeApplicationVersion &&
    isOlderVersion(nativeApplicationVersion, minimum.version)
    ? { storeUrl: minimum.storeUrl }
    : null;
}
