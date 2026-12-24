import { expect, test } from "bun:test";

import { javaEnv } from "./java";

test("이미 정한 JAVA_HOME을 바꾸지 않는다", () => {
  expect(javaEnv({ JAVA_HOME: "/chosen/java" })).toEqual({
    JAVA_HOME: "/chosen/java",
  });
});
