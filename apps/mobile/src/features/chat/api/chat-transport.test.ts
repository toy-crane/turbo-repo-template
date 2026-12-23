import { beforeEach, expect, jest, test } from "@jest/globals";
import type { UIMessage } from "ai";
import { fetch as expoFetch } from "expo/fetch";

import { createChatTransport } from "@/features/chat/api/chat-transport";

jest.mock("expo/fetch", () => ({ fetch: jest.fn() }));

const mockFetch = jest.mocked(expoFetch);
const question: UIMessage = {
  id: "m1",
  parts: [{ text: "안녕", type: "text" }],
  role: "user",
};

beforeEach(() => {
  mockFetch.mockReset();
  mockFetch.mockImplementation(() =>
    Promise.resolve({ body: new ReadableStream(), ok: true } as never)
  );
});

function send(transport: ReturnType<typeof createChatTransport>) {
  return transport.sendMessages({
    abortSignal: undefined,
    chatId: "chat-1",
    messageId: undefined,
    messages: [question],
    trigger: "submit-message",
  });
}

test("sends the conversation to the chat API under the current token", async () => {
  let token = "first";
  const transport = createChatTransport(() => token);

  await send(transport);
  token = "refreshed";
  await send(transport);

  expect(mockFetch).toHaveBeenCalledTimes(2);

  const [url, init] = mockFetch.mock.calls[1] ?? [];

  expect(url).toBe("http://127.0.0.1:3900/ai/chat");
  expect(init?.method).toBe("POST");
  expect(new Headers(init?.headers as HeadersInit).get("authorization")).toBe(
    "Bearer refreshed"
  );
  expect(JSON.parse(String(init?.body))).toEqual({ messages: [question] });
});
