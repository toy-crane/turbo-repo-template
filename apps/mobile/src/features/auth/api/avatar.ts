import { bytesToHex } from "@noble/ciphers/utils.js";
import type { Database } from "@repo/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRandomBytes } from "expo-crypto";

/** The bucket profile pictures live in. Public to read, own folder to write. */
export const AVATAR_BUCKET = "avatars";

/** A photo the person chose, already small enough to store. */
export interface ChosenPhoto {
  /** The JPEG's bytes. */
  base64: string;
  /** The same picture as a local file, shown while the draft is unsaved. */
  uri: string;
}

/** Bytes of name, which is plenty to never repeat within one person's folder. */
const AVATAR_NAME_BYTES = 8;

/** The address a stored picture is served from, for this app's Supabase. */
export function readAvatarPublicUrl(
  client: SupabaseClient<Database>,
  path: string
): string {
  return client.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
}

/**
 * The picture a profile should show.
 *
 * A picture the person chose beats one their sign-in provider offered, and the
 * path is turned into a URL here rather than stored as one: the same row is read
 * from a simulator, a device and production, each reaching storage on a
 * different host.
 */
export function resolveAvatarUrl(
  client: SupabaseClient<Database>,
  profile: { avatarPath: string | null; avatarUrl: string | null }
): string | null {
  if (profile.avatarPath) {
    return readAvatarPublicUrl(client, profile.avatarPath);
  }

  return profile.avatarUrl;
}

/**
 * Puts a chosen photo in the person's own folder and answers with its path.
 *
 * Uploads before the profile row is touched, so a failure here leaves the saved
 * profile exactly as it was rather than pointing at a file that never arrived.
 *
 * The folder is the person's id because the storage policies and the
 * `profiles_avatar_path_owned` constraint both match on it. The name is new
 * every time: a stable one would keep the public URL, and the picture already
 * on screen would keep showing from cache.
 */
export async function uploadAvatar(
  client: SupabaseClient<Database>,
  userId: string,
  photo: ChosenPhoto
): Promise<string> {
  const path = `${userId}/${bytesToHex(getRandomBytes(AVATAR_NAME_BYTES))}.jpg`;
  const bytes = Uint8Array.from(atob(photo.base64), (character) =>
    character.charCodeAt(0)
  );
  const { error } = await client.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType: "image/jpeg" });

  if (error) {
    throw error;
  }

  return path;
}

/**
 * Clears out everything in the person's folder except the file named.
 *
 * Runs after the profile row already points at the new picture, so a failure
 * here costs a leftover file rather than a profile pointing at a deleted one.
 * Pass no `keep` to empty the folder, which is what deleting a picture does.
 */
export async function removeOtherAvatars(
  client: SupabaseClient<Database>,
  userId: string,
  keep?: string
): Promise<void> {
  const folder = client.storage.from(AVATAR_BUCKET);
  const { data, error } = await folder.list(userId);

  if (error || !data) {
    return;
  }

  const stale = data
    .map((entry) => `${userId}/${entry.name}`)
    .filter((path) => path !== keep);

  if (stale.length > 0) {
    await folder.remove(stale);
  }
}
