import { safeValidateUIMessages, type UIMessage } from "ai";
import { z } from "zod";

/**
 * What `POST /ai/chat` accepts. The message shape belongs to the AI SDK, so its
 * own validator decides it and nothing here repeats that shape. The input type
 * is what the app sees through Hono RPC.
 */
export const chatRequestSchema = z.object({
  messages: z.custom<UIMessage[]>().transform(async (messages, context) => {
    const result = await safeValidateUIMessages({ messages });

    if (!result.success) {
      context.addIssue({ code: "custom", message: "Invalid UI messages." });

      return z.NEVER;
    }

    return result.data;
  }),
});
