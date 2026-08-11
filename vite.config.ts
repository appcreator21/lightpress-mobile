import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: { preset: "cloudflare-pages" },
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    optimizeDeps: {
      // Exclude WASM modules so Vite doesn't break the binary imports
      exclude: [
        "@jsquash/jpeg",
        "@jsquash/png",
        "@jsquash/webp",
        "@jsquash/avif",
        "@jsquash/resize",
      ],
    },
    worker: {
      format: "es",
    },
  },
});