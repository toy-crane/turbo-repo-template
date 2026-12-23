import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readSupabasePorts } from "./supabase";

function withConfig(contents: string, run: (root: string) => void) {
  const root = mkdtempSync(join(tmpdir(), "supabase-ports-"));

  try {
    mkdirSync(join(root, "supabase"));
    writeFileSync(join(root, "supabase", "config.toml"), contents);
    run(root);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

test("프로젝트 설정에 적힌 포트를 읽는다", () => {
  withConfig(
    "[api]\nport = 54401\n[db]\nport = 54402\nshadow_port = 54400\n[local_smtp]\nport = 54404\n",
    (root) => {
      expect(readSupabasePorts(root)).toEqual({
        api: 54_401,
        database: 54_402,
        mail: 54_404,
      });
    }
  );
});

test("포트가 없으면 다른 앱의 스택으로 짐작하지 않고 멈춘다", () => {
  withConfig("[api]\nport = 54401\n[db]\n", (root) => {
    expect(() => readSupabasePorts(root)).toThrow("[db]");
  });
});
