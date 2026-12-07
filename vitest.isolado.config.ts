import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const aqui = (caminho: string) => fileURLToPath(new URL(caminho, import.meta.url));

// Testes de integração existentes (tests/integracao) executados, sem alteração, contra um PGlite em memória.
// Os dois módulos do Neon são trocados por adaptadores do PGlite. NÃO substitui a validação no Neon real:
// ver docs/29-demanda-ampliada.md (diferenças de concorrência e transações).
export default defineConfig({
  resolve: {
    alias: [
      { find: "@neondatabase/serverless", replacement: aqui("./tests/isolado/neon-pool.ts") },
      { find: "drizzle-orm/neon-serverless", replacement: aqui("./tests/isolado/neon-drizzle.ts") },
      { find: /^@\//, replacement: aqui("./src") + "/" },
    ],
  },
  test: {
    include: ["tests/integracao/**/*.int.ts"],
    setupFiles: ["tests/isolado/preparar.ts"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
