import { readFileSync } from "node:fs";
import { join } from "node:path";

import { TOML } from "bun";

const HEALTH_TIMEOUT_MS = 3000;

interface PortTable {
  port?: number;
}

export interface SupabasePorts {
  api: number;
  database: number;
  mail: number;
}

/**
 * Every app made from this template has its own ports, so they come from the
 * committed config. Guessing a default would reach another app's stack, and
 * some of these commands write to the database.
 */
export function readSupabasePorts(repositoryRoot: string): SupabasePorts {
  const config = TOML.parse(
    readFileSync(join(repositoryRoot, "supabase", "config.toml"), "utf8")
  ) as Record<"api" | "db" | "local_smtp", PortTable | undefined>;
  const readPort = (table: keyof typeof config): number => {
    const port = config[table]?.port;

    if (typeof port !== "number") {
      throw new Error(
        `supabase/config.toml의 [${table}]에서 port를 찾지 못했습니다.`
      );
    }

    return port;
  };

  return {
    api: readPort("api"),
    database: readPort("db"),
    mail: readPort("local_smtp"),
  };
}

/**
 * A port that answers is not enough — some other program could hold it. The
 * session must not start or reset the stack, so it only looks.
 */
export async function isSupabaseRunning(apiPort: number): Promise<boolean> {
  try {
    const response = await fetch(`http://127.0.0.1:${apiPort}/auth/v1/health`, {
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * The functions in the committed config that the running stack cannot start.
 *
 * The stack is shared, and it serves functions out of the folder it was
 * started from. Once that folder is gone every other part keeps working and
 * only the functions fail, so a healthy stack does not rule this out.
 */
export async function findBrokenFunctions(
  repositoryRoot: string,
  apiPort: number
): Promise<string[]> {
  const { functions = {} } = TOML.parse(
    readFileSync(join(repositoryRoot, "supabase", "config.toml"), "utf8")
  ) as { functions?: Record<string, unknown> };
  const names = Object.keys(functions);
  // A preflight starts the function without running what it does.
  const failed = await Promise.all(
    names.map((name) => failsToBoot(name, apiPort))
  );

  return names.filter((_, index) => failed[index]);
}

/**
 * Only the runtime's own boot error counts. A function may turn a preflight
 * down or take long on its first start, and neither means it is broken.
 */
async function failsToBoot(name: string, apiPort: number): Promise<boolean> {
  try {
    const response = await fetch(
      `http://127.0.0.1:${apiPort}/functions/v1/${name}`,
      { method: "OPTIONS", signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) }
    );

    return (
      response.status === 503 && (await response.text()).includes("BOOT_ERROR")
    );
  } catch {
    return false;
  }
}
