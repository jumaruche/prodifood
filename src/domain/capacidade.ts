// Capacidade compartilhada entre mesas e experiências de uma sessão: alocação nos horários de mesa,
// registro das experiências iniciais e estados que devolvem vagas.
import { and, eq, isNotNull, isNull, lte, ne, or, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import {
  experienceAllocations,
  experienceBookings,
  experiences,
  producers,
  restaurants,
  restaurantSlots,
  workspaces,
} from "@/db/schema";
import { MODELOS, planejarCatalogo, temOcorrencia } from "./catalogoExperiencias";
import { avaliarEvento, type Evento } from "./eventos";
import { inicioDoHorario, ocupacaoBase } from "./horarios";
import { horariosDeMesaNaJanela, type Janela } from "./janelas";
import type { Sessao } from "./sessoes";

export type Transacao = Parameters<Parameters<Banco["transaction"]>[0]>[0];
export type Registro = typeof experiences.$inferSelect;

// Uma operação de capacidade por vez em cada sessão. "no key update" não bloqueia as chaves
// estrangeiras conferidas por reservas simultâneas.
export const bloquearSessao = (tx: Transacao, sessao: Sessao) =>
  tx.select({ id: workspaces.id }).from(workspaces).where(eq(workspaces.id, sessao.workspaceId)).for("no key update");

// --- Alocação nos horários de mesa ---

export class SemEspaco extends Error {}

export interface PedidoDeAlocacao {
  experienciaId: string;
  restaurante: { id: string; slug: string; slotCapacity: number };
  data: string;
  janela: Pick<Janela, "inicio" | "fim">;
  vagas: number;
  // Limite da ocupação sintética de um horário ainda sem registro.
  baseMaxima?: number;
}

// Retira as vagas de cada horário de mesa coberto. Chamar dentro de uma transação: a falta de
// vagas em um único horário desfaz tudo.
export async function alocarNasMesas(tx: Transacao, sessao: Sessao, p: PedidoDeAlocacao) {
  const s = restaurantSlots;
  const r = p.restaurante;
  for (const hora of horariosDeMesaNaJanela(p.janela)) {
    const comeco = inicioDoHorario(p.data, hora);
    await tx
      .insert(s)
      .values({
        workspaceId: sessao.workspaceId,
        restaurantId: r.id,
        startsAt: comeco,
        capacity: r.slotCapacity,
        baseBooked: Math.min(ocupacaoBase(r.slug, p.data, hora, r.slotCapacity), p.baseMaxima ?? r.slotCapacity),
      })
      .onConflictDoNothing();
    const [vaga] = await tx
      .update(s)
      .set({ allocatedSeats: sql`${s.allocatedSeats} + ${p.vagas}` })
      .where(
        and(
          eq(s.workspaceId, sessao.workspaceId),
          eq(s.restaurantId, r.id),
          eq(s.startsAt, comeco),
          sql`${s.capacity} - ${s.baseBooked} - ${s.reservedSeats} - ${s.allocatedSeats} >= ${p.vagas}`,
        ),
      )
      .returning({ id: s.id });
    if (!vaga) throw new SemEspaco();
    await tx
      .insert(experienceAllocations)
      .values({ workspaceId: sessao.workspaceId, experienceId: p.experienciaId, slotId: vaga.id, seats: p.vagas });
  }
}

// --- Experiências iniciais ---

const gravadasDa = (leitor: Pick<Banco, "select">, sessao: Sessao) =>
  leitor.select().from(experiences).where(eq(experiences.workspaceId, sessao.workspaceId));

// Registra as ocorrências iniciais que faltam, já com as vagas retiradas das mesas. É repetível:
// ocorrência gravada nunca é recriada nem muda de data.
export async function garantirCatalogo(banco: Banco, sessao: Sessao, agora: Date) {
  const antes = await gravadasDa(banco, sessao);
  if (MODELOS.every((m) => temOcorrencia(m, antes, agora))) return;
  await banco.transaction(async (tx) => {
    await bloquearSessao(tx, sessao);
    const gravadas = await gravadasDa(tx, sessao);
    const registros = await tx
      .select()
      .from(restaurantSlots)
      .where(eq(restaurantSlots.workspaceId, sessao.workspaceId))
      .for("update");
    const planos = planejarCatalogo(
      gravadas,
      registros,
      await tx.select().from(restaurants),
      await tx.select().from(producers).where(isNull(producers.workspaceId)),
      agora,
    );
    for (const { modelo: m, ...p } of planos) {
      try {
        // Ponto de retorno próprio: uma ocorrência sem espaço não impede as demais.
        await tx.transaction(async (ponto) => {
          const [nova] = await ponto
            .insert(experiences)
            .values({
              workspaceId: sessao.workspaceId,
              restaurantId: p.restaurante.id,
              producerId: p.produtorId,
              origin: "catalog",
              catalogSlug: m.slug,
              title: m.titulo,
              description: m.descricao,
              included: m.incluso,
              activity: m.atividade,
              startsAt: p.inicio,
              endsAt: p.fim,
              priceCents: m.precoCents,
              capacity: p.vagas,
              minParticipants: m.minimo,
              baseParticipants: m.participantesBase,
              deadlineAt: p.prazo,
              status: p.situacao,
              photo: m.imagem,
            })
            .onConflictDoNothing()
            .returning({ id: experiences.id });
          if (!nova) return;
          await alocarNasMesas(ponto, sessao, {
            experienciaId: nova.id,
            restaurante: p.restaurante,
            data: p.data,
            janela: m,
            vagas: p.vagas,
            // A base sintética do horário é gerada já contando com a experiência.
            baseMaxima: p.restaurante.slotCapacity - p.vagas,
          });
        });
      } catch (erro) {
        if (!(erro instanceof SemEspaco)) throw erro;
      }
    }
  });
}

// --- Estados ---

export const comoEvento = (e: Registro): Evento => ({
  situacao: e.status,
  inicio: e.startsAt,
  prazo: e.deadlineAt,
  prazoSimulado: e.deadlineSimulatedAt !== null,
  minimo: e.minParticipants,
  participantes: e.baseParticipants + e.bookedSeats,
});

export async function bloquear(tx: Transacao, sessao: Sessao, id: string) {
  const [e] = await tx
    .select()
    .from(experiences)
    .where(and(eq(experiences.workspaceId, sessao.workspaceId), eq(experiences.id, id)))
    .for("update");
  return e;
}

// Cancela uma única vez: só quem muda o estado devolve as vagas e cancela as reservas.
export async function encerrar(tx: Transacao, e: Registro, motivo: "prazo" | "restaurante", agora: Date) {
  const [mudou] = await tx
    .update(experiences)
    .set({ status: "cancelled", cancelledAt: agora, cancelReason: motivo, bookedSeats: 0 })
    .where(and(eq(experiences.id, e.id), ne(experiences.status, "cancelled")))
    .returning({ id: experiences.id });
  if (!mudou) return false;
  await tx
    .update(experienceBookings)
    .set({ status: "cancelled", cancelledAt: agora, cancelReason: "evento" })
    .where(and(eq(experienceBookings.experienceId, e.id), eq(experienceBookings.status, "active")));
  const liberadas = await tx
    .update(experienceAllocations)
    .set({ releasedAt: agora })
    .where(and(eq(experienceAllocations.experienceId, e.id), isNull(experienceAllocations.releasedAt)))
    .returning({ slotId: experienceAllocations.slotId, vagas: experienceAllocations.seats });
  for (const a of liberadas)
    await tx
      .update(restaurantSlots)
      .set({ allocatedSeats: sql`${restaurantSlots.allocatedSeats} - ${a.vagas}` })
      .where(eq(restaurantSlots.id, a.slotId));
  return true;
}

export async function reavaliar(tx: Transacao, sessao: Sessao, id: string, agora: Date) {
  const e = (await bloquear(tx, sessao, id))!;
  const { situacao } = avaliarEvento(comoEvento(e), agora);
  if (situacao === e.status) return situacao;
  if (situacao === "cancelled") await encerrar(tx, e, "prazo", agora);
  else await tx.update(experiences).set({ status: situacao }).where(eq(experiences.id, e.id));
  return situacao;
}

// Sem processo de fundo: prazos vencidos são resolvidos quando a sessão consulta ou altera dados.
export async function processarPrazos(banco: Banco, sessao: Sessao, agora: Date) {
  const vencidas = await banco
    .select({ id: experiences.id })
    .from(experiences)
    .where(
      and(
        eq(experiences.workspaceId, sessao.workspaceId),
        eq(experiences.status, "pending"),
        or(lte(experiences.deadlineAt, agora), isNotNull(experiences.deadlineSimulatedAt)),
      ),
    );
  for (const { id } of vencidas) await banco.transaction((tx) => reavaliar(tx, sessao, id, agora));
}

// Antes de ler ou ocupar capacidade: devolve as vagas vencidas e registra as iniciais que faltam.
export async function sincronizar(banco: Banco, sessao: Sessao, agora: Date) {
  await processarPrazos(banco, sessao, agora);
  await garantirCatalogo(banco, sessao, agora);
}
