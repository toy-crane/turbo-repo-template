import { expect, test } from "@jest/globals";

import { isOlderVersion } from "./is-older-version";

test.each([
  ["1.9.0", "1.10.0", true],
  ["1.10.0", "1.9.0", false],
  ["1.9.9", "2.0.0", true],
  ["2.0.0", "1.9.9", false],
  ["1.4.0", "1.4.0", false],
  ["1.4", "1.4.0", false],
  ["1.4", "1.4.1", true],
  ["1.4.1.7", "1.4.1", false],
  ["1.4.0-beta", "1.4.0", false],
])("설치된 %s가 최소 %s보다 오래됐는지: %s", (version, minimum, expected) => {
  expect(isOlderVersion(version, minimum)).toBe(expected);
});
