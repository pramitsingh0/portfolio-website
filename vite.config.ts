import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, loadEnv, type PreviewServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { createGiftMiddleware } from "./keepsake/local.mjs";

function mountGift(server: Pick<PreviewServer, "middlewares">) {
  const settings = loadEnv("gift", process.cwd(), "GIFT_");
  if (settings.GIFT_PATH) {
    server.middlewares.use(createGiftMiddleware(settings));
  }
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem,key,p12,pfx,cer,der}",
        ".npmrc",
        ".yarnrc.yml",
        "**/.git/**",
        "**/keepsake-private.local/**",
        "**/keepsake-functions.local/**",
        "**/.netlify/**",
        "**/src/assets/us-images/**",
      ],
    },
  },
  plugins: [
    {
      name: "local-anniversary-page",
      configureServer: mountGift,
      configurePreviewServer: mountGift,
    },
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
