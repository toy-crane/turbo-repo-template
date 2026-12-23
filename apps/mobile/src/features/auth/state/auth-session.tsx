import { isAuthRetryableFetchError, type Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AppState } from "react-native";

import { getSupabaseClient } from "@/shared/supabase/client";

/**
 * The app's one answer to "is someone signed in?".
 *
 * It also owns the refresh ticker, because the ticker only matters for the
 * session this provider holds: Supabase starts one that never stops on native,
 * so it is paused whenever the app leaves the foreground and started again on
 * the way back.
 *
 * `checking` exists so the first frame shows neither screen. Rendering the
 * sign-in screen while a stored session is still loading would flash it at
 * every returning user, and rendering the app first would show protected
 * screens to someone who turns out to be signed out.
 *
 * `unreachable` is a session that expired while the app was away and could not
 * be refreshed, because the server did not answer. The person is still signed
 * in; the app just cannot act for them yet.
 */
export type AuthStatus =
  | "checking"
  | "misconfigured"
  | "signedIn"
  | "signedOut"
  | "unreachable";

export interface AuthSessionState {
  /** Only set for `misconfigured`, which the sign-in screen cannot recover from. */
  problem?: string;
  session: Session | null;
  status: AuthStatus;
}

const AuthSessionContext = createContext<AuthSessionState | undefined>(
  undefined
);

const SIGNED_OUT: AuthSessionState = { session: null, status: "signedOut" };

function toState(session: Session | null): AuthSessionState {
  return session ? { session, status: "signedIn" } : SIGNED_OUT;
}

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthSessionState>({
    session: null,
    status: "checking",
  });

  useEffect(() => {
    let auth: ReturnType<typeof getSupabaseClient>["auth"];

    try {
      ({ auth } = getSupabaseClient());
    } catch (error) {
      // Opening the sign-in screen here would be a lie: no credentials this
      // person types can reach a Supabase that was never configured.
      setState({
        problem: error instanceof Error ? error.message : String(error),
        session: null,
        status: "misconfigured",
      });

      return;
    }

    let mounted = true;

    const apply = (next: AuthSessionState) => {
      if (mounted) {
        setState(next);
      }
    };

    const readStoredSession = async () => {
      const { data, error } = await auth.getSession();

      // Supabase keeps the session when it could not reach the server, and
      // reports the refresh below once one succeeds. After any other error it
      // has already removed the session itself.
      apply(
        isAuthRetryableFetchError(error)
          ? { session: null, status: "unreachable" }
          : toState(data.session)
      );
    };

    readStoredSession().catch(() => {
      // Whatever went wrong, the stored session is not usable. Signing in again
      // is the recovery either way.
      apply(SIGNED_OUT);
    });

    const {
      data: { subscription },
    } = auth.onAuthStateChange((event, session) => {
      // The read above answers for the stored session. This event repeats it,
      // but without the error that tells an unreachable server from no session.
      if (event === "INITIAL_SESSION") {
        return;
      }

      // However the session ended, the next person to sign in on this device
      // must not read what the previous one left behind.
      if (event === "SIGNED_OUT") {
        queryClient.clear();
      }

      apply(toState(session));
    });

    auth.startAutoRefresh();

    const appState = AppState.addEventListener("change", (appStatus) => {
      if (appStatus === "active") {
        auth.startAutoRefresh();
      } else {
        auth.stopAutoRefresh();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      appState.remove();
      auth.stopAutoRefresh();
    };
  }, [queryClient]);

  return (
    <AuthSessionContext.Provider value={state}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSession(): AuthSessionState {
  const state = useContext(AuthSessionContext);

  if (!state) {
    throw new Error(
      "useAuthSession은 AuthSessionProvider 안에서만 쓸 수 있습니다."
    );
  }

  return state;
}

/**
 * Asks for the stored session again after `unreachable`.
 *
 * The answer arrives through the provider's subscription, like every other
 * change to the session. Supabase answers from memory for a minute after a
 * failed refresh, so pressing again right away changes nothing.
 */
export function useSessionRetry() {
  const [isRetrying, setIsRetrying] = useState(false);

  const retry = useCallback(() => {
    setIsRetrying(true);
    getSupabaseClient()
      .auth.getSession()
      .catch(() => undefined)
      .finally(() => setIsRetrying(false));
  }, []);

  return { isRetrying, retry };
}
