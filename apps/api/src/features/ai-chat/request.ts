import { safeValidateUIMessages, type UIMessage } from "ai";
import { z } from "zod";

/**
 * What `POST /ai/chat` accepts. The message shape belongs to the AI SDK, so its
 * own validator decides it and nothing here repeats that shape. The input type
 * is what the app sees through Hono RPC.
 *
 * A system message is the one well-formed thing refused here: what the model is
 * told to be belongs to the server. The AI SDK refuses it too, but only once the
 * answer has started, where it would be reported as a failure of this server.
 */
export const chatRequestSchema = z.object({
  messages: z.custom<UIMessage[]>().transform(async (messages, context) => {
    const result = await safeValidateUIMessages({ messages });

    if (
      !result.success ||
      result.data.some((message) => message.role === "system")
    ) {
      context.addIssue({ code: "custom", message: "Invalid UI messages." });

      return z.NEVER;
    }

    return result.data;
  }),
});
