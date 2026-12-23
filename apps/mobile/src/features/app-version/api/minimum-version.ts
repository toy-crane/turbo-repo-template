import type { Database } from "@repo/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface MinimumVersion {
  storeUrl: string;
  version: string;
}

/** The oldest version that may still run, or null while every version may. */
export async function readMinimumVersion(
  client: SupabaseClient<Database>,
  platform: string
): Promise<MinimumVersion | null> {
  const { data, error } = await client
    .from("minimum_app_versions")
    .select("version, store_url")
    .eq("platform", platform)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data && { storeUrl: data.store_url, version: data.version };
}
