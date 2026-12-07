import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Testes contra o banco real. Cada execução cria as próprias sessões e remove somente elas.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/integracao/**/*.int.ts"], setupFiles: ["tests/integracao-relogio.ts"], testTimeout: 60_000, hookTimeout: 60_000, fileParallelism: false },
});
