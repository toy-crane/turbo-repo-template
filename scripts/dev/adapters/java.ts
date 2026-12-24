import { existsSync } from "node:fs";

// Homebrew keeps its Java out of the system's lookup, so a shell that sets no
// JAVA_HOME fails with "Unable to locate a Java Runtime" even though Java is
// installed.
export const HOMEBREW_JAVA_17 =
  "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home";
/** Whatever version is newest, which Gradle may not support yet. */
export const HOMEBREW_JAVA_NEWEST =
  "/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home";

/**
 * `JAVA_HOME` for a child process: the one already set, or else the first of
 * `candidates` that is installed. Nothing when neither exists, so the system's
 * own lookup still applies.
 */
export function javaEnv(
  base: Record<string, string | undefined>,
  candidates: string[]
): { JAVA_HOME: string } | Record<string, never> {
  const home = base.JAVA_HOME ?? candidates.find((path) => existsSync(path));

  return home ? { JAVA_HOME: home } : {};
}
