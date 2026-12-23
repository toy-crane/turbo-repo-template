import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { env } from "node:process";

import { which } from "bun";

// Maestro needs Java 17 or later. Homebrew keeps its Java out of the system's
// lookup, so a fresh install fails with "Unable to locate a Java Runtime".
const HOMEBREW_JAVA_HOMES = [
  "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home",
  "/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home",
];

function javaHome(): string | undefined {
  return env.JAVA_HOME ?? HOMEBREW_JAVA_HOMES.find((path) => existsSync(path));
}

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
  const java = javaHome();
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
        ...(java ? { JAVA_HOME: java } : {}),
        MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: "true",
        MAESTRO_CLI_NO_ANALYTICS: "1",
      },
      stdio: "inherit",
    }
  );

  return status === 0;
}
