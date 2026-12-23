import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/** The Supabase session each device was last signed in with. */
type LoginRecords = Record<string, string>;

function readRecords(path: string): LoginRecords {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as LoginRecords;
  } catch {
    // No record yet, or an unreadable one: either way the next run signs in.
    return {};
  }
}

export function readLogin(path: string, device: string): string | undefined {
  return readRecords(path)[device];
}

export function writeLogin(
  path: string,
  device: string,
  sessionId: string | undefined
): void {
  const { [device]: _previous, ...others } = readRecords(path);

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    JSON.stringify(
      sessionId ? { ...others, [device]: sessionId } : others,
      null,
      2
    )
  );
}
