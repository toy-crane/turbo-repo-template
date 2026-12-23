import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { withLock } from "./lock";

const lockTimeoutMessage = /잠금을 기다리다 시간이 지났습니다/;

let root = "";
let lockFile = "";

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "dev-lock-"));
  lockFile = join(root, "lock.sqlite");
});

afterEach(() => {
  rmSync(root, { force: true, recursive: true });
});

/** 다른 worktree의 명령처럼, 잠금을 잡은 채 끝나지 않는 프로세스를 띄운다. */
async function holdLockElsewhere() {
  const holder = spawn(process.execPath, [
    "-e",
    `const { withLock } = await import(${JSON.stringify(join(import.meta.dir, "lock.ts"))});
     await withLock(${JSON.stringify(lockFile)}, async () => {
       console.log("잡음");
       await new Promise((resolve) => setTimeout(resolve, 60_000));
     });`,
  ]);

  await once(holder.stdout, "data");

  return holder;
}

/** 프로세스를 갑자기 끄고, 정말 꺼질 때까지 기다린다. */
async function killNow(holder: ChildProcess) {
  const exited = once(holder, "exit");

  holder.kill("SIGKILL");
  await exited;
}

describe("withLock", () => {
  test("상태 폴더가 아직 없어도 첫 실행이 잠금을 잡는다", async () => {
    const nested = join(root, "새", "폴더", "lock.sqlite");

    expect(await withLock(nested, () => "지나감")).toBe("지나감");
    expect(existsSync(nested)).toBe(true);
  });

  test("실패해도 잠금을 푼다", async () => {
    await expect(
      withLock(lockFile, () => {
        throw new Error("실패");
      })
    ).rejects.toThrow("실패");

    expect(await withLock(lockFile, () => "지나감", { timeoutMs: 0 })).toBe(
      "지나감"
    );
  });

  test("동시에 들어온 배정이 서로 겹치지 않는다", async () => {
    const taken: number[] = [];
    // 잠금이 없으면 두 실행이 같은 값을 읽고 같은 slot을 가져간다.
    const allocate = () =>
      withLock(lockFile, async () => {
        const next = taken.length;

        await new Promise((resolve) => {
          setTimeout(resolve, 5);
        });

        taken.push(next);

        return next;
      });

    const slots = await Promise.all([
      allocate(),
      allocate(),
      allocate(),
      allocate(),
    ]);

    expect([...slots].sort()).toEqual([0, 1, 2, 3]);
  });

  test("다른 프로세스가 잡은 잠금은 기다리다 시간이 지나면 알린다", async () => {
    const holder = await holdLockElsewhere();

    await expect(
      withLock(lockFile, () => undefined, { timeoutMs: 150 })
    ).rejects.toThrow(lockTimeoutMessage);

    await killNow(holder);
  });

  test("잠금을 잡은 프로세스가 갑자기 꺼지면 바로 넘어간다", async () => {
    const holder = await holdLockElsewhere();

    await killNow(holder);

    expect(await withLock(lockFile, () => "지나감", { timeoutMs: 0 })).toBe(
      "지나감"
    );
  });
});
