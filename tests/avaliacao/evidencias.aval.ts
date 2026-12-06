// Registra, por caso, o campo extraído e o trecho citado como evidência, para conferência humana do sentido.
// Uso: IA_EVID=1 IA_EVID_ARQ=<arquivo> IA_AVALIAR=regras npx vitest run --config vitest.avaliacao.config.ts tests/avaliacao/evidencias.aval.ts
import { appendFileSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { describe, it } from "vitest";
import * as schema from "@/db/schema";
import type { Banco } from "@/db/cliente";
import { buscarSessao, criarSessao, type Sessao } from "@/domain/sessoes";
import { chamarModelo } from "@/ia/chamar";
import { ESQUEMA_JSON_DE_INTENCAO, MAX_TOKENS_DE_INTENCAO, mensagemDoUsuario, PROMPT_DE_SISTEMA_DE_INTENCAO, SaidaDeIntencao, validarIntencao } from "@/ia/intencao";
import { CASOS_DE_INTENCAO } from "./casos";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
const banco: Banco = drizzle(pool, { schema });
const agora = new Date();
const NL = String.fromCharCode(10);
describe.skipIf(!process.env.IA_EVID)("evidencias", () => {
  it("registra campo, valor e trecho citado por caso", async () => {
    for (const caso of CASOS_DE_INTENCAO) {
      const s = (await buscarSessao(banco, (await criarSessao(banco, agora)).token, agora)) as Sessao;
      const r = await chamarModelo({ banco, workspaceId: s.workspaceId, tarefa: "intencao", finalidade: "avaliacao", versaoDoPrompt: "intencao@v1" }, { modelo: "claude-haiku-5-5", sistema: PROMPT_DE_SISTEMA_DE_INTENCAO, usuario: mensagemDoUsuario(caso.texto), esquemaZod: SaidaDeIntencao, esquemaJson: ESQUEMA_JSON_DE_INTENCAO, maxTokens: MAX_TOKENS_DE_INTENCAO, esforco: "low", tempoMaximoMs: 12000 });
      if (!r.ok) { appendFileSync(process.env.IA_EVID_ARQ!, caso.id + " FALHA " + r.motivo + NL); continue; }
      const v = validarIntencao(r.dados, caso.texto.replace(/\s+/g, " "), agora);
      const d = r.dados;
      appendFileSync(process.env.IA_EVID_ARQ!, JSON.stringify({ id: caso.id, texto: caso.texto, bruto: { atividades: d.atividades, categorias: d.categorias, ocasiao: d.ocasiao, regiao: d.regiao, orcamento: d.orcamentoPorPessoa, pessoas: d.pessoas, dia: d.diaDaSemana, periodo: d.periodo, amb: d.ambiguidades }, evidencias: d.evidencias, aceitos: { tema: v.criterios.tema, bairro: v.criterios.bairro, orcamento: v.criterios.orcamento, pessoas: v.criterios.pessoas, data: v.criterios.data, periodo: v.criterios.periodo, ocasiao: v.criterios.ocasiao }, descartados: v.descartados }) + NL);
    }
    await pool.end();
  });
});
