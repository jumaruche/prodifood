import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Avaliação das IAs. Só roda com IA_AVALIAR=regras (sem custo) ou IA_AVALIAR=ia (chamadas pagas, exige chave).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" só existe para impedir a importação no navegador; aqui roda no servidor (Node).
      "server-only": fileURLToPath(new URL("./tests/avaliacao/server-only-vazio.ts", import.meta.url)),
    },
  },
  test: { include: ["tests/avaliacao/**/*.aval.ts"], testTimeout: 300_000, hookTimeout: 60_000, fileParallelism: false },
});
