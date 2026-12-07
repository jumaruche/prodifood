import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Testes com SQL real da demanda ampliada em PGlite (cada teste cria o próprio banco em memória).
// Fica fora de "npm test" porque inicializa um Postgres em WebAssembly por teste (alguns segundos).
export default defineConfig({
  resolve: { alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./src", import.meta.url)) + "/" }] },
  test: { include: ["tests/isolado/**/*.iso.ts"], testTimeout: 180_000, hookTimeout: 180_000, fileParallelism: false },
});
