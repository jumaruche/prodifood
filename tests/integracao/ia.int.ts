import { Pool } from "@neondatabase/serverless";
import { eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, describe, expect, it } from "vitest";
import { z } from "zod";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { criarSessao } from "@/domain/sessoes";
import { type Chamador, chamarModelo, FalhaDoProvedor, type RespostaDoModelo } from "@/ia/chamar";
import { interpretarPedido } from "@/ia/buscar";
import { custoMaximoNano } from "@/ia/custo";
import { gastoTotalNano } from "@/ia/orcamento";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 12 });
const banco: Banco = drizzle(pool, { schema });
const sessoes: string[] = [];
const agora = new Date();

const SAIDA = z.object({ ok: z.boolean() });
const base = (extra: Record<string, string> = {}) => ({
  ANTHROPIC_API_KEY: "chave-de-teste-nao-real",
  IA_LIMITE_GLOBAL_USD: "1000",
  IA_LIMITE_DIARIO_USD: "1000",
  ...extra,
});

async function nova() {
  const s = await criarSessao(banco, agora);
  sessoes.push(s.workspaceId);
  return s.workspaceId;
}

const resposta = (texto: unknown, extra: Partial<RespostaDoModelo> = {}): RespostaDoModelo => ({
  texto: typeof texto === "string" ? texto : JSON.stringify(texto),
  motivoDeParada: "end_turn",
  entradaTokens: 1000,
  saidaTokens: 200,
  ...extra,
});

const entrada = (workspaceId: string, chamador: Chamador, ambiente: Record<string, string | undefined> = base(), tarefa: "intencao" | "proposta" = "intencao") => ({
  ctx: { banco, workspaceId, tarefa, versaoDoPrompt: "teste@v0", chamador, ambiente },
  e: {
    modelo: "claude-haiku-5-5" as const,
    sistema: "s".repeat(500),
    usuario: "u".repeat(100),
    esquemaZod: SAIDA,
    esquemaJson: {},
    maxTokens: 1000,
    esforco: "low" as const,
    tempoMaximoMs: 2000,
  },
});

const chamadas = (workspaceId: string) => banco.select().from(schema.aiCalls).where(eq(schema.aiCalls.workspaceId, workspaceId));

