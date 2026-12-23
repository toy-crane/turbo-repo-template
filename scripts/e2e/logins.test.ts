import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readLogin, writeLogin } from "./logins";

let directory = "";
let path = "";

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "logins-"));
  path = join(directory, "state", "logins.json");
});

afterEach(() => {
  rmSync(directory, { recursive: true });
});

test("기기마다 마지막으로 로그인한 계정을 기억한다", () => {
  writeLogin(path, "ios-1", "user-a");
  writeLogin(path, "android-1", "user-b");

  expect(readLogin(path, "ios-1")).toBe("user-a");
  expect(readLogin(path, "android-1")).toBe("user-b");
});

test("한 기기의 기록만 지운다", () => {
  writeLogin(path, "ios-1", "user-a");
  writeLogin(path, "android-1", "user-b");
  writeLogin(path, "ios-1", undefined);

  expect(readLogin(path, "ios-1")).toBeUndefined();
  expect(readLogin(path, "android-1")).toBe("user-b");
});

test("읽을 수 없는 기록은 로그인한 적이 없는 것으로 본다", () => {
  const broken = join(directory, "logins.json");

  writeFileSync(broken, "{");

  expect(readLogin(broken, "ios-1")).toBeUndefined();
});
