import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { serve } from "bun";

import { findBrokenFunctions, readSupabasePorts } from "./supabase";

async function withConfig(
  contents: string,
  run: (root: string) => Promise<void> | void
) {
  const root = mkdtempSync(join(tmpdir(), "supabase-ports-"));

  try {
    mkdirSync(join(root, "supabase"));
    writeFileSync(join(root, "supabase", "config.toml"), contents);
    await run(root);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

test("프로젝트 설정에 적힌 포트를 읽는다", async () => {
  await withConfig(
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

test("포트가 없으면 다른 앱의 스택으로 짐작하지 않고 멈춘다", async () => {
  await withConfig("[api]\nport = 54401\n[db]\n", (root) => {
    expect(() => readSupabasePorts(root)).toThrow("[db]");
  });
});

test("설정에 있는 함수 가운데 시작하지 못하는 것만 찾는다", async () => {
  const stack = serve({
    fetch: ({ url }) =>
      url.endsWith("/functions/v1/gone")
        ? Response.json({ code: "BOOT_ERROR" }, { status: 503 })
        : new Response(null, {
            status: url.endsWith("/functions/v1/works") ? 204 : 405,
          }),
    hostname: "127.0.0.1",
    port: 0,
  });

  try {
    await withConfig(
      "[functions.works]\nverify_jwt = true\n[functions.no-preflight]\nverify_jwt = false\n[functions.gone]\nverify_jwt = true\n",
      async (root) => {
        expect(await findBrokenFunctions(root, Number(stack.port))).toEqual([
          "gone",
        ]);
      }
    );
  } finally {
    await stack.stop(true);
  }
});

test("설정에 함수가 없으면 아무것도 찾지 않는다", async () => {
  await withConfig("[api]\nport = 54401\n", async (root) => {
    expect(await findBrokenFunctions(root, 1)).toEqual([]);
  });
});
