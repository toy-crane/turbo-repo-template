import { existsSync } from "node:fs";

// Gradle, avdmanager and Maestro need Java 17 or later. Homebrew keeps its
// Java out of the system's lookup, so a shell that sets no JAVA_HOME fails with
// "Unable to locate a Java Runtime" even though Java is installed.
const HOMEBREW_JAVA_HOMES = [
  "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home",
  "/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home",
];

/** `JAVA_HOME` for a child process, or nothing when no Java was found. */
export function javaEnv(
  base: Record<string, string | undefined>
): { JAVA_HOME: string } | Record<string, never> {
  const home =
    base.JAVA_HOME ?? HOMEBREW_JAVA_HOMES.find((path) => existsSync(path));

  return home ? { JAVA_HOME: home } : {};
}
