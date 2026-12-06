import { Pool } from "@neondatabase/serverless";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, describe, expect, it } from "vitest";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { carregarAreaDoProdutor, carregarDoRestaurante } from "@/domain/areaDoProdutor";
import { listarExperiencias } from "@/domain/experiencias";
import { proximaData } from "@/domain/horarios";
import { registrarInteresse } from "@/domain/interesses";
import { contarNaoLidas, criarNotificacao, listarNotificacoes, marcarComoLida, marcarTodasComoLidas } from "@/domain/notificacoes";
import {
  confirmarDefinitivo,
  decidirAjusteDoProdutor,
  decidirProposta,
  expirarPendencias,
  identificarOportunidades,
  responderConvite,
} from "@/domain/orquestracao";
import { produtorDaSessao, salvarPerfil, type PerfilDoProdutor } from "@/domain/produtorDaSessao";
import { MAX_AVISOS_POR_DIA, rodarRadar, salvarRadar } from "@/domain/radar";
import { buscarSessao, criarSessao, type Sessao } from "@/domain/sessoes";

const agora = new Date();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 12 });
const banco: Banco = drizzle(pool, { schema });
const criadas: string[] = [];

async function novaSessao() {
  const s = await criarSessao(banco, agora);
  criadas.push(s.workspaceId);
  return (await buscarSessao(banco, s.token, agora)) as Sessao;
}
afterAll(async () => {
  if (criadas.length) await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, criadas));
  await pool.end();
});

const quarta = proximaData(3, agora, 10);
const perfil = (extra: Partial<PerfilDoProdutor> = {}): PerfilDoProdutor => ({
  nome: "Ateliê Barro Vivo",
  descricao: "",
  atividades: ["Cerâmica"],
  regioes: ["Pinheiros"],
  diasDaSemana: [3],
  periodos: ["tarde"],
  duracaoMin: 90,
  minimo: 8,
  maximo: 12,
  cacheCents: 45000,
  custoVariavelCents: 2200,
  fornecemMateriais: true,
  infraestrutura: ["Mesa grande"],
  recebePropostas: true,
  ...extra,
});
const interesse = { atividade: "Cerâmica", regiao: "Pinheiros", orcamento: 130, data: quarta, periodo: "tarde", pessoas: 2, confirmado: true };

// Sessão com produtor e interesse; já roda a detecção uma vez.
async function cenario(extra: Partial<PerfilDoProdutor> = {}) {
  const sessao = await novaSessao();
  const salvo = await salvarPerfil(banco, sessao, perfil(extra), agora);
  if (!salvo.ok) throw new Error(salvo.erro);
  const i = await registrarInteresse(banco, sessao, interesse, agora);
  if (!i.ok) throw new Error(i.erro);
  const r = await identificarOportunidades(banco, sessao, agora);
  return { sessao, produtor: salvo.produtor, r };
}
const convitesDe = async (sessao: Sessao) =>
  banco.select().from(schema.producerInvitations).where(eq(schema.producerInvitations.workspaceId, sessao.workspaceId));
const propostasDe = async (sessao: Sessao) =>
  banco.select().from(schema.experienceProposals).where(eq(schema.experienceProposals.workspaceId, sessao.workspaceId));

// O convite da sessão ao produtor da própria sessão (a detecção também pode convidar produtores da base).
const doProdutor = async (sessao: Sessao, produtorId: string) => (await convitesDe(sessao)).filter((x) => x.producerId === produtorId);

async function atePropostaAprovada() {
  const c = await cenario();
  const [convite] = await doProdutor(c.sessao, c.produtor.id);
  const r = await responderConvite(banco, c.sessao, convite!.id, { acao: "interesse" }, "produtor", agora);
  if (!r.ok || !r.propostaId) throw new Error(JSON.stringify(r));
  return { ...c, convite: convite!, propostaId: r.propostaId };
}

