import { useCallback, useRef, useState } from "react";

import { classifyAuthError } from "@/features/auth/api/auth-errors";
import { isUsernameTaken } from "@/features/auth/api/profile";
import { useSaveProfileIdentity } from "@/features/auth/query/profile";
import { useAuthSession } from "./auth-session";
import {
  normalizeNickname,
  normalizeUsernameInput,
  USERNAME_MESSAGES,
} from "./profile-identity";
import { useProfileOnboarding } from "./profile-onboarding";
import { useUsernameCheck } from "./use-username-check";

export interface UsernameStep {
  canSubmit: boolean;
  changeUsername: (value: string) => void;
  /** The id is free: the screen shows a check and enables 시작하기. */
  isAvailable: boolean;
  /** The availability answer is the one thing the person can ask for again. */
  isCheckFailed: boolean;
  isChecking: boolean;
  isSaving: boolean;
  message: string | undefined;
  retryCheck: () => void;
  submit: () => void;
  suggestions: string[];
  username: string;
}

export function useUsernameStep(): UsernameStep {
  const { editUsername, nickname, username } = useProfileOnboarding();
  const { session } = useAuthSession();
  const save = useSaveProfileIdentity(session?.user.id);
  const { isAvailable, isChecking, markTaken, retry, suggestions, trouble } =
    useUsernameCheck(username);
  const [saveFailure, setSaveFailure] = useState<string | undefined>();
  const isSaving = useRef(false);

  const changeUsername = useCallback(
    (value: string) => {
      setSaveFailure(undefined);
      editUsername(normalizeUsernameInput(value));
    },
    [editUsername]
  );

  const submit = useCallback(() => {
    // The ref rather than the pending flag is what stops a double tap: two
    // presses in one frame both read the state from before the first.
    if (!isAvailable || isSaving.current) {
      return;
    }

    isSaving.current = true;
    setSaveFailure(undefined);

    save.mutate(
      { displayName: normalizeNickname(nickname), username },
      {
        onError: (error) => {
          // Somebody took the id between the check and the save. The person
          // keeps both values and picks another spelling.
          if (isUsernameTaken(error)) {
            markTaken();
          } else {
            setSaveFailure(classifyAuthError(error).message);
          }
        },
        onSettled: () => {
          isSaving.current = false;
        },
      }
    );
  }, [isAvailable, markTaken, nickname, save, username]);

  return {
    canSubmit: isAvailable && !save.isPending,
    changeUsername,
    isAvailable,
    isCheckFailed: trouble === "checkFailed",
    isChecking,
    isSaving: save.isPending,
    message: trouble ? USERNAME_MESSAGES[trouble] : saveFailure,
    retryCheck: retry,
    submit,
    suggestions,
    username,
  };
}
