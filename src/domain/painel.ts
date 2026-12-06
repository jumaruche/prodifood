// Leitura do ambiente do restaurante: carrega uma vez e calcula tudo por regras.
import { and, asc, desc, eq } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { experienceBookings, experiences, producers, restaurants, restaurantSlots } from "@/db/schema";
import { agregarDemanda } from "./demanda";
import { listarExperiencias, ocupacaoDaJanela } from "./experiencias";
import { sinaisDaDemanda } from "./interesses";
import { produtorVisivel } from "./produtorDaSessao";
import type { Janela } from "./janelas";
import { emCartazDa, montarOportunidade, type Oportunidade } from "./propostas";
import type { Sessao } from "./sessoes";

export const CASA_PADRAO = "pitanga";
// Restaurantes com histórico habitual descrito no refinamento vêm primeiro no seletor.
const PRIMEIROS = ["pitanga", "jatoba"];

// Restaurantes do seletor, com os de histórico habitual primeiro, e a casa escolhida (ou a padrão).
export async function escolherCasa(banco: Banco, casa: string | undefined) {
  const todos = (await banco.select().from(restaurants).orderBy(asc(restaurants.name))).sort(
    (a, b) => Number(PRIMEIROS.includes(b.slug)) - Number(PRIMEIROS.includes(a.slug)),
  );
  const restaurante = todos.find((r) => r.slug === casa) ?? todos.find((r) => r.slug === CASA_PADRAO)!;
  return { restaurantes: todos, restaurante };
}

export async function carregarPainel(banco: Banco, sessao: Sessao, casa: string | undefined, agora: Date) {
  const experienciasDaSessao = await listarExperiencias(banco, sessao, agora);
  const todosRestaurantes = (await banco.select().from(restaurants).orderBy(asc(restaurants.name))).sort(
    (a, b) => Number(PRIMEIROS.includes(b.slug)) - Number(PRIMEIROS.includes(a.slug)),
  );
  const restaurante =
    todosRestaurantes.find((r) => r.slug === casa) ?? todosRestaurantes.find((r) => r.slug === CASA_PADRAO)!;
  const sinais = await sinaisDaDemanda(banco, sessao, agora);
  const produtores = await banco.select().from(producers).where(produtorVisivel(sessao));
  const registros = await banco
    .select()
    .from(restaurantSlots)
    .where(and(eq(restaurantSlots.workspaceId, sessao.workspaceId), eq(restaurantSlots.restaurantId, restaurante.id)));
  const reservas = await banco
    .select({
      origem: experienceBookings.origin,
      status: experienceBookings.status,
      pessoas: experienceBookings.partySize,
    })
    .from(experienceBookings)
    .innerJoin(experiences, eq(experiences.id, experienceBookings.experienceId))
    .where(
      and(eq(experienceBookings.workspaceId, sessao.workspaceId), eq(experiences.restaurantId, restaurante.id)),
    );

  const janelaEm = (data: string, janela: Janela) =>
    ocupacaoDaJanela(experienciasDaSessao, registros, restaurante, data, janela);
  const demanda = agregarDemanda(sinais, restaurante.neighborhood);
  const daCasa = experienciasDaSessao.filter((e) => e.restauranteId === restaurante.id);
  const emCartaz = (atividade: string) => emCartazDa(daCasa, atividade, agora);
  const oportunidades: Oportunidade[] = demanda.atividades
    .flatMap(
      (d) =>
        montarOportunidade(
          restaurante,
          d,
          sinais,
          produtores,
          (data, j) => janelaEm(data, j).disponibilidade,
          agora,
          (data, j) => janelaEm(data, j).produtoresOcupados,
          emCartaz(d.atividade),
        ) ?? [],
    )
    // O que já está em cartaz vai para o fim, sem sair da lista.
    .sort((a, b) => Number(a.viabilidade === "em_cartaz") - Number(b.viabilidade === "em_cartaz"));

  return {
    restaurantes: todosRestaurantes,
    restaurante,
    sinais,
    produtores,
    demanda,
    oportunidades,
    janelaEm,
    emCartaz,
    reservas,
    experiencias: daCasa,
  };
}

export function listarTodasAsReservasDeExperiencia(banco: Banco, sessao: Sessao) {
  return banco
    .select({
      id: experienceBookings.id,
      rotulo: experienceBookings.label,
      origem: experienceBookings.origin,
      status: experienceBookings.status,
      pessoas: experienceBookings.partySize,
      experienciaId: experiences.id,
      titulo: experiences.title,
      situacao: experiences.status,
      inicio: experiences.startsAt,
      restaurante: restaurants.name,
      casa: restaurants.slug,
    })
    .from(experienceBookings)
    .innerJoin(experiences, eq(experiences.id, experienceBookings.experienceId))
    .innerJoin(restaurants, eq(restaurants.id, experiences.restaurantId))
    .where(eq(experienceBookings.workspaceId, sessao.workspaceId))
    .orderBy(desc(experienceBookings.createdAt));
}
