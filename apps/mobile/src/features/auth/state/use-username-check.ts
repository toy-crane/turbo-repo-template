import { useCallback, useEffect, useState } from "react";

import {
  useUsernameStatus,
  useUsernameSuggestions,
} from "@/features/auth/query/username";
import {
  checkUsernameFormat,
  isUsernameWellFormed,
  type UsernameTrouble,
} from "./profile-identity";

/**
 * How long typing has to stop before the app asks whether the id is free.
 *
 * Exported because it is a timing contract, not a detail: a test drives it
 * rather than guessing at it, and the wait is what keeps one id from costing a
 * request per keystroke.
 */
export const USERNAME_CHECK_DELAY_MS = 400;

export interface UsernameCheck {
  /** The server said the id is free, and no save has lost it since. */
  isAvailable: boolean;
  isChecking: boolean;
  /** Records that somebody took the id between the check and the save. */
  markTaken: () => void;
  retry: () => void;
  /** Free spellings, once the id turns out to be reserved or taken. */
  suggestions: string[];
  /** The one thing worth saying about the id right now, most local first. */
  trouble: UsernameTrouble | undefined;
}

/**
 * Whether the id in the field can be saved, asked once typing stops.
 *
 * `currentUsername` is the id the person already holds. It is theirs by
 * definition, so it is neither asked about nor reported as a problem.
 */
export function useUsernameCheck(
  username: string,
  currentUsername?: string
): UsernameCheck {
  // The value typing has settled on. Everything remote is keyed off this one
  // rather than off `username`, so a half-typed id never reaches the server.
  const [settled, setSettled] = useState(username);
  const [takenAtSave, setTakenAtSave] = useState<string | undefined>();

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(username);
    }, USERNAME_CHECK_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [username]);

  const isAsking =
    isUsernameWellFormed(username) && username !== currentUsername;
  const hasSettled = settled === username;
  const status = useUsernameStatus(settled, isAsking && hasSettled);
  // While typing runs ahead of the check, the previous id's answer is still in
  // hand and would otherwise be shown against text it was never about.
  const isChecking = isAsking && (!hasSettled || status.isFetching);

  const readTrouble = (): UsernameTrouble | undefined => {
    if (!isAsking) {
      return username === currentUsername
        ? undefined
        : checkUsernameFormat(username);
    }

    if (takenAtSave === username) {
      return "taken";
    }

    if (isChecking) {
      return;
    }

    if (status.isError) {
      return "checkFailed";
    }

    return status.data === "reserved" || status.data === "taken"
      ? status.data
      : undefined;
  };

  const trouble = readTrouble();
  const suggestions = useUsernameSuggestions(
    username,
    trouble === "reserved" || trouble === "taken"
  );
  const markTaken = useCallback(() => {
    setTakenAtSave(username);
  }, [username]);

  return {
    isAvailable:
      isAsking && !isChecking && !trouble && status.data === "available",
    isChecking,
    markTaken,
    retry: () => {
      status.refetch();
    },
    suggestions: suggestions.data ?? [],
    trouble,
  };
}
