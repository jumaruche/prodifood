import { randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, describe, expect, it } from "vitest";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { buscarExperiencia, publicarExperiencia } from "@/domain/experiencias";
import { proximaData } from "@/domain/horarios";
import { carregarPainel } from "@/domain/painel";
import { buscarSessao, criarSessao, type Sessao } from "@/domain/sessoes";
import type { Chamador, RespostaDoModelo } from "@/ia/chamar";
import { prepararProposta } from "@/ia/contextoDaProposta";
import { carregarPropostaDaIA, gerarPropostaComIA, type EntradaDaProposta } from "@/ia/proposta";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 8 });
const banco: Banco = drizzle(pool, { schema });
const agora = new Date();
const criadas: string[] = [];
const terca = proximaData(2, agora, 7);
const ambiente = { ANTHROPIC_API_KEY: "chave-de-teste-nao-real", IA_LIMITE_GLOBAL_USD: "1000", IA_LIMITE_DIARIO_USD: "1000", IA_LIMITE_SESSAO_PROPOSTA: "2" };

async function novaSessao() {
  const s = await criarSessao(banco, agora);
  criadas.push(s.workspaceId);
  return (await buscarSessao(banco, s.token, agora)) as Sessao;
}

afterAll(async () => {
  const linhas = await banco.select().from(schema.aiCalls).where(inArray(schema.aiCalls.workspaceId, criadas));
  const gasto = linhas.reduce((t, l) => t + (l.actualNano ?? l.reservedNano), 0);
  await banco.update(schema.aiBudget).set({ committedNano: sql`greatest(0, ${schema.aiBudget.committedNano} - ${gasto})` }).where(eq(schema.aiBudget.id, "global"));
  await banco.delete(schema.aiCalls).where(inArray(schema.aiCalls.workspaceId, criadas));
  await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, criadas));
  await pool.end();
});

const preparar = async (s: Sessao) => {
  const painel = await carregarPainel(banco, s, "pitanga", agora);
  const p = prepararProposta(painel, { atividade: "Cerâmica", produtor: "atelie-barro", data: terca, inicio: "15:00" });
  if (!p) throw new Error("proposta não preparada");
  return p;
};

// Resposta fundamentada: usa só números e nomes que estão na entrada.
const saidaBoa = (e: EntradaDaProposta) => ({
  titulo: "Café & Cerâmica",
  descricao: "Uma tarde para modelar peças com café e quitutes na mesa.",
  composicao: [
    { item: "Condução e materiais da oficina", responsavel: e.produtor.forneceMateriais ? "produtor" : "casa" },
    { item: "Café e quitutes servidos à mesa", responsavel: "casa" },
  ],
  porQueFazSentido: `${e.demanda.interesses} interesses em ${e.casa.regiao}; ${e.demanda.pedemNesteDiaEPeriodo} pedem este dia e período.`,
  riscos: ["Demanda sintética, sem garantia de compra.", "Preço e cachê são hipóteses editáveis."],
  descartados: e.descartados.map((d) => ({ id: d.id, explicacao: "Não atende às regras desta janela." })),
});

const resposta = (obj: unknown): RespostaDoModelo => ({ texto: JSON.stringify(obj), motivoDeParada: "end_turn", entradaTokens: 900, saidaTokens: 300 });

