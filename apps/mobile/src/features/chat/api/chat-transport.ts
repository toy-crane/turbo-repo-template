import { DefaultChatTransport, type UIMessage } from "ai";
import type { InferRequestType } from "hono/client";

import { apiFetch, createApiClient } from "@/shared/api/client";

type ChatRequest = InferRequestType<
  ReturnType<typeof createApiClient>["ai"]["chat"]["$post"]
>["json"];

/**
 * How the app talks to `POST /ai/chat`.
 *
 * The AI SDK sends the request and reads the stream. Hono RPC gives it the
 * address and checks that the body is one the server accepts.
 *
 * `getAccessToken` is a function rather than a token because the transport
 * resolves `headers` on every send. Passing the token itself would freeze
 * whatever was current when the screen mounted, and a refreshed session would
 * then be sent under a dead token.
 */
export function createChatTransport(
  getAccessToken: () => string | undefined
): DefaultChatTransport<UIMessage> {
  return new DefaultChatTransport<UIMessage>({
    api: createApiClient().ai.chat.$url().href,
    fetch: apiFetch,
    headers: (): Record<string, string> => {
      const accessToken = getAccessToken();

      return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
    },
    prepareSendMessagesRequest: ({ messages }) => ({
      body: { messages } satisfies ChatRequest,
    }),
  });
}