describe("perfil do produtor e isolamento", () => {
  it("salvar de novo atualiza o mesmo registro (um produtor por sessão)", async () => {
    const sessao = await novaSessao();
    const a = await salvarPerfil(banco, sessao, perfil(), agora);
    const b = await salvarPerfil(banco, sessao, perfil({ nome: "Outro Nome", cacheCents: 50000 }), agora);
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) expect(b.produtor.id).toBe(a.produtor.id);
    expect((await produtorDaSessao(banco, sessao))?.feeCents).toBe(50000);
  });
  it("outra sessão não vê o produtor, os convites nem as propostas", async () => {
    const c = await cenario();
    expect((await doProdutor(c.sessao, c.produtor.id)).length).toBeGreaterThanOrEqual(1);
    const outra = await novaSessao();
    expect(await produtorDaSessao(banco, outra)).toBeNull();
    const area = await carregarAreaDoProdutor(banco, outra, agora);
    expect(area.produtor).toBeNull();
    expect(area.convites).toHaveLength(0);
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    expect(await responderConvite(banco, outra, convite!.id, { acao: "interesse" }, "produtor", agora)).toEqual({ ok: false, erro: "nao_encontrado" });
  });
  it("apagar a sessão remove produtor, convites, propostas e notificações", async () => {
    const c = await atePropostaAprovada();
    const ws = c.sessao.workspaceId;
    await banco.delete(schema.workspaces).where(eq(schema.workspaces.id, ws));
    const resto = await Promise.all([
      banco.select().from(schema.producers).where(eq(schema.producers.workspaceId, ws)),
      banco.select().from(schema.producerInvitations).where(eq(schema.producerInvitations.workspaceId, ws)),
      banco.select().from(schema.experienceProposals).where(eq(schema.experienceProposals.workspaceId, ws)),
      banco.select().from(schema.notifications).where(eq(schema.notifications.workspaceId, ws)),
    ]);
    expect(resto.map((x) => x.length)).toEqual([0, 0, 0, 0]);
  });
});

describe("detecção e convites", () => {
  it("interesse compatível gera um convite ao produtor da sessão, com termos e explicação do sistema", async () => {
    const { sessao, produtor, r } = await cenario();
    expect(r.convitesCriados).toBeGreaterThanOrEqual(1);
    const convites = await convitesDe(sessao);
    const meu = convites.filter((c) => c.producerId === produtor.id);
    expect(meu.length).toBeGreaterThanOrEqual(1);
    expect(new Set(meu.map((m) => `${m.opportunityKey}`)).size).toBe(meu.length);
    const t = meu[0]!.terms as { entrada: { cacheCents: number; materiaisCents: number }; minimo: number; data: string };
    expect(t.entrada.cacheCents).toBe(45000);
    expect(t.entrada.materiaisCents).toBe(2200);
    expect(t.minimo).toBeGreaterThanOrEqual(8);
    expect(meu[0]!.status).toBe("enviado");
    const avisos = await listarNotificacoes(banco, sessao, "produtor");
    expect(avisos.some((n) => n.kind === "convite")).toBe(true);
  });
  it("rodar a detecção de novo, ou várias vezes em paralelo, não duplica convites", async () => {
    const { sessao } = await cenario();
    const antes = (await convitesDe(sessao)).length;
    await Promise.all(Array.from({ length: 5 }, () => identificarOportunidades(banco, sessao, agora)));
    const depois = await convitesDe(sessao);
    expect(depois).toHaveLength(antes);
    const pares = new Set(depois.map((c) => `${c.opportunityKey}|${c.producerId}`));
    expect(pares.size).toBe(depois.length);
  });
  it("produtor que não recebe propostas não é convidado", async () => {
    const { sessao, produtor } = await cenario({ recebePropostas: false });
    expect((await convitesDe(sessao)).filter((c) => c.producerId === produtor.id)).toHaveLength(0);
  });
  it("produtor de outra região ou atividade não é convidado", async () => {
    const a = await cenario({ regioes: ["Moema"] });
    expect((await convitesDe(a.sessao)).filter((c) => c.producerId === a.produtor.id)).toHaveLength(0);
    const b = await cenario({ atividades: ["Jazz"] });
    expect((await convitesDe(b.sessao)).filter((c) => c.producerId === b.produtor.id)).toHaveLength(0);
  });
  it("convite sem resposta expira após 48 horas simuladas", async () => {
    const { sessao, produtor } = await cenario();
    await expirarPendencias(banco, sessao, new Date(agora.getTime() + 49 * 3_600_000));
    const meu = (await convitesDe(sessao)).filter((c) => c.producerId === produtor.id);
    expect(meu[0]!.status).toBe("expirado");
    expect(await responderConvite(banco, sessao, meu[0]!.id, { acao: "interesse" }, "produtor", new Date(agora.getTime() + 49 * 3_600_000))).toEqual({
      ok: false,
      erro: "ja_respondido",
    });
  });
});

