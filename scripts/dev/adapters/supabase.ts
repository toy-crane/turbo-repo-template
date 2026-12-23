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
