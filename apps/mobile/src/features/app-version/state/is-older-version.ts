/**
 * Compares `1.10.0` with `1.9.0` as numbers, part by part, where comparing the
 * text would put them the wrong way round. A missing part counts as zero.
 */
export function isOlderVersion(version: string, minimum: string): boolean {
  const parts = version.split(".").map((part) => Number.parseInt(part, 10));

  for (const [index, required] of minimum.split(".").map(Number).entries()) {
    const installed = parts[index] ?? 0;

    if (installed !== required) {
      return installed < required;
    }
  }

  return false;
}
