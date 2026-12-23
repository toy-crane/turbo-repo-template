import type { Platform } from "../options";
import type { WorktreeRecord } from "../state";

export type SessionReuseReason =
  | "environment-changed"
  | "metro-inputs-changed"
  | "not-running"
  | "reuse";

/**
 * Which platform the command asked for does not enter this decision. The
 * session's addresses are the same on both platforms, so a running API and
 * Metro serve a newly added platform exactly as they serve the current one.
 */
export function sessionReuseReason(
  record: WorktreeRecord | undefined,
  environmentFingerprint: string,
  metroInputsCurrent: boolean
): SessionReuseReason {
  if (!record) {
    return "not-running";
  }

  // Half a session cannot serve anything, so it is not reusable either.
  if (!(record.processes.api && record.processes.metro)) {
    return "not-running";
  }

  if (!metroInputsCurrent) {
    return "metro-inputs-changed";
  }

  return record.environmentFingerprint === environmentFingerprint
    ? "reuse"
    : "environment-changed";
}

export interface MultiStartOutcome {
  /** Platforms attached before this command ran. */
  attached: readonly Platform[];
  /** Requested platforms whose app attached this run, in start order. */
  attachedNow: readonly Platform[];
  /**
   * Requested platforms whose app did not attach this run. A relaunch quits
   * the app before reopening it, so a failed one is detached even if it was
   * attached before.
   */
  failedNow?: readonly Platform[];
  /** Restart only: platforms outside the request that were reopened. */
  reattached?: readonly Platform[];
  /** The session's API and Metro were reused rather than restarted. */
  running: boolean;
}

/** The platforms attached once this run finishes, in the order they attached. */
export function platformsAfterMultiStart({
  attached,
  attachedNow,
  failedNow = [],
  reattached = [],
  running,
}: MultiStartOutcome): Platform[] {
  if (running) {
    return [
      ...attached.filter((platform) => !failedNow.includes(platform)),
      ...attachedNow.filter((platform) => !attached.includes(platform)),
    ];
  }

  return [...attachedNow, ...reattached];
}
