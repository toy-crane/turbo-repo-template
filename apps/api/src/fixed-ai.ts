import type {
  LanguageModelV4Prompt,
  LanguageModelV4StreamPart,
} from "@ai-sdk/provider";
import { MockLanguageModelV4, simulateReadableStream } from "ai/test";

import { createApp } from "./app";

/**
 * The local server that journey tests talk to. Everything except the model is
 * the real app: authentication, validation and streaming all run. Only the
 * answer is fixed, because a real model words it differently every time and a
 * journey has to fail for one reason only.
 *
 * It is a separate entry so the deployed server never carries a switch that
 * could turn the real model off.
 */
export const FIXED_ANSWER =
  "정해진 답변입니다. 여정 테스트가 이 문장을 찾습니다.";

const chunks: LanguageModelV4StreamPart[] = [
  { type: "stream-start", warnings: [] },
  { id: "0", type: "text-start" },
  ...FIXED_ANSWER.split(" ").map((word) => ({
    delta: `${word} `,
    id: "0",
    type: "text-delta" as const,
  })),
  { id: "0", type: "text-end" },
  {
    finishReason: { raw: undefined, unified: "stop" },
    type: "finish",
    usage: {
      inputTokens: {
        cacheRead: undefined,
        cacheWrite: undefined,
        noCache: undefined,
        total: undefined,
      },
      outputTokens: {
        reasoning: undefined,
        text: undefined,
        total: undefined,
      },
    },
  },
];

/** Sending exactly this makes the answer fail, so the failure can be seen. */
const FAILING_QUESTION = "fail";

function lastQuestion(prompt: LanguageModelV4Prompt): string {
  const last = prompt.at(-1);

  return last?.role === "user"
    ? last.content
        .map((part) => (part.type === "text" ? part.text : ""))
        .join("")
        .trim()
    : "";
}

const model = new MockLanguageModelV4({
  doStream: ({ prompt }) =>
    lastQuestion(prompt) === FAILING_QUESTION
      ? Promise.reject(new Error("정해진 실패입니다."))
      : Promise.resolve({
          // A fresh stream per request: a stream can be read only once.
          stream: simulateReadableStream({
            chunkDelayInMs: 50,
            chunks,
            initialDelayInMs: 300,
          }),
        }),
});

export default createApp({ model })
  // How `bun run e2e` tells this server from one that calls a real model.
  .get("/fixed-ai", (c) => c.json({ fixedAi: true }));
