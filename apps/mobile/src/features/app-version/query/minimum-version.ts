import { useQuery } from "@tanstack/react-query";
import { Platform } from "react-native";

import { readMinimumVersion } from "@/features/app-version/api/minimum-version";
import { getSupabaseClient } from "@/shared/supabase/client";

export function useMinimumVersion() {
  return useQuery({
    queryFn: () => readMinimumVersion(getSupabaseClient(), Platform.OS),
    queryKey: ["minimum-version"],
  });
}
