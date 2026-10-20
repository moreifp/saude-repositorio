import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Cada build ganha uma versão. O app compara com /version.json e pede para atualizar.
const VERSAO = new Date().toISOString();

export default defineConfig({
  plugins: [react(), {
    name: "versao",
    generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ versao: VERSAO }) }); },
  }],
  define: { __VERSAO__: JSON.stringify(VERSAO) },
  build: { target: "es2020" },
});
