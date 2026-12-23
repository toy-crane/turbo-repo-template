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

/**
 * Puts every seed account back into the state it stands for and returns their
 * ids by name. Running it before each scene is what lets a scene that changes
 * its account, such as finishing onboarding, be opened again.
 */
export async function restoreSeedAccounts(
  worktreePath: string
): Promise<Map<string, string>> {
  const sql = new SQL(LOCAL_DATABASE_URL, { max: 1 });

  try {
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
  } finally {
    await sql.close();
  }
}
