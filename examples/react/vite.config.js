import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import wasm from "vite-plugin-wasm";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig({
  plugins: [react(), nodePolyfills(), wasm()],
  build: { target: "esnext" },
  worker: { format: "es", plugins: () => [wasm()] },
  // Preserve the package's relative Worker/WASM URLs during development.
  optimizeDeps: {
    exclude: ["@luo-luo/file-view", "msg-parser-wasm"],
    // Prebundle the excluded library's CommonJS dependencies for the dev server.
    include: [
      "react-pdf",
      "ahooks",
      "antd",
      "@ant-design/icons",
      "dayjs",
      "rtf-stream-parser",
      "iconv-lite",
      "fabric",
      "comlink",
      "exceljs",
      "@univerjs/presets",
      "@univerjs/preset-sheets-core",
      "@univerjs/preset-sheets-core/locales/zh-CN",
      "@univerjs/presets/preset-sheets-drawing",
    ],
  },
});
