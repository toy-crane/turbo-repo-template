import { exports } from "cloudflare:workers";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

/**
 * The deployed entry on the real Workers runtime with nothing injected: the
 * configuration, the token check, the current-user check and the OpenAI call
 * are all the server's own. Only the network outside the Worker is replaced.
 * What each rule of the API means is tested in `src/app.test.ts`.
 */
const USER_ID = "5f0c1c1e-0000-4000-8000-000000000001";

let publicJwk: object;
let accessToken: string;
let openaiRequests: { authorization: string | null; body: unknown }[];
/** Everything sent to PostHog and Sentry, as the text that left the Worker. */
let posthogRequests: string[];
let sentryRequests: string[];

const OPENAI_EVENTS = [
  {
    response: { created_at: 1, id: "response-1", model: "test-model" },
    type: "response.created",
  },
  {
    item: { id: "message-1", type: "message" },
    output_index: 0,
    type: "response.output_item.added",
  },
  {
    delta: "안녕하세요",
    item_id: "message-1",
    type: "response.output_text.delta",
  },
  {
    item: { id: "message-1", type: "message" },
    output_index: 0,
    type: "response.output_item.done",
  },
  {
    response: { usage: { input_tokens: 1, output_tokens: 1 } },
    type: "response.completed",
  },
];

function readText(request: Request): Promise<string> {
  const { body } = request;
  const isCompressed = request.headers.get("content-encoding") === "gzip";

  return body && isCompressed
    ? new Response(body.pipeThrough(new DecompressionStream("gzip"))).text()
    : request.text();
}

async function answer(request: Request): Promise<Response> {
  const { origin } = new URL(request.url);

  if (origin === "https://posthog.test") {
    posthogRequests.push(await readText(request));

    return Response.json({ results: {} });
  }

  if (origin === "https://sentry.test") {
    sentryRequests.push(await readText(request));

    return Response.json({});
  }

  switch (request.url) {
    case "https://supabase.test/jwks.json":
      return Response.json({ keys: [publicJwk] });
    case "https://supabase.test/auth/v1/user":
      return Response.json({ aud: "authenticated", id: USER_ID });
    case "https://api.openai.com/v1/responses":
      openaiRequests.push({
        authorization: request.headers.get("authorization"),
        body: await request.json(),
      });

      return new Response(
        OPENAI_EVENTS.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(
          ""
        ),
        { headers: { "content-type": "text/event-stream" } }
      );
    default:
      throw new Error(`Unexpected request to ${request.url}`);
  }
}

function sendQuestion(token?: string, signal?: AbortSignal): Promise<Response> {
  return exports.default.fetch("https://api.test/ai/chat", {
    body: JSON.stringify({
      messages: [
        { id: "m1", parts: [{ text: "안녕", type: "text" }], role: "user" },
      ],
    }),
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    method: "POST",
    signal,
  });
}

beforeAll(async () => {
  const { privateKey, publicKey } = await generateKeyPair("ES256", {
    extractable: true,
  });

  publicJwk = { ...(await exportJWK(publicKey)), alg: "ES256", kid: "test" };
  accessToken = await new SignJWT({ role: "authenticated" })
    .setProtectedHeader({ alg: "ES256", kid: "test" })
    .setSubject(USER_ID)
    .setAudience("authenticated")
    .setIssuer("https://supabase.test/auth/v1")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(privateKey);
});

beforeEach(() => {
  openaiRequests = [];
  posthogRequests = [];
  sentryRequests = [];
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) =>
    answer(new Request(input, init))
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("answers the health check", async () => {
  const response = await exports.default.fetch("https://api.test/health");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("rejects a question with no access token", async () => {
  const response = await sendQuestion();

  expect(response.status).toBe(401);
  expect(openaiRequests).toHaveLength(0);
});

test("streams OpenAI's answer to a signed-in person", async () => {
  const response = await sendQuestion(accessToken);

  expect(response.status).toBe(200);
  expect(await response.text()).toContain('"delta":"안녕하세요"');
  expect(openaiRequests).toHaveLength(1);
  expect(openaiRequests[0]?.authorization).toBe("Bearer test-openai-key");
  // The conversation must not stay behind on OpenAI's side.
  expect(openaiRequests[0]?.body).toMatchObject({
    model: "test-model",
    store: false,
  });
});

test("records who used how much AI, without the conversation", async () => {
  await (await sendQuestion(accessToken)).text();

  await vi.waitFor(() => expect(posthogRequests).toHaveLength(1));

  const [sent = ""] = posthogRequests;

  expect(sent).toContain("$ai_generation");
  expect(sent).toContain('"$ai_model":"test-model"');
  expect(sent).toContain('"$ai_output_tokens":1');
  expect(sent).toContain(USER_ID);
  expect(sent).not.toContain("안녕");
  expect(sentryRequests).toHaveLength(0);
});

test("reports a failed answer to Sentry, without the conversation", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(globalThis.fetch).mockImplementation((input, init) => {
    const request = new Request(input, init);

    return request.url.startsWith("https://api.openai.com/")
      ? Promise.resolve(
          Response.json({ error: { message: "bad key" } }, { status: 401 })
        )
      : answer(request);
  });

  await (await sendQuestion(accessToken)).text();

  await vi.waitFor(() => expect(sentryRequests).toHaveLength(1));

  const [sent = ""] = sentryRequests;

  expect(sent).toContain("bad key");
  expect(sent).toContain(USER_ID);
  expect(sent).not.toContain("안녕");
  expect(sent).not.toContain(accessToken);
  expect(posthogRequests).toHaveLength(0);
});

test("does not report a rejected sign-in to Sentry", async () => {
  await sendQuestion();
  await sendQuestion("not-a-token");

  expect(sentryRequests).toHaveLength(0);
});

test("stops the OpenAI call and logs when the app hangs up", async () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const controller = new AbortController();
  let upstream: AbortSignal | undefined;

  vi.mocked(globalThis.fetch).mockImplementation((input, init) => {
    const request = new Request(input, init);

    if (!request.url.startsWith("https://api.openai.com/")) {
      return answer(request);
    }

    upstream = init?.signal ?? undefined;

    // Sends the start of an answer and never ends it.
    return Promise.resolve(
      new Response(
        new ReadableStream({
          start(stream) {
            for (const event of OPENAI_EVENTS.slice(0, 3)) {
              stream.enqueue(
                new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`)
              );
            }
          },
        }),
        { headers: { "content-type": "text/event-stream" } }
      )
    );
  });

  const response = await sendQuestion(accessToken, controller.signal);
  const reader = response.body?.getReader();

  await reader?.read();
  controller.abort();
  await reader?.cancel().catch(() => undefined);

  await vi.waitFor(() => {
    expect(log).toHaveBeenCalledWith("Request aborted on", "POST", "/ai/chat");
  });
  expect(upstream?.aborted).toBe(true);
});
