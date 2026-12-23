import { Database, SQLiteError } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const RETRY_INTERVAL_MS = 100;
// Long enough for the holder to finish a reclaim, which shuts down and erases
// every device a removed worktree left behind.
const DEFAULT_TIMEOUT_MS = 180_000;

async function acquire(
  database: Database,
  lockFile: string,
  timeoutMs: number
): Promise<void> {
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    try {
      database.run("BEGIN IMMEDIATE");

      return;
    } catch (error) {
      if (!(error instanceof SQLiteError && error.code === "SQLITE_BUSY")) {
        throw error;
      }
    }

    if (Date.now() >= deadline) {
      throw new Error(
        `개발 세션 잠금을 기다리다 시간이 지났습니다: ${lockFile}. 다른 worktree에서 실행 중인 명령이 끝난 뒤 다시 실행해 주세요.`
      );
    }

    // biome-ignore lint/performance/noAwaitInLoops: waiting for another session to release the lock is exactly a sequential retry.
    await sleep(RETRY_INTERVAL_MS);
  }
}

/**
 * Lets one command at a time through, across every worktree.
 *
 * SQLite takes the lock and nothing is ever stored in the file. The operating
 * system drops the lock when its process ends, however it ends, so a killed
 * command leaves nothing behind that the next one has to judge.
 */
export async function withLock<T>(
  lockFile: string,
  run: () => Promise<T> | T,
  { timeoutMs = DEFAULT_TIMEOUT_MS }: { timeoutMs?: number } = {}
): Promise<T> {
  mkdirSync(dirname(lockFile), { recursive: true });

  const database = new Database(lockFile);

  try {
    await acquire(database, lockFile, timeoutMs);

    return await run();
  } finally {
    database.close();
  }
}
