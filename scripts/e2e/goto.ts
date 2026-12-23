import { argv, cwd, exit, stderr, stdout } from "node:process";

import { type FlowFile, readFlowFiles } from "./flow-files";
import { requireMaestro } from "./maestro";
import { parseFlowOptions } from "./options";
import { createFlowContext, runFlow } from "./run-flow";

function usage(scenes: FlowFile[]): string {
  const width = Math.max(...scenes.map(({ name }) => name.length));

  return [
    "사용법: bun run dev:goto <ios|android>... <장면> [--fresh]",
    "",
    ...scenes.map(
      ({ description, name, needsFixedAi }) =>
        `  ${name.padEnd(width)}  ${description}${needsFixedAi ? " (--fixed-ai 세션 필요)" : ""}`
    ),
    "",
    "--fresh는 이미 그 계정이어도 로그인 화면부터 다시 들어갑니다.",
  ].join("\n");
}

async function main(): Promise<number> {
  const context = await createFlowContext(cwd());
  const scenes = readFlowFiles(context.mobileDirectory, "scenes");
  const { fresh, names, platforms } = parseFlowOptions(argv.slice(2));
  const [name] = names;
  const scene = scenes.find((candidate) => candidate.name === name);

  if (!scene || names.length > 1 || platforms.length === 0) {
    stderr.write(`${usage(scenes)}\n`);

    return 1;
  }

  requireMaestro();

  let failed = false;

  for (const platform of platforms) {
    // biome-ignore lint/performance/noAwaitInLoops: Maestro drives one device at a time.
    const arrived = await runFlow({
      context,
      flow: scene,
      mayReuseLogin: !fresh,
      platform,
    });

    failed ||= !arrived;
    stdout.write(
      arrived
        ? `${platform}: ${scene.name} 장면을 열었습니다.\n`
        : `${platform}: ${scene.name} 장면에 도착하지 못했습니다.\n`
    );
  }

  return failed ? 1 : 0;
}

main().then(exit, (error: unknown) => {
  stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  exit(1);
});
