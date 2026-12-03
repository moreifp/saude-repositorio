import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Carimbo deste build: vai no app (__APP_VERSION__) e em /version.json (aviso "Nova versão").
const APP_VERSION = new Date().toISOString();
const versaoApp = () => ({
  name: "versao-app",
  apply: "build",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ v: APP_VERSION }) });
  },
});

export default defineConfig({
  plugins: [react(), versaoApp()],
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
  build: { target: "es2020" },
});
