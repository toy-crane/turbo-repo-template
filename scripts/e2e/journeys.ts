import { argv, cwd, exit, stderr, stdout } from "node:process";

import { findBrokenFunctions } from "../dev/adapters/supabase";
import type { Platform } from "../dev/options";
import { type FlowFile, readFlowFiles } from "./flow-files";
import { requireMaestro } from "./maestro";
import { parseFlowOptions } from "./options";
import { createFlowContext, runFlow } from "./run-flow";

const MS_PER_SECOND = 1000;

function usage(journeys: FlowFile[]): string {
  return [
    "사용법: bun run e2e <ios|android>... [여정]...",
    "",
    "여정을 적지 않으면 모두 실행합니다.",
    ...journeys.map(({ description, name }) => `  ${name}  ${description}`),
  ].join("\n");
}

async function main(): Promise<number> {
  const context = await createFlowContext(cwd());
  const journeys = readFlowFiles(context.mobileDirectory, "journeys");
  const { names, platforms } = parseFlowOptions(argv.slice(2));
  const known = new Set(journeys.map(({ name }) => name));

  if (platforms.length === 0 || names.some((name) => !known.has(name))) {
    stderr.write(`${usage(journeys)}\n`);

    return 1;
  }

  requireMaestro();

  const selected =
    names.length === 0
      ? journeys
      : journeys.filter(({ name }) => names.includes(name));
  const runs: [Platform, FlowFile][] = platforms.flatMap((platform) =>
    selected.map((flow): [Platform, FlowFile] => [platform, flow])
  );
  const report: string[] = [];
  let failed = false;

  for (const [platform, flow] of runs) {
    const startedAt = Date.now();
    // A journey always starts from the login screen. What it proves must not
    // depend on what the previous run left on the device.
    // biome-ignore lint/performance/noAwaitInLoops: Maestro drives one device at a time.
    const passed = await runFlow({
      context,
      flow,
      mayReuseLogin: false,
      platform,
    });

    failed ||= !passed;
    report.push(
      `${passed ? "통과" : "실패"}  ${platform}  ${flow.name}  ${Math.round((Date.now() - startedAt) / MS_PER_SECOND)}초`
    );
  }

  stdout.write(`\n${report.join("\n")}\n`);

  if (failed) {
    const broken = await findBrokenFunctions(
      context.git.worktreePath,
      context.supabasePorts.api
    );

    if (broken.length > 0) {
      stdout.write(
        `\n로컬 Supabase가 함수를 시작하지 못합니다: ${broken.join(", ")}\n스택을 켠 폴더가 지워졌다면 이 폴더에서 다시 켜세요. 데이터는 남습니다.\n  bun run db:stop && bun run db:start\n다시 켜도 같으면 supabase/functions의 코드를 확인하세요.\n`
      );
    }
  }

  return failed ? 1 : 0;
}

main().then(exit, (error: unknown) => {
  stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  exit(1);
});
