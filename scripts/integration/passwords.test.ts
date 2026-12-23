import { expect, test } from "bun:test";

import {
  createAnonClient,
  readLocalStack,
  signInWithEmailCode,
  uniqueTestEmail,
} from "./local-supabase";

/**
 * The app has no password sign-in, but Supabase Auth offers one to anyone who
 * holds the publishable key. Whoever registers somebody else's address first
 * must not keep a way into the account.
 */

const SIGN_IN_TIMEOUT_MS = 60_000;
const PASSWORD = "somebody-elses-password-1";

test(
  "주소를 확인하지 않은 비밀번호 가입은 세션을 열지 못한다",
  async () => {
    const client = createAnonClient(await readLocalStack());
    const { data, error } = await client.auth.signUp({
      email: uniqueTestEmail("unconfirmed"),
      password: PASSWORD,
    });

    expect(error).toBeNull();
    expect(data.session).toBeNull();
  },
  SIGN_IN_TIMEOUT_MS
);

test(
  "계정에 비밀번호를 넣어도 그 비밀번호로 들어갈 수 없다",
  async () => {
    const stack = await readLocalStack();
    const { client, email } = await signInWithEmailCode(
      stack,
      uniqueTestEmail("password")
    );

    expect(
      (await client.auth.updateUser({ password: PASSWORD })).error
    ).toBeNull();

    const { error } = await createAnonClient(stack).auth.signInWithPassword({
      email,
      password: PASSWORD,
    });

    expect(error?.code).toBe("invalid_credentials");
  },
  SIGN_IN_TIMEOUT_MS
);
