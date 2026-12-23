import { createApp } from "./app";

/**
 * The deployed server. Workers calls the `fetch` of the default export, which
 * is what a Hono app already is.
 */
export default createApp();
