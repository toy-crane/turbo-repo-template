import { spawnSync } from "node:child_process";
import { env } from "node:process";

import { which } from "bun";

import {
  HOMEBREW_JAVA_17,
  HOMEBREW_JAVA_NEWEST,
  javaEnv,
} from "../dev/adapters/java";

export function requireMaestro(): void {
  if (which("maestro")) {
    return;
  }

  throw new Error(
    "Maestro가 없습니다. 아래를 실행해 설치해 주세요.\n  brew tap mobile-dev-inc/tap\n  brew install mobile-dev-inc/tap/maestro"
  );
}

export interface MaestroRun {
  device: string;
  file: string;
  variables: Record<string, string>;
}

export function runMaestro({ device, file, variables }: MaestroRun): boolean {
  const { status } = spawnSync(
    "maestro",
    [
      "--device",
      device,
      "test",
      ...Object.entries(variables).flatMap(([key, value]) => [
        "-e",
        `${key}=${value}`,
      ]),
      file,
    ],
    {
      env: {
        ...env,
        ...javaEnv(env, [HOMEBREW_JAVA_17, HOMEBREW_JAVA_NEWEST]),
        MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: "true",
        MAESTRO_CLI_NO_ANALYTICS: "1",
      },
      stdio: "inherit",
    }
  );

  return status === 0;
}
