import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

/** `dev:goto` opens a scene; `e2e` proves a journey. Both are Maestro files. */
export type FlowKind = "journeys" | "scenes";

export type FlowAccount =
  | { kind: "none" }
  | { kind: "seed"; name: string }
  | { kind: "unused-address" };

export interface FlowFile {
  account: FlowAccount;
  description: string;
  name: string;
  /** The API has to answer with the fixed text for this one to arrive. */
  needsFixedAi: boolean;
  path: string;
}

const EXTENSION = ".yaml";

function header(contents: string, key: string): string | undefined {
  const prefix = `# ${key}: `;
  const line = contents.split("\n").find((text) => text.startsWith(prefix));

  return line?.slice(prefix.length).trim();
}

function parseAccount(value: string): FlowAccount {
  if (value === "없음") {
    return { kind: "none" };
  }

  return value === "새 주소"
    ? { kind: "unused-address" }
    : { kind: "seed", name: value };
}

/**
 * The first comment lines carry what the command has to know before Maestro
 * starts. Keeping them in the file itself means adding a scene is adding one
 * file, with no second list to forget.
 */
export function parseFlowFile(path: string, contents: string): FlowFile {
  const description = header(contents, "설명");
  const account = header(contents, "계정");

  if (!(description && account)) {
    throw new Error(
      `${path} 첫머리에 "# 설명: ..."과 "# 계정: ..."을 적어 주세요.`
    );
  }

  return {
    account: parseAccount(account),
    description,
    name: basename(path, EXTENSION),
    needsFixedAi: header(contents, "AI") === "고정",
    path,
  };
}

export function readFlowFiles(
  mobileDirectory: string,
  kind: FlowKind
): FlowFile[] {
  const directory = join(mobileDirectory, "e2e", kind);

  return readdirSync(directory)
    .filter((file) => file.endsWith(EXTENSION))
    .sort()
    .map((file) => {
      const path = join(directory, file);

      return parseFlowFile(path, readFileSync(path, "utf8"));
    });
}
