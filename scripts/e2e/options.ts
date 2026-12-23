import { PLATFORMS, type Platform } from "../dev/options";

export interface FlowOptions {
  /** Sign in again even when the device already holds this account. */
  fresh: boolean;
  names: string[];
  platforms: Platform[];
}

function isPlatform(value: string): value is Platform {
  return (PLATFORMS as string[]).includes(value);
}

export function parseFlowOptions(argv: string[]): FlowOptions {
  const args = argv.filter((argument) => argument !== "--");
  const unknown = args.find(
    (argument) => argument.startsWith("--") && argument !== "--fresh"
  );

  if (unknown) {
    throw new Error(`알 수 없는 옵션입니다: ${unknown}`);
  }

  const words = args.filter((argument) => !argument.startsWith("--"));

  return {
    fresh: args.includes("--fresh"),
    names: words.filter((word) => !isPlatform(word)),
    platforms: [...new Set(words.filter(isPlatform))],
  };
}