describe("IA 2: propostas fundamentadas nos registros do sistema", () => {
  it("a entrada vem só do sistema: números, regras de descarte e sem texto livre do navegador", async () => {
    const s = await novaSessao();
    const { entrada } = await preparar(s);
    expect(entrada.casa.nome).toContain("Pitanga");
    expect(entrada.demanda.atividade).toBe("Cerâmica");
    expect(entrada.produtor.nome).toBeTruthy();
    expect(entrada.descartados.every((d) => /^d\d+$/.test(d.id) && d.regraViolada.length > 0)).toBe(true);
    expect(JSON.stringify(entrada)).not.toMatch(/@|https?:/);
  });

  it("gera, guarda, e recarregar não chama o modelo de novo", async () => {
    const s = await novaSessao();
    const p = await preparar(s);
    let chamadas = 0;
    const chamador: Chamador = async () => ((chamadas += 1), resposta(saidaBoa(p.entrada)));
    const ctx = { banco, workspaceId: s.workspaceId, chamador, ambiente };

    expect(await carregarPropostaDaIA(banco, s.workspaceId, p.chave)).toBeNull();
    const r = await gerarPropostaComIA(ctx, p.entrada, p.chave);
    expect(r.tipo).toBe("gerada");
    expect(chamadas).toBe(1);

    for (let i = 0; i < 3; i++) {
      const lida = await carregarPropostaDaIA(banco, s.workspaceId, p.chave);
      expect(lida?.proposta.origem).toBe("ia");
      expect(lida?.proposta.titulo).toBe("Café & Cerâmica");
    }
    expect(chamadas).toBe(1);

    // Não há texto bruto na telemetria; só contagens, custo e identificadores.
    const [c] = await banco.select().from(schema.aiCalls).where(eq(schema.aiCalls.workspaceId, s.workspaceId));
    expect(c).toMatchObject({ task: "proposta", status: "ok", promptVersion: "proposta@v2" });
    expect(Object.keys(c!).some((k) => /text|prompt$|content|input$|output$/i.test(k))).toBe(false);

    // Outra sessão não enxerga a proposta.
    const outra = await novaSessao();
    expect(await carregarPropostaDaIA(banco, outra.workspaceId, p.chave)).toBeNull();
  });

  it("resposta com número ou produtor inventado é descartada, marcada como rejeitada e nada é guardado", async () => {
    const s = await novaSessao();
    const p = await preparar(s);
    const ruim = { ...saidaBoa(p.entrada), porQueFazSentido: "Com 987 interesses em Pinheiros, vale muito a pena." };
    const r = await gerarPropostaComIA({ banco, workspaceId: s.workspaceId, chamador: async () => resposta(ruim), ambiente }, p.entrada, p.chave);
    expect(r).toEqual({ tipo: "sem_ia", motivo: "validacao" });
    expect(await carregarPropostaDaIA(banco, s.workspaceId, p.chave)).toBeNull();
    const [c] = await banco.select().from(schema.aiCalls).where(eq(schema.aiCalls.workspaceId, s.workspaceId));
    expect(c).toMatchObject({ status: "rejected" });
    expect(c!.reason).toContain("numero_nao_fornecido");
  });

  it("instrução escondida na saída do modelo (promessa de lotação) é barrada", async () => {
    const s = await novaSessao();
    const p = await preparar(s);
    const ruim = { ...saidaBoa(p.entrada), descricao: "Lotação garantida em todas as datas, sem risco nenhum." };
    const r = await gerarPropostaComIA({ banco, workspaceId: s.workspaceId, chamador: async () => resposta(ruim), ambiente }, p.entrada, p.chave);
    expect(r).toEqual({ tipo: "sem_ia", motivo: "validacao" });
  });

  it("respeita o limite de propostas por sessão e não chama o modelo acima dele", async () => {
    const s = await novaSessao();
    const p = await preparar(s);
    let chamadas = 0;
    const chamador: Chamador = async () => ((chamadas += 1), resposta(saidaBoa(p.entrada)));
    const ctx = { banco, workspaceId: s.workspaceId, chamador, ambiente };
    expect((await gerarPropostaComIA(ctx, p.entrada, p.chave)).tipo).toBe("gerada");
    expect((await gerarPropostaComIA(ctx, p.entrada, p.chave)).tipo).toBe("gerada");
    expect(await gerarPropostaComIA(ctx, p.entrada, p.chave)).toEqual({ tipo: "sem_ia", motivo: "limite_sessao" });
    expect(chamadas).toBe(2);
    // A proposta já guardada continua disponível.
    expect(await carregarPropostaDaIA(banco, s.workspaceId, p.chave)).not.toBeNull();
  });

  it("falha do provedor mantém a proposta por regras e não guarda nada", async () => {
    const s = await novaSessao();
    const p = await preparar(s);
    const r = await gerarPropostaComIA({ banco, workspaceId: s.workspaceId, chamador: async () => resposta("isto não é json"), ambiente }, p.entrada, p.chave);
    expect(r.tipo).toBe("sem_ia");
    expect(await carregarPropostaDaIA(banco, s.workspaceId, p.chave)).toBeNull();
  });

  it("publicação registra o apoio de IA só quando a proposta pertence à sessão", async () => {
    const s = await novaSessao();
    const p = await preparar(s);
    const g = await gerarPropostaComIA({ banco, workspaceId: s.workspaceId, chamador: async () => resposta(saidaBoa(p.entrada)), ambiente }, p.entrada, p.chave);
    if (g.tipo !== "gerada") throw new Error("não gerou");
    const pedido = (apoioIa?: string) => ({
      restaurante: "pitanga",
      produtor: "atelie-barro",
      atividade: "Cerâmica",
      titulo: "Café & Cerâmica",
      descricao: "Uma tarde para modelar sua primeira peça.",
      incluso: "Materiais do produtor e café da casa.",
      data: terca,
      janela: "15:00",
      entrada: { precoCents: 12000, participantes: 16, capacidade: 20, alimentacaoCents: 3500, materiaisCents: 2500, materiaisInclusos: false, cacheCents: 60000, outrosCents: 0, taxaBps: 1200 },
      minimo: 14,
      prazoHoras: 48,
      chave: randomUUID(),
      apoioIa,
    });
    const ok = await publicarExperiencia(banco, s, pedido(g.guardada.id), agora);
    if (!ok.ok) throw new Error(JSON.stringify(ok));
    expect((await buscarExperiencia(banco, s, ok.id, agora))?.apoioIa).toEqual({ modelo: "claude-haiku-5-5", versao: "proposta@v2" });

    // Identificador de outra sessão é ignorado: a publicação segue, sem a marca.
    const outra = await novaSessao();
    const sem = await publicarExperiencia(banco, outra, pedido(g.guardada.id), agora);
    if (!sem.ok) throw new Error(JSON.stringify(sem));
    expect((await buscarExperiencia(banco, outra, sem.id, agora))?.apoioIa).toBeNull();
  });
});
