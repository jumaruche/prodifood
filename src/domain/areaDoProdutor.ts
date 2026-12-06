// Leituras da área do produtor e das propostas do restaurante (Incremento 5). Só lê; as transições ficam em orquestracao.ts.
import { desc, eq } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { experienceProposals, producerInvitations, producers, restaurants } from "@/db/schema";
import { listarExperiencias } from "./experiencias";
import { expirarEReavaliar, remuneracaoDoProdutor, type ExplicacaoDoConvite, type Termos } from "./orquestracao";
import { produtorDaSessao } from "./produtorDaSessao";
import type { Proposta } from "./propostas";
import type { Sessao } from "./sessoes";
import { simular, type Simulacao } from "./simulador";

export type Convite = Omit<typeof producerInvitations.$inferSelect, "terms" | "explanation" | "response"> & {
  terms: Termos;
  explanation: ExplicacaoDoConvite;
  response: Record<string, unknown> | null;
  restaurante: string;
  produtorNome: string;
  produtorDaBase: boolean;
};
export type PropostaRecebida = Omit<typeof experienceProposals.$inferSelect, "terms" | "financial" | "content"> & {
  terms: Termos;
  financial: { entrada: Termos["entrada"]; resultado: Simulacao };
  content: Proposta;
  restaurante: string;
  produtorNome: string;
  produtorDaBase: boolean;
};

const comoConvite = (l: { c: typeof producerInvitations.$inferSelect; restaurante: string; produtor: typeof producers.$inferSelect }): Convite => ({
  ...l.c,
  terms: l.c.terms as Termos,
  explanation: l.c.explanation as ExplicacaoDoConvite,
  response: l.c.response as Record<string, unknown> | null,
  restaurante: l.restaurante,
  produtorNome: l.produtor.name,
  produtorDaBase: l.produtor.workspaceId === null,
});
const comoProposta = (l: { p: typeof experienceProposals.$inferSelect; restaurante: string; produtor: typeof producers.$inferSelect }): PropostaRecebida => ({
  ...l.p,
  terms: l.p.terms as Termos,
  financial: l.p.financial as PropostaRecebida["financial"],
  content: l.p.content as Proposta,
  restaurante: l.restaurante,
  produtorNome: l.produtor.name,
  produtorDaBase: l.produtor.workspaceId === null,
});

export function selecionarConvites(banco: Banco, sessao: Sessao) {
  return banco
    .select({ c: producerInvitations, restaurante: restaurants.name, produtor: producers })
    .from(producerInvitations)
    .innerJoin(restaurants, eq(restaurants.id, producerInvitations.restaurantId))
    .innerJoin(producers, eq(producers.id, producerInvitations.producerId))
    .where(eq(producerInvitations.workspaceId, sessao.workspaceId))
    .orderBy(desc(producerInvitations.createdAt));
}
export function selecionarPropostas(banco: Banco, sessao: Sessao) {
  return banco
    .select({ p: experienceProposals, restaurante: restaurants.name, produtor: producers })
    .from(experienceProposals)
    .innerJoin(restaurants, eq(restaurants.id, experienceProposals.restaurantId))
    .innerJoin(producers, eq(producers.id, experienceProposals.producerId))
    .where(eq(experienceProposals.workspaceId, sessao.workspaceId))
    .orderBy(desc(experienceProposals.createdAt));
}

export async function carregarAreaDoProdutor(banco: Banco, sessao: Sessao, agora: Date) {
  await expirarEReavaliar(banco, sessao, agora);
  const produtor = await produtorDaSessao(banco, sessao);
  if (!produtor) return { produtor: null, convites: [] as Convite[], propostas: [] as PropostaRecebida[], eventos: [] };
  const convites = (await selecionarConvites(banco, sessao)).filter((l) => l.c.producerId === produtor.id).map(comoConvite);
  const propostas = (await selecionarPropostas(banco, sessao)).filter((l) => l.p.producerId === produtor.id).map(comoProposta);
  const eventos = (await listarExperiencias(banco, sessao, agora)).filter((e) => e.produtorId === produtor.id && e.situacao !== "cancelled");
  return { produtor, convites, propostas, eventos };
}

export async function carregarConvite(banco: Banco, sessao: Sessao, id: string) {
  const linhas = await selecionarConvites(banco, sessao);
  const l = linhas.find((x) => x.c.id === id);
  return l ? comoConvite(l) : null;
}

export async function carregarDoRestaurante(banco: Banco, sessao: Sessao, casa: string, agora: Date) {
  await expirarEReavaliar(banco, sessao, agora);
  const [r] = await banco.select({ id: restaurants.id }).from(restaurants).where(eq(restaurants.slug, casa));
  const propostas = (await selecionarPropostas(banco, sessao)).filter((l) => l.p.restaurantId === r?.id).map(comoProposta);
  const convites = (await selecionarConvites(banco, sessao)).filter((l) => l.c.restaurantId === r?.id).map(comoConvite);
  return { propostas, convites };
}

export async function carregarProposta(banco: Banco, sessao: Sessao, id: string) {
  const l = (await selecionarPropostas(banco, sessao)).find((x) => x.p.id === id);
  return l ? comoProposta(l) : null;
}

// Valores a receber nos extremos do evento (mínimo e capacidade). O reembolso de materiais é repasse de custo
// (já contado uma única vez nos custos do restaurante); o ganho do produtor é o cachê fixo.
export const reembolsoDeMateriais = (t: Termos, participantes: number) =>
  t.produtor.fornecemMateriais ? t.entrada.materiaisCents * participantes : 0;
export const faixaDeRemuneracao = (t: Termos) => ({
  cache: t.entrada.cacheCents,
  reembolsoMinimo: reembolsoDeMateriais(t, t.minimo),
  reembolsoMaximo: reembolsoDeMateriais(t, t.entrada.capacidade),
  minima: remuneracaoDoProdutor(t, t.minimo),
  maxima: remuneracaoDoProdutor(t, t.entrada.capacidade),
  estimada: remuneracaoDoProdutor(t, t.entrada.participantes),
});
export const resultadoDe = (t: Termos) => simular(t.entrada)!;
