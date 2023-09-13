import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The components keep the .js extension: esbuild reads them as JSX.
export default defineConfig({
  plugins: [react({ include: /\.(js|jsx)$/ })],
  esbuild: {
    loader: "jsx",
    include: /src\/.*\.jsx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: { loader: { ".js": "jsx" } },
  },
  server: { port: 3000 },
  preview: { port: 3000 },
  build: { outDir: "build" },
  test: {
    environment: "jsdom",
    globals: true,
  },
});
