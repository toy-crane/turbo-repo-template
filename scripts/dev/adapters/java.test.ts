import { expect, test } from "bun:test";
import { tmpdir } from "node:os";

import { javaEnv } from "./java";

const INSTALLED = tmpdir();
const MISSING = "/no/such/java";

test("이미 정한 JAVA_HOME을 바꾸지 않는다", () => {
  expect(javaEnv({ JAVA_HOME: "/chosen/java" }, [INSTALLED])).toEqual({
    JAVA_HOME: "/chosen/java",
  });
});

test("JAVA_HOME이 없으면 설치된 첫 후보를 쓴다", () => {
  expect(javaEnv({}, [MISSING, INSTALLED])).toEqual({ JAVA_HOME: INSTALLED });
});

test("설치된 후보가 없으면 아무것도 정하지 않는다", () => {
  expect(javaEnv({}, [MISSING])).toEqual({});
});
