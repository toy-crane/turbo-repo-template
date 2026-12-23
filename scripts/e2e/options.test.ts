import { describe, expect, test } from "bun:test";

import { parseFlowOptions } from "./options";

describe("parseFlowOptions", () => {
  test("플랫폼과 이름을 적은 순서와 관계없이 나눈다", () => {
    expect(parseFlowOptions(["chat", "android", "ios", "android"])).toEqual({
      fresh: false,
      names: ["chat"],
      platforms: ["android", "ios"],
    });
  });

  test("--fresh를 받는다", () => {
    expect(parseFlowOptions(["--", "ios", "home", "--fresh"]).fresh).toBe(true);
  });

  test("모르는 옵션은 거절한다", () => {
    expect(() => parseFlowOptions(["ios", "--frsh"])).toThrow("--frsh");
  });
});
