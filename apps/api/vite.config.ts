import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [cloudflare()],
  // An address the Android Emulator reaches as 10.0.2.2, and a port that fails
  // when taken instead of moving to one the app was not told about.
  server: { host: "127.0.0.1", port: 3900, strictPort: true },
});
