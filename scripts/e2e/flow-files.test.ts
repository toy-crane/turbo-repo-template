import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseFlowFile, readFlowFiles } from "./flow-files";

const MOBILE_DIRECTORY = join(import.meta.dir, "../../apps/mobile");
const SEED_FILE = join(import.meta.dir, "../../supabase/seeds/accounts.sql");

describe("parseFlowFile", () => {
  test("설명, 계정과 고정 답변이 필요한지를 첫머리에서 읽는다", () => {
    expect(
      parseFlowFile(
        "/e2e/scenes/chat.yaml",
        "# 설명: 새 대화\n# 계정: member\n# AI: 고정\nappId: x\n---\n"
      )
    ).toEqual({
      account: { kind: "seed", name: "member" },
      description: "새 대화",
      name: "chat",
      needsFixedAi: true,
      path: "/e2e/scenes/chat.yaml",
    });
  });

  test("계정이 없는 화면과 새로 가입하는 여정을 구분한다", () => {
    const accountOf = (value: string) =>
      parseFlowFile("/a.yaml", `# 설명: a\n# 계정: ${value}\n`).account;

    expect(accountOf("없음")).toEqual({ kind: "none" });
    expect(accountOf("새 주소")).toEqual({ kind: "unused-address" });
  });

  test("첫머리가 빠지면 무엇을 적을지 알려 준다", () => {
    expect(() => parseFlowFile("/a.yaml", "appId: x\n")).toThrow("# 계정: ...");
  });
});

test("장면과 여정이 쓰는 시드 계정은 모두 시드 파일에 있다", () => {
  const seed = readFileSync(SEED_FILE, "utf8");
  const names = (["scenes", "journeys"] as const)
    .flatMap((kind) => readFlowFiles(MOBILE_DIRECTORY, kind))
    .flatMap(({ account }) => (account.kind === "seed" ? [account.name] : []));

  expect(names.length).toBeGreaterThan(0);

  for (const name of names) {
    expect(seed).toContain(`('${name}@seed.test')`);
  }
});