describe("controle de gasto da IA no banco real", () => {
  // Devolve ao orçamento global o que os testes gravaram e apaga a telemetria de teste.
  afterAll(async () => {
    const linhas = await banco.select().from(schema.aiCalls).where(inArray(schema.aiCalls.workspaceId, sessoes));
    const gasto = linhas.reduce((t, l) => t + (l.actualNano ?? l.reservedNano), 0);
    await banco.update(schema.aiBudget).set({ committedNano: sql`greatest(0, ${schema.aiBudget.committedNano} - ${gasto})` }).where(eq(schema.aiBudget.id, "global"));
    await banco.delete(schema.aiCalls).where(inArray(schema.aiCalls.workspaceId, sessoes));
    await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, sessoes));
    await pool.end();
  });

  it("sem chave ou com a chave de emergência, não chama o modelo nem reserva custo", async () => {
    const w = await nova();
    let chamou = false;
    const f: Chamador = async () => ((chamou = true), resposta({ ok: true }));
    const a = entrada(w, f, { ANTHROPIC_API_KEY: "" });
    expect(await chamarModelo(a.ctx, a.e)).toEqual({ ok: false, motivo: "desabilitada" });
    const b = entrada(w, f, base({ IA_HABILITADA: "nao" }));
    expect(await chamarModelo(b.ctx, b.e)).toEqual({ ok: false, motivo: "desabilitada" });
    expect(chamou).toBe(false);
    expect(await chamadas(w)).toHaveLength(0);
  });

  it("troca o pior caso reservado pelo custo efetivo informado em usage", async () => {
    const w = await nova();
    const antes = await gastoTotalNano(banco);
    const { ctx, e } = entrada(w, async () => resposta({ ok: true }));
    const r = await chamarModelo(ctx, e);
    expect(r.ok).toBe(true);
    const [c] = await chamadas(w);
    expect(c).toMatchObject({ status: "ok", inputTokens: 1000, outputTokens: 200, actualNano: 1000 * 100 + 200 * 500, promptVersion: "teste@v0", model: "claude-haiku-5-5" });
    expect(c!.reservedNano).toBe(custoMaximoNano("claude-haiku-5-5", 600, 1000));
    expect(c!.latencyMs).not.toBeNull();
    expect((await gastoTotalNano(banco)) - antes).toBe(c!.actualNano);
  });

  it("recusa a chamada que passaria do teto global, e a recusada não consome nada", async () => {
    const w = await nova();
    const teto = (await gastoTotalNano(banco)) + custoMaximoNano("claude-haiku-5-5", 600, 1000) * 1.5;
    const ambiente = base({ IA_LIMITE_GLOBAL_USD: String(teto / 1e9) });
    let n = 0;
    const f: Chamador = async () => (n++, resposta({ ok: true }, { entradaTokens: 0, saidaTokens: 0 }));
    // Chamadas simultâneas: só uma cabe no teto, mesmo reservando ao mesmo tempo.
    const rs = await Promise.all(Array.from({ length: 4 }, () => { const a = entrada(w, f, ambiente); return chamarModelo(a.ctx, a.e); }));
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(rs.filter((r) => !r.ok && r.motivo === "limite_global")).toHaveLength(3);
    expect(n).toBe(1);
    expect(await chamadas(w)).toHaveLength(1);
  });

  it("limite por sessão e por dia", async () => {
    const w = await nova();
    const f: Chamador = async () => resposta({ ok: true }, { entradaTokens: 0, saidaTokens: 0 });
    const a = entrada(w, f, base({ IA_LIMITE_SESSAO_INTENCAO: "2" }));
    expect((await chamarModelo(a.ctx, a.e)).ok).toBe(true);
    expect((await chamarModelo(a.ctx, a.e)).ok).toBe(true);
    expect(await chamarModelo(a.ctx, a.e)).toEqual({ ok: false, motivo: "limite_sessao" });
    // O limite de uma tarefa não bloqueia a outra.
    const p = entrada(w, f, base({ IA_LIMITE_SESSAO_INTENCAO: "2" }), "proposta");
    expect((await chamarModelo(p.ctx, p.e)).ok).toBe(true);

    const w2 = await nova();
    const dia = entrada(w2, f, base({ IA_LIMITE_DIARIO_USD: "0.000001" }));
    expect(await chamarModelo(dia.ctx, dia.e)).toEqual({ ok: false, motivo: "limite_diario" });
    expect(await chamadas(w2)).toHaveLength(0);
  });

  it("tempo esgotado e falha de rede mantêm o pior caso; recusa 4xx da API libera a reserva", async () => {
    const w = await nova();
    const antes = await gastoTotalNano(banco);
    const lento: Chamador = (_p, sinal) => new Promise((_, rej) => sinal.addEventListener("abort", () => rej(new Error("abortado"))));
    const a = entrada(w, lento);
    a.e.tempoMaximoMs = 50;
    expect(await chamarModelo(a.ctx, a.e)).toEqual({ ok: false, motivo: "tempo_esgotado" });
    const reservado = custoMaximoNano("claude-haiku-5-5", 600, 1000);
    expect((await gastoTotalNano(banco)) - antes).toBe(reservado);

    const rede = entrada(w, async () => { throw new FalhaDoProvedor("falha_api", true); });
    expect(await chamarModelo(rede.ctx, rede.e)).toEqual({ ok: false, motivo: "falha_api" });
    expect((await gastoTotalNano(banco)) - antes).toBe(reservado * 2);

    const recusada = entrada(w, async () => { throw new FalhaDoProvedor("falha_api", false); });
    expect(await chamarModelo(recusada.ctx, recusada.e)).toEqual({ ok: false, motivo: "falha_api" });
    expect((await gastoTotalNano(banco)) - antes).toBe(reservado * 2); // a terceira foi liberada
    const status = (await chamadas(w)).map((c) => [c.status, c.reason]).sort();
    expect(status).toEqual([["failed", "falha_api"], ["unknown", "falha_api"], ["unknown", "tempo_esgotado"]]);
  });

  it("resposta recusada, truncada ou fora do esquema não é aceita, mas o custo efetivo é contado", async () => {
    const w = await nova();
    const casos: [RespostaDoModelo, string][] = [
      [resposta("", { motivoDeParada: "refusal" }), "recusada"],
      [resposta("{", { motivoDeParada: "max_tokens" }), "truncada"],
      [resposta("isto não é json"), "invalida"],
      [resposta({ ok: "sim" }), "invalida"],
    ];
    for (const [r, motivo] of casos) {
      const a = entrada(w, async () => r);
      expect(await chamarModelo(a.ctx, a.e)).toEqual({ ok: false, motivo });
    }
    const linhas = await chamadas(w);
    expect(linhas.every((c) => c.status === "rejected" && c.actualNano === 1000 * 100 + 200 * 500)).toBe(true);
  });

  it("a IA do consumidor: critérios validados, filtro explícito vence, e nada do texto é gravado", async () => {
    const w = await nova();
    const texto = "Quero algo criativo com uma amiga no sábado à tarde, até R$ 130 por pessoa. Meu e-mail é pessoa.teste@exemplo.com";
    const f: Chamador = async (p) => {
      expect(p.usuario).not.toContain("pessoa.teste@exemplo.com"); // dado pessoal retirado antes do envio
      expect(p.usuario.startsWith("<pedido>")).toBe(true);
      return resposta({
        escopo: "experiencia", atividades: [], categorias: ["Arte e artesanato"], ocasiao: "nenhuma", regiao: "Moema",
        orcamentoPorPessoa: 130, pessoas: 2, diaDaSemana: "sabado", dataEscrita: "", periodo: "tarde",
        evidencias: [
          { campo: "categoria", trecho: "algo criativo" }, { campo: "pessoas", trecho: "com uma amiga" },
          { campo: "data", trecho: "no sábado" }, { campo: "periodo", trecho: "à tarde" }, { campo: "orcamento", trecho: "R$ 130" },
          { campo: "regiao", trecho: "Moema" }, // inventada: não está no texto
        ],
        ambiguidades: [], naoFiltravel: [],
      });
    };
    const r = await interpretarPedido({ banco, workspaceId: w, chamador: f, ambiente: base() }, texto, { bairro: "Pinheiros" });
    expect(r.tipo === "criterios" && r.origem).toBe("ia");
    if (r.tipo !== "criterios") return;
    expect(r.criterios).toMatchObject({ tema: "Arte e artesanato", orcamento: 130, pessoas: 2, periodo: "tarde", bairro: "Pinheiros", explicitos: ["bairro"] });
    expect(r.descartados).toBe(1);
    expect(r.removidos).toBe(1);
    const [c] = await chamadas(w);
    expect(c!.status).toBe("rejected");
    expect(c!.reason).toBe("campo_sem_evidencia:regiao");
    // A telemetria não guarda o texto nem a resposta.
    expect(JSON.stringify(c)).not.toMatch(/criativo|amiga|pessoa\.teste|Moema/);
  });

  it("a IA do consumidor cai nas regras, identificada, quando a API falha ou o limite chega", async () => {
    const w = await nova();
    const r = await interpretarPedido(
      { banco, workspaceId: w, chamador: async () => { throw new FalhaDoProvedor("falha_api", false); }, ambiente: base() },
      "jazz em Pinheiros no sábado",
      {},
    );
    expect(r).toMatchObject({ tipo: "criterios", origem: "regras", semIA: "falha_api", criterios: { tema: "Jazz", bairro: "Pinheiros" } });
    const limite = await interpretarPedido({ banco, workspaceId: w, chamador: async () => resposta({}), ambiente: base({ IA_LIMITE_SESSAO_INTENCAO: "1" }) }, "jazz", {});
    expect(limite).toMatchObject({ origem: "regras", semIA: "limite_sessao" });
    expect(await interpretarPedido({ banco, workspaceId: w, ambiente: base() }, "   ", {})).toEqual({ tipo: "erro_de_entrada", erro: "vazio" });
  });
});