describe("resposta do produtor", () => {
  it("interesse gera uma proposta por regras (sem IA), e responder duas vezes não duplica", async () => {
    const c = await cenario();
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    const [a, b] = await Promise.all([
      responderConvite(banco, c.sessao, convite!.id, { acao: "interesse" }, "produtor", agora),
      responderConvite(banco, c.sessao, convite!.id, { acao: "interesse" }, "produtor", agora),
    ]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const propostas = await propostasDe(c.sessao);
    expect(propostas).toHaveLength(1);
    expect(propostas[0]!.status).toBe("aguardando_restaurante");
    expect((propostas[0]!.content as { origem: string }).origem).toBe("modelo");
    expect(propostas[0]!.aiProposalId).toBeNull();
  });
  it("recusar encerra o convite e o mesmo produtor não é convidado de novo para a oportunidade", async () => {
    const c = await cenario();
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    expect(await responderConvite(banco, c.sessao, convite!.id, { acao: "recusar" }, "produtor", agora)).toEqual({ ok: true });
    await identificarOportunidades(banco, c.sessao, agora);
    const daOportunidade = (await doProdutor(c.sessao, c.produtor.id)).filter((x) => x.opportunityKey === convite!.opportunityKey);
    expect(daOportunidade).toHaveLength(1);
    expect(daOportunidade[0]!.status).toBe("recusado");
    expect(await propostasDe(c.sessao)).toHaveLength(0);
  });
  it("pedido de ajuste fica registrado e só o restaurante decide", async () => {
    const c = await cenario();
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    const r = await responderConvite(banco, c.sessao, convite!.id, { acao: "ajuste", campo: "cache", valor: 50000, mensagem: "Mais um ajudante" }, "produtor", agora);
    expect(r.ok).toBe(true);
    expect(await propostasDe(c.sessao)).toHaveLength(0);
    const depois = (await convitesDe(c.sessao)).find((x) => x.id === convite!.id)!;
    expect(depois.status).toBe("ajuste_solicitado");
    // Aceito pelo restaurante, o convite volta ao produtor com os termos novos; a proposta só nasce com o interesse dele.
    expect((await decidirAjusteDoProdutor(banco, c.sessao, convite!.id, true, agora)).ok).toBe(true);
    expect(await propostasDe(c.sessao)).toHaveLength(0);
    const volta = (await convitesDe(c.sessao)).find((x) => x.id === convite!.id)!;
    expect(volta.status).toBe("enviado");
    expect((volta.terms as { entrada: { cacheCents: number } }).entrada.cacheCents).toBe(50000);
    expect((await responderConvite(banco, c.sessao, convite!.id, { acao: "interesse" }, "produtor", agora)).ok).toBe(true);
    const propostas = await propostasDe(c.sessao);
    expect(propostas).toHaveLength(1);
    expect((propostas[0]!.terms as { entrada: { cacheCents: number } }).entrada.cacheCents).toBe(50000);
  });
  it("valores de ajuste inválidos são recusados", async () => {
    const c = await cenario();
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    for (const valor of [-1, Number.NaN, 99_999_999])
      expect(await responderConvite(banco, c.sessao, convite!.id, { acao: "ajuste", campo: "cache", valor, mensagem: "" }, "produtor", agora)).toEqual({
        ok: false,
        erro: "dados_invalidos",
      });
  });
});

describe("decisão do restaurante e publicação", () => {
  it("fluxo completo: aprovar, confirmar, publicar uma única vez e avisar o consumidor", async () => {
    const c = await atePropostaAprovada();
    expect(await decidirProposta(banco, c.sessao, c.propostaId, { acao: "aprovar" }, agora)).toEqual({ ok: true, estado: "aguardando_produtor" });
    // Aprovar duas vezes não repete a transição.
    expect(await decidirProposta(banco, c.sessao, c.propostaId, { acao: "aprovar" }, agora)).toEqual({ ok: false, erro: "estado_invalido" });
    const [p] = await propostasDe(c.sessao);
    const r1 = await confirmarDefinitivo(banco, c.sessao, c.propostaId, { versaoVista: p!.termsVersion, como: "produtor" }, agora);
    expect(r1.ok).toBe(true);
    const r2 = await confirmarDefinitivo(banco, c.sessao, c.propostaId, { versaoVista: p!.termsVersion, como: "produtor" }, agora);
    expect(r2).toEqual(r1);
    const experiencias = (await listarExperiencias(banco, c.sessao, agora)).filter((e) => e.produtorId === c.produtor.id);
    expect(experiencias).toHaveLength(1);
    expect(experiencias[0]!.minimo).toBeGreaterThanOrEqual(8);
    const [final] = await propostasDe(c.sessao);
    expect(final!.status).toBe("publicada");
    expect(final!.experienceId).toBe(experiencias[0]!.id);
    const avisos = (await listarNotificacoes(banco, c.sessao, "consumidor")).filter((n) => n.title === "Seu interesse virou realidade!");
    expect(avisos).toHaveLength(1);
    expect(avisos[0]!.link).toBe(`/comer-fora/experiencias/${experiencias[0]!.ref}`);
  });
  it("dois interesses compatíveis do mesmo consumidor geram um único aviso para a experiência", async () => {
    const c = await atePropostaAprovada();
    // Segundo interesse parecido (mesma atividade e região, outro dia próximo) antes da publicação.
    const outro = await registrarInteresse(banco, c.sessao, { ...interesse, pessoas: interesse.pessoas + 1 }, agora);
    expect(outro.ok).toBe(true);
    expect((await decidirProposta(banco, c.sessao, c.propostaId, { acao: "aprovar" }, agora)).ok).toBe(true);
    const [p] = await propostasDe(c.sessao);
    expect((await confirmarDefinitivo(banco, c.sessao, c.propostaId, { versaoVista: p!.termsVersion, como: "produtor" }, agora)).ok).toBe(true);
    const avisos = (await listarNotificacoes(banco, c.sessao, "consumidor")).filter((n) => n.title === "Seu interesse virou realidade!");
    expect(avisos).toHaveLength(1);
  });
  it("não publica sem a aprovação do restaurante", async () => {
    const c = await atePropostaAprovada();
    const r = await confirmarDefinitivo(banco, c.sessao, c.propostaId, { versaoVista: 1, como: "produtor" }, agora);
    expect(r).toEqual({ ok: false, erro: "estado_invalido" });
    expect((await listarExperiencias(banco, c.sessao, agora)).filter((e) => e.produtorId === c.produtor.id)).toHaveLength(0);
  });
  it("mudar só o preço mantém a aprovação; mudar mínimo exige nova confirmação do produtor", async () => {
    const c = await atePropostaAprovada();
    const [antes] = await propostasDe(c.sessao);
    const t = antes!.terms as { entrada: { precoCents: number; capacidade: number }; minimo: number };
    const soPreco = await decidirProposta(banco, c.sessao, c.propostaId, { acao: "ajustar", precoCents: t.entrada.precoCents + 1000, minimo: t.minimo, capacidade: t.entrada.capacidade }, agora);
    expect(soPreco).toEqual({ ok: true, estado: "aguardando_produtor" });
    expect((await propostasDe(c.sessao))[0]!.termsVersion).toBe(antes!.termsVersion);

    const d = await atePropostaAprovada();
    const [antes2] = await propostasDe(d.sessao);
    const t2 = antes2!.terms as { entrada: { precoCents: number; capacidade: number }; minimo: number };
    const mudou = await decidirProposta(banco, d.sessao, d.propostaId, { acao: "ajustar", precoCents: t2.entrada.precoCents, minimo: t2.minimo + 1, capacidade: t2.entrada.capacidade }, agora);
    expect(mudou).toEqual({ ok: true, estado: "reaprovacao_do_produtor" });
    const [depois] = await propostasDe(d.sessao);
    expect(depois!.termsVersion).toBe(antes2!.termsVersion + 1);
    // Confirmar a versão antiga é recusado; a nova publica.
    expect(await confirmarDefinitivo(banco, d.sessao, d.propostaId, { versaoVista: antes2!.termsVersion, como: "produtor" }, agora)).toEqual({ ok: false, erro: "termos_mudaram" });
    expect((await confirmarDefinitivo(banco, d.sessao, d.propostaId, { versaoVista: depois!.termsVersion, como: "produtor" }, agora)).ok).toBe(true);
  });
  it("ajuste inviável é recusado e a proposta continua aguardando o restaurante", async () => {
    const c = await atePropostaAprovada();
    const [p] = await propostasDe(c.sessao);
    const t = p!.terms as { entrada: { precoCents: number; capacidade: number }; minimo: number };
    for (const ajuste of [
      { precoCents: 100, minimo: t.minimo, capacidade: t.entrada.capacidade },
      { precoCents: t.entrada.precoCents, minimo: t.minimo, capacidade: 500 },
      { precoCents: t.entrada.precoCents, minimo: 1, capacidade: t.entrada.capacidade },
    ]) {
      const r = await decidirProposta(banco, c.sessao, c.propostaId, { acao: "ajustar", ...ajuste }, agora);
      expect(r.ok).toBe(false);
    }
    expect((await propostasDe(c.sessao))[0]!.status).toBe("aguardando_restaurante");
  });
  it("recusar a proposta libera o convite para outro produtor e não publica nada", async () => {
    const c = await atePropostaAprovada();
    expect(await decidirProposta(banco, c.sessao, c.propostaId, { acao: "recusar" }, agora)).toEqual({ ok: true, estado: "recusada_pelo_restaurante" });
    expect((await listarExperiencias(banco, c.sessao, agora)).filter((e) => e.produtorId === c.produtor.id)).toHaveLength(0);
    const dados = await carregarDoRestaurante(banco, c.sessao, "ipe", agora);
    expect(dados.propostas.some((p) => p.status === "recusada_pelo_restaurante")).toBe(true);
  });
  it("revalida na confirmação: com o horário já ocupado a proposta fica bloqueada e nada é publicado", async () => {
    const c = await atePropostaAprovada();
    await decidirProposta(banco, c.sessao, c.propostaId, { acao: "aprovar" }, agora);
    const [p] = await propostasDe(c.sessao);
    // Outra experiência do mesmo produtor ocupa a janela antes da confirmação.
    const { publicarExperiencia } = await import("@/domain/experiencias");
    const t = p!.terms as { restauranteSlug: string; data: string; janelaInicio: string; entrada: Parameters<typeof publicarExperiencia>[2]["entrada"]; produtor: { slug: string } };
    const ocupa = await publicarExperiencia(
      banco,
      c.sessao,
      {
        restaurante: t.restauranteSlug === "jatoba" ? "aroeira" : "jatoba",
        produtor: t.produtor.slug,
        atividade: "Cerâmica",
        titulo: "Outra oficina de cerâmica",
        descricao: "Uma tarde para modelar a primeira peça com orientação.",
        incluso: "Materiais do produtor e café da casa.",
        data: t.data,
        janela: t.janelaInicio,
        entrada: t.entrada,
        minimo: 8,
        prazoHoras: 48,
        chave: crypto.randomUUID(),
      },
      agora,
    );
    expect(ocupa.ok).toBe(true);
    const r = await confirmarDefinitivo(banco, c.sessao, c.propostaId, { versaoVista: p!.termsVersion, como: "produtor" }, agora);
    expect(r.ok).toBe(false);
    const [depois] = await propostasDe(c.sessao);
    expect(depois!.status).toBe("bloqueada");
    expect(depois!.blockReason).toBeTruthy();
    expect((await listarExperiencias(banco, c.sessao, agora)).filter((e) => e.produtorId === c.produtor.id)).toHaveLength(1);
  });
});

describe("consistência das condições comerciais", () => {
  it("convite, proposta, simulação financeira e experiência publicada carregam os mesmos valores", async () => {
    const c = await atePropostaAprovada();
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    const [proposta] = await propostasDe(c.sessao);
    const termosDoConvite = convite!.terms as { entrada: Record<string, unknown>; minimo: number };
    const termos = proposta!.terms as { entrada: Record<string, unknown>; minimo: number };
    const fin = proposta!.financial as { entrada: Record<string, unknown> };
    expect(termos).toEqual(termosDoConvite);
    expect(fin.entrada).toEqual(termos.entrada);
    // Valores do produtor cadastrado chegam intactos aos termos.
    expect(termos.entrada.cacheCents).toBe(c.produtor.feeCents);
    expect(termos.entrada.materiaisCents).toBe(c.produtor.materialCostCents);
    await decidirProposta(banco, c.sessao, c.propostaId, { acao: "aprovar" }, agora);
    const r = await confirmarDefinitivo(banco, c.sessao, c.propostaId, { versaoVista: 1, como: "produtor" }, agora);
    expect(r.ok).toBe(true);
    const [publicada] = await banco.select().from(schema.experiences).where(eq(schema.experiences.workspaceId, c.sessao.workspaceId));
    expect(publicada!.simulation).toMatchObject(termos.entrada);
    expect(publicada!.minParticipants).toBe(termos.minimo);
    expect(publicada!.capacity).toBe(termos.entrada.capacidade);
    expect(publicada!.priceCents).toBe(termos.entrada.precoCents);
  });
  it("expiração do convite consulta o próximo produtor compatível sem duplicar", async () => {
    const c = await cenario();
    const [convite] = await doProdutor(c.sessao, c.produtor.id);
    const chave = convite!.opportunityKey;
    const depois = new Date(agora.getTime() + 49 * 3_600_000);
    const casas = await expirarPendencias(banco, c.sessao, depois);
    expect(casas.length).toBeGreaterThan(0);
    await identificarOportunidades(banco, c.sessao, depois);
    await identificarOportunidades(banco, c.sessao, depois);
    const daOportunidade = (await convitesDe(c.sessao)).filter((x) => x.opportunityKey === chave);
    expect(daOportunidade.find((x) => x.producerId === c.produtor.id)!.status).toBe("expirado");
    const ativos = daOportunidade.filter((x) => ["enviado", "visto"].includes(x.status));
    expect(ativos.length).toBeLessThanOrEqual(1);
    expect(new Set(daOportunidade.map((x) => x.producerId)).size).toBe(daOportunidade.length);
  });
});

describe("notificações", () => {
  it("a mesma chave não gera duas notificações; ler e marcar todas funciona", async () => {
    const sessao = await novaSessao();
    const base = { publico: "consumidor" as const, tipo: "teste", chave: "k1", titulo: "t", texto: "x", link: "/comer-fora", agora };
    expect(await criarNotificacao(banco, sessao, base)).toBe(true);
    expect(await criarNotificacao(banco, sessao, base)).toBe(false);
    expect(await criarNotificacao(banco, sessao, { ...base, chave: "k2" })).toBe(true);
    expect(await contarNaoLidas(banco, sessao, "consumidor")).toBe(2);
    const [primeira] = await listarNotificacoes(banco, sessao, "consumidor");
    await marcarComoLida(banco, sessao, primeira!.id, agora);
    expect(await contarNaoLidas(banco, sessao, "consumidor")).toBe(1);
    await marcarTodasComoLidas(banco, sessao, "consumidor", agora);
    expect(await contarNaoLidas(banco, sessao, "consumidor")).toBe(0);
  });
  it("não vaza notificações entre sessões nem entre públicos", async () => {
    const a = await novaSessao();
    const b = await novaSessao();
    await criarNotificacao(banco, a, { publico: "consumidor", tipo: "t", chave: "x", titulo: "t", texto: "x", link: "/comer-fora", agora });
    expect(await listarNotificacoes(banco, b, "consumidor")).toHaveLength(0);
    expect(await listarNotificacoes(banco, a, "produtor")).toHaveLength(0);
    // Marcar a notificação de outra sessão não tem efeito.
    const [n] = await listarNotificacoes(banco, a, "consumidor");
    await marcarComoLida(banco, b, n!.id, agora);
    expect(await contarNaoLidas(banco, a, "consumidor")).toBe(1);
  });
});

describe("Radar Comer Fora (simulado)", () => {
  it("desligado não envia nada", async () => {
    const sessao = await novaSessao();
    expect(await rodarRadar(banco, sessao, agora)).toEqual({ estado: "desligado" });
    expect(await listarNotificacoes(banco, sessao, "consumidor")).toHaveLength(0);
  });
  it("respeita o limite diário, não repete alvo e valida bairro e hora", async () => {
    const sessao = await novaSessao();
    expect(await salvarRadar(banco, sessao, { ligado: true, regiao: "Lugar nenhum", hora: "12:15" }, agora)).toBe(false);
    expect(await salvarRadar(banco, sessao, { ligado: true, regiao: "Pinheiros", hora: "03:00" }, agora)).toBe(false);
    expect(await salvarRadar(banco, sessao, { ligado: true, regiao: "Pinheiros", hora: "12:15" }, agora)).toBe(true);
    const a = await rodarRadar(banco, sessao, agora);
    expect(a.estado).toBe("ok");
    if (a.estado !== "ok") return;
    const novas = a.avisos.filter((x) => x.situacao === "enviada");
    expect(novas.length).toBeLessThanOrEqual(MAX_AVISOS_POR_DIA);
    expect(a.enviadasHoje).toBeLessThanOrEqual(MAX_AVISOS_POR_DIA);
    const b = await rodarRadar(banco, sessao, agora);
    if (b.estado === "ok") expect(b.avisos.filter((x) => x.situacao === "enviada")).toHaveLength(0);
    const guardadas = (await listarNotificacoes(banco, sessao, "consumidor")).filter((n) => n.kind === "radar");
    expect(guardadas).toHaveLength(novas.length);
    // Rodadas em paralelo também não passam do limite.
    await Promise.all(Array.from({ length: 4 }, () => rodarRadar(banco, sessao, agora)));
    expect((await listarNotificacoes(banco, sessao, "consumidor")).filter((n) => n.kind === "radar").length).toBeLessThanOrEqual(MAX_AVISOS_POR_DIA);
  });
  it("o modo leitura descreve o que foi enviado sem criar avisos", async () => {
    const sessao = await novaSessao();
    await salvarRadar(banco, sessao, { ligado: true, regiao: "Pinheiros", hora: "12:15" }, agora);
    await rodarRadar(banco, sessao, agora);
    const antes = (await listarNotificacoes(banco, sessao, "consumidor")).length;
    const primeira = await rodarRadar(banco, sessao, agora);
    const novas = primeira.estado === "ok" ? primeira.avisos.filter((x) => x.situacao === "enviada").map((x) => x.modalidade) : [];
    const leitura = await rodarRadar(banco, sessao, agora, { leitura: true, novas });
    expect((await listarNotificacoes(banco, sessao, "consumidor")).length).toBe(antes);
    // Nada novo foi enviado na segunda rodada: sem `novas`, tudo aparece como já avisado.
    expect(novas).toHaveLength(0);
    if (leitura.estado === "ok") expect(leitura.avisos.every((x) => x.situacao === "ja_enviada")).toBe(true);
  });
});

