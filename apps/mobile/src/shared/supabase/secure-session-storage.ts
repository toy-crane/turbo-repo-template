import { gcm } from "@noble/ciphers/aes.js";
import { bytesToHex, hexToBytes } from "@noble/ciphers/utils.js";
import { getRandomBytes } from "expo-crypto";
import {
  AFTER_FIRST_UNLOCK,
  deleteItemAsync,
  getItemAsync,
  setItemAsync,
} from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";

const KEY_BYTES = 32;
const NONCE_BYTES = 12;

/**
 * SecureStore holds small values well but rejects large ones, and a Supabase
 * session is comfortably larger than its limit. So the encryption key lives in
 * SecureStore — the iOS keychain and the Android keystore — while the ciphertext
 * lives in the SQLite store beside the rest of the app's data.
 */
function keyAlias(name: string): string {
  // SecureStore keys allow only alphanumerics, ".", "-", and "_".
  return `supabase-session-key-${name.replace(/[^\w.-]/g, "_")}`;
}

/**
 * The key that encrypts this session, made the first time one is saved.
 *
 * It stays the same for as long as the session does. A new key for every save
 * would have to replace the old one before the new ciphertext lands, and an app
 * killed in between would hold a session nothing can open.
 */
async function readOrCreateKey(name: string): Promise<Uint8Array> {
  const stored = await getItemAsync(keyAlias(name));

  if (stored) {
    return hexToBytes(stored);
  }

  const key = getRandomBytes(KEY_BYTES);

  await setItemAsync(keyAlias(name), bytesToHex(key), {
    // A refresh can finish just after the screen locks. The default would
    // refuse the key then, and the new refresh token would be lost.
    keychainAccessible: AFTER_FIRST_UNLOCK,
  });

  return key;
}

async function encrypt(name: string, value: string): Promise<string> {
  const key = await readOrCreateKey(name);
  const nonce = getRandomBytes(NONCE_BYTES);
  const ciphertext = gcm(key, nonce).encrypt(new TextEncoder().encode(value));

  return `${bytesToHex(nonce)}.${bytesToHex(ciphertext)}`;
}

async function decrypt(name: string, stored: string): Promise<string | null> {
  const [nonceHex, ciphertextHex] = stored.split(".");
  const keyHex = await getItemAsync(keyAlias(name));

  if (!(keyHex && nonceHex && ciphertextHex)) {
    return null;
  }

  // A wrong or tampered value fails the GCM tag rather than decoding to
  // garbage. Treat that as "no session" so the app asks the user to sign in
  // again instead of crashing on unreadable state.
  try {
    const plaintext = gcm(hexToBytes(keyHex), hexToBytes(nonceHex)).decrypt(
      hexToBytes(ciphertextHex)
    );

    return new TextDecoder().decode(plaintext);
  } catch {
    return null;
  }
}

let lastCall: Promise<unknown> = Promise.resolve();

/**
 * Runs one storage call at a time. The key and the ciphertext live in two
 * places, and Supabase does not wait for one call before starting the next, so
 * a sign-out could otherwise delete the key a save is about to use.
 */
function inTurn<T>(call: () => Promise<T>): Promise<T> {
  const result = lastCall.then(call, call);

  lastCall = result;

  return result;
}

/**
 * Session storage that keeps the persisted Supabase session encrypted at rest.
 * Supabase awaits these methods, so returning promises is supported.
 */
export const secureSessionStorage = {
  getItem: (key: string): Promise<string | null> =>
    inTurn(async () => {
      const stored = await Storage.getItem(key);

      return stored ? decrypt(key, stored) : null;
    }),
  removeItem: (key: string): Promise<void> =>
    inTurn(async () => {
      await Storage.removeItem(key);
      await deleteItemAsync(keyAlias(key));
    }),
  setItem: (key: string, value: string): Promise<void> =>
    inTurn(async () => {
      await Storage.setItem(key, await encrypt(key, value));
    }),
};
