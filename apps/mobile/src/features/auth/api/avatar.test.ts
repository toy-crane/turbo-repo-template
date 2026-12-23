import { describe, expect, test } from "@jest/globals";

import { resolveAvatarUrl } from "./avatar";

const USER_ID = "11111111-1111-4111-8111-111111111111";

/** Only the storage half of the client, which is all these functions touch. */
function fakeClient(publicUrl = "https://cdn.example.test/avatars/photo.jpg") {
  return {
    storage: {
      from: () => ({ getPublicUrl: () => ({ data: { publicUrl } }) }),
    },
  } as never;
}

describe("resolveAvatarUrl", () => {
  test("직접 고른 사진이 제공자 사진보다 앞선다", () => {
    expect(
      resolveAvatarUrl(fakeClient(), {
        avatarPath: `${USER_ID}/abcd.jpg`,
        avatarUrl: "https://provider.example.test/photo.jpg",
      })
    ).toBe("https://cdn.example.test/avatars/photo.jpg");
  });

  test("고른 사진이 없으면 제공자 사진을 쓴다", () => {
    expect(
      resolveAvatarUrl(fakeClient(), {
        avatarPath: null,
        avatarUrl: "https://provider.example.test/photo.jpg",
      })
    ).toBe("https://provider.example.test/photo.jpg");
  });

  // Both empty is the deleted-photo state, and it has to come back as nothing so
  // the avatar falls through to the nickname's first letter.
  test("둘 다 없으면 사진이 없다고 답한다", () => {
    expect(
      resolveAvatarUrl(fakeClient(), { avatarPath: null, avatarUrl: null })
    ).toBeNull();
  });
});
