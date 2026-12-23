import { expect, jest, test } from "@jest/globals";
import Storage from "expo-sqlite/kv-store";

import { secureSessionStorage } from "./secure-session-storage";

const sessionKey = "sb-localhost-auth-token";
const session = JSON.stringify({
  access_token: "header.payload.signature",
  user: { id: "8f14e45f" },
});
const refreshedSession = JSON.stringify({
  access_token: "refreshed.payload.signature",
  user: { id: "8f14e45f" },
});

test("저장한 session을 그대로 돌려준다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);

  expect(await secureSessionStorage.getItem(sessionKey)).toBe(session);
});

test("디스크에 남는 값에는 session 내용이 보이지 않는다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);

  const stored = await Storage.getItem(sessionKey);

  expect(stored).not.toBeNull();
  expect(stored).not.toContain("access_token");
  expect(stored).not.toContain("header.payload.signature");
});

test("저장된 값이 변조되면 session 대신 null을 준다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);

  const stored = (await Storage.getItem(sessionKey)) ?? "";
  const [nonce, ciphertext] = stored.split(".");
  const flipped = `${ciphertext?.slice(0, -2)}00`;

  await Storage.setItem(sessionKey, `${nonce}.${flipped}`);

  expect(await secureSessionStorage.getItem(sessionKey)).toBeNull();
});

test("지우면 암호문과 키를 모두 없앤다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);
  await secureSessionStorage.removeItem(sessionKey);

  expect(await Storage.getItem(sessionKey)).toBeNull();
  expect(await secureSessionStorage.getItem(sessionKey)).toBeNull();
});

test("저장한 적 없는 key는 null을 준다", async () => {
  expect(await secureSessionStorage.getItem("never-written")).toBeNull();
});

test("새 session을 저장하다 앱이 꺼져도 앞서 저장한 session을 읽는다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);

  // Everything up to the ciphertext ran, and then nothing did.
  const interrupted = jest
    .spyOn(Storage, "setItem")
    .mockRejectedValueOnce(new Error("The app was killed"));

  await expect(
    secureSessionStorage.setItem(sessionKey, refreshedSession)
  ).rejects.toThrow("The app was killed");
  interrupted.mockRestore();

  expect(await secureSessionStorage.getItem(sessionKey)).toBe(session);
});

test("저장하는 동안 읽어도 session이 없다고 답하지 않는다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);

  const [, read] = await Promise.all([
    secureSessionStorage.setItem(sessionKey, refreshedSession),
    secureSessionStorage.getItem(sessionKey),
  ]);

  expect(read).toBe(refreshedSession);
});

test("지우자마자 저장한 session도 읽을 수 있다", async () => {
  await secureSessionStorage.setItem(sessionKey, session);

  await Promise.all([
    secureSessionStorage.removeItem(sessionKey),
    secureSessionStorage.setItem(sessionKey, refreshedSession),
  ]);

  expect(await secureSessionStorage.getItem(sessionKey)).toBe(refreshedSession);
});
