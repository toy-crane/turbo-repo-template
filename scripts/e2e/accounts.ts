import { readFileSync } from "node:fs";
import { join } from "node:path";

import { SQL } from "bun";

export const SEED_EMAIL_DOMAIN = "seed.test";

// The local stack's default database, and deliberately not configurable: this
// writes to `auth.users`, which must never happen anywhere else.
const LOCAL_DATABASE_URL =
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export function seedEmail(name: string): string {
  return `${name}@${SEED_EMAIL_DOMAIN}`;
}

async function withDatabase<Result>(
  use: (sql: SQL) => Promise<Result>
): Promise<Result> {
  const sql = new SQL(LOCAL_DATABASE_URL, { max: 1 });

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
  worktreePath: string
): Promise<Map<string, string>> {
  return await withDatabase(async (sql) => {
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
  userId: string
): Promise<string | undefined> {
  return await withDatabase(async (sql) => {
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
  sessionId: string,
  userId: string
): Promise<boolean> {
  return await withDatabase(async (sql) => {
    const rows: unknown[] = await sql`
      select 1 from auth.sessions
      where id = ${sessionId} and user_id = ${userId}
    `;

    return rows.length > 0;
  });
}
