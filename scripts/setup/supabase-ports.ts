import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CONFIG_FILE = join("supabase", "config.toml");
// The template's ports are 54320 to 54329, which is also what a plain
// `supabase init` gives every other project on this machine.
const TEMPLATE_BLOCK = 5432;
const FIRST_BLOCK = 5440;
const BLOCK_COUNT = 200;
const TEMPLATE_PORT = new RegExp(
  `^((?:# )?\\w*port\\s*=\\s*)${TEMPLATE_BLOCK}(\\d)$`,
  "gm"
);

/**
 * The slug alone decides the ports, so setup needs no other project to look at
 * and every clone of one app agrees. Two apps can still land on the same block.
 * Supabase then says which port is taken, and the config is the one place to
 * change it.
 */
export function portBlock(projectSlug: string): number {
  const hash = createHash("sha256").update(projectSlug).digest().readUInt32BE();

  return FIRST_BLOCK + (hash % BLOCK_COUNT);
}

export interface PortMove {
  apply: () => void;
  summary: string;
}

/** Nothing to do once the ports have left the template's block. */
export function planPortMove(
  root: string,
  projectSlug: string
): PortMove | undefined {
  const file = join(root, CONFIG_FILE);
  const text = readFileSync(file, "utf8");
  const block = portBlock(projectSlug);
  const moved = text.replace(TEMPLATE_PORT, `$1${block}$2`);

  if (moved === text) {
    return;
  }

  return {
    apply: () => {
      // Read again: the identity fields in this file may have just changed.
      writeFileSync(
        file,
        readFileSync(file, "utf8").replace(TEMPLATE_PORT, `$1${block}$2`)
      );
    },
    summary: `${CONFIG_FILE}  로컬 Supabase 포트: ${TEMPLATE_BLOCK}0번대 → ${block}0번대`,
  };
}
