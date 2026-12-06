// Central de notificações dentro do app (Incremento 5). Persistidas, sem duplicatas (chave única por sessão)
// e com leitura. Não há push real: o aviso aparece quando a pessoa abre o app.
import { and, count, desc, eq, isNull } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { experiences, interests, notifications, restaurants } from "@/db/schema";
import { diaDaData } from "./formatos";
import { dataLocal, diaDaSemana, horaLocal, inicioDoHorario } from "./horarios";
import { experienciaCompativel } from "./interesses";
import { JANELAS } from "./janelas";
import type { Sessao } from "./sessoes";

export type Publico = "consumidor" | "restaurante" | "produtor";

export interface NovaNotificacao {
  publico: Publico;
  tipo: string;
  chave: string;
  titulo: string;
  texto: string;
  link: string;
  dados?: Record<string, unknown>;
  agora: Date;
}

// Devolve verdadeiro apenas quando a notificação foi criada agora; repetir a mesma chave não faz nada.
export async function criarNotificacao(banco: Pick<Banco, "insert">, sessao: Sessao, n: NovaNotificacao): Promise<boolean> {
  const [nova] = await banco
    .insert(notifications)
    .values({
      workspaceId: sessao.workspaceId,
      audience: n.publico,
      kind: n.tipo,
      dedupKey: n.chave,
      title: n.titulo,
      body: n.texto,
      link: n.link,
      payload: n.dados ?? {},
      createdAt: n.agora,
    })
    .onConflictDoNothing()
    .returning({ id: notifications.id });
  return Boolean(nova);
}

export function listarNotificacoes(banco: Banco, sessao: Sessao, publico: Publico) {
  return banco
    .select()
    .from(notifications)
    .where(and(eq(notifications.workspaceId, sessao.workspaceId), eq(notifications.audience, publico)))
    .orderBy(desc(notifications.createdAt))
    .limit(50);
}

export async function contarNaoLidas(banco: Banco, sessao: Sessao, publico: Publico) {
  const [linha] = await banco
    .select({ n: count() })
    .from(notifications)
    .where(and(eq(notifications.workspaceId, sessao.workspaceId), eq(notifications.audience, publico), isNull(notifications.readAt)));
  return linha?.n ?? 0;
}

export async function marcarComoLida(banco: Banco, sessao: Sessao, id: string, agora: Date) {
  await banco
    .update(notifications)
    .set({ readAt: agora })
    .where(and(eq(notifications.id, id), eq(notifications.workspaceId, sessao.workspaceId), isNull(notifications.readAt)));
}

export async function marcarTodasComoLidas(banco: Banco, sessao: Sessao, publico: Publico, agora: Date) {
  await banco
    .update(notifications)
    .set({ readAt: agora })
    .where(and(eq(notifications.workspaceId, sessao.workspaceId), eq(notifications.audience, publico), isNull(notifications.readAt)));
}

// ---- Interesse que virou realidade ----

export interface InteresseParaCasar {
  atividade: string;
  regiao: string;
  orcamentoCents: number;
  pessoas: number;
  data: string;
  periodo: string;
}
export interface ExperienciaParaCasar {
  atividade: string;
  regiao: string;
  precoCents: number;
  livres: number;
  inicio: Date;
}

export const periodoDoInicio = (inicio: Date) => JANELAS.find((j) => j.inicio === horaLocal(inicio))?.periodo ?? null;

const diasEntre = (a: string, b: string) => Math.abs(Math.round((inicioDoHorario(a, "12:00").getTime() - inicioDoHorario(b, "12:00").getTime()) / 86_400_000));

// Só casa quando atividade, região, orçamento, vagas e período batem e a data é próxima do que foi pedido
// (até 7 dias de diferença ou o mesmo dia da semana). Nunca promete o que não cumpre.
export function interesseAtendido(i: InteresseParaCasar, e: ExperienciaParaCasar, agora: Date): boolean {
  const data = dataLocal(e.inicio);
  const proximo = diasEntre(i.data, data) <= 7 || diaDaSemana(i.data) === diaDaSemana(data);
  return (
    e.inicio > agora &&
    i.data >= dataLocal(agora) &&
    experienciaCompativel(i, { atividade: e.atividade, regiao: e.regiao, precoCents: e.precoCents, livres: e.livres, data }) &&
    periodoDoInicio(e.inicio) === i.periodo &&
    proximo
  );
}

export async function notificarInteressesAtendidos(banco: Banco, sessao: Sessao, experienciaId: string, agora: Date): Promise<number> {
  const [e] = await banco
    .select({ x: experiences, bairro: restaurants.neighborhood, restaurante: restaurants.name })
    .from(experiences)
    .innerJoin(restaurants, eq(restaurants.id, experiences.restaurantId))
    .where(and(eq(experiences.id, experienciaId), eq(experiences.workspaceId, sessao.workspaceId)));
  if (!e || e.x.status === "cancelled") return 0;
  const meus = await banco
    .select()
    .from(interests)
    .where(and(eq(interests.workspaceId, sessao.workspaceId), eq(interests.consumerId, sessao.consumerId)));
  const alvo: ExperienciaParaCasar = {
    atividade: e.x.activity,
    regiao: e.bairro,
    precoCents: e.x.priceCents,
    livres: e.x.capacity - e.x.baseParticipants - e.x.bookedSeats,
    inicio: e.x.startsAt,
  };
  // Um aviso por experiência: vários interesses parecidos do mesmo consumidor não geram avisos repetidos.
  let criadas = 0;
  for (const i of meus) {
    const casa = interesseAtendido(
      { atividade: i.activity, regiao: i.region, orcamentoCents: i.budgetCents, pessoas: i.people, data: i.desiredDate, periodo: i.period },
      alvo,
      agora,
    );
    if (!casa) continue;
    const ok = await criarNotificacao(banco, sessao, {
      publico: "consumidor",
      tipo: "interesse_atendido",
      chave: `experiencia:${experienciaId}`,
      titulo: "Seu interesse virou realidade!",
      texto: `${e.x.title} está disponível em ${e.bairro}, dentro do orçamento que você informou: ${diaDaData(dataLocal(e.x.startsAt))}, com ${alvo.livres} ${alvo.livres === 1 ? "vaga livre" : "vagas livres"}.`,
      link: `/comer-fora/experiencias/${experienciaId}`,
      dados: { interesseId: i.id, experienciaId },
      agora,
    });
    if (ok) criadas += 1;
    break;
  }
  return criadas;
}

