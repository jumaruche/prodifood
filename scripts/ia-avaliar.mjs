// Executa a avaliação das IAs. Uso: node scripts/ia-avaliar.mjs regras | ia
//   regras → só a linha de base por palavras-chave: sem chave e sem custo.
//   ia     → também a IA real: exige ANTHROPIC_API_KEY em .env.local e faz chamadas pagas, dentro do orçamento global.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const modo = process.argv[2];
if (modo !== "regras" && modo !== "ia") {
  console.error("Uso: node scripts/ia-avaliar.mjs regras | ia");
  process.exit(2);
}
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (modo === "ia" && !process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY não está configurada. Nenhuma chamada paga foi feita.");
  process.exit(3);
}
const r = spawnSync("npx", ["vitest", "run", "--config", "vitest.avaliacao.config.ts"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, IA_AVALIAR: modo },
});
process.exit(r.status ?? 1);
