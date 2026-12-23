import { readFileSync } from "node:fs";
import { join } from "node:path";

import { SQL } from "bun";

export const SEED_EMAIL_DOMAIN = "seed.test";

// Only the port may vary. This writes to `auth.users`, which must never happen
// anywhere but on this project's local stack.
function localDatabaseUrl(port: number): string {
  return `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`;
}

export function seedEmail(name: string): string {
  return `${name}@${SEED_EMAIL_DOMAIN}`;
}

async function withDatabase<Result>(
  port: number,
  use: (sql: SQL) => Promise<Result>
): Promise<Result> {
  const sql = new SQL(localDatabaseUrl(port), { max: 1 });

  try {
    return await use(sql);
  } finally {
    await sql.close();
  }
}

/**
 * Puts every seed account back into the state it stands for and returns their
 * ids by name. Running it before each scene is what lets a scene that changes
 * its account, such as finishing onboarding, be opened again.
 */
export async function restoreSeedAccounts(
  databasePort: number,
  worktreePath: string
): Promise<Map<string, string>> {
  return await withDatabase(databasePort, async (sql) => {
    await sql.unsafe(
      readFileSync(
        join(worktreePath, "supabase", "seeds", "accounts.sql"),
        "utf8"
      )
    );

    const rows: { email: string; id: string }[] = await sql`
      select email, id from auth.users
      where email like ${`%@${SEED_EMAIL_DOMAIN}`}
    `;

    return new Map(
      rows.map(({ email, id }) => [email.split("@")[0] ?? email, id])
    );
  });
}

/** The session this account opened last, right after a device signed in. */
export async function readNewestSession(
  databasePort: number,
  userId: string
): Promise<string | undefined> {
  return await withDatabase(databasePort, async (sql) => {
    const rows: { id: string }[] = await sql`
      select id from auth.sessions
      where user_id = ${userId}
      order by created_at desc
      limit 1
    `;

    return rows[0]?.id;
  });
}

/**
 * Signing out deletes the session, so one that is still here means the device
 * that opened it has not moved on to another account.
 */
export async function isSessionOpen(
  databasePort: number,
  sessionId: string,
  userId: string
): Promise<boolean> {
  return await withDatabase(databasePort, async (sql) => {
    const rows: unknown[] = await sql`
      select 1 from auth.sessions
      where id = ${sessionId} and user_id = ${userId}
    `;

    return rows.length > 0;
  });
}
