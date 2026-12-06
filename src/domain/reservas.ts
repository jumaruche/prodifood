import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { reservations, restaurants, restaurantSlots } from "@/db/schema";
import { sincronizar } from "./capacidade";
import { HORAS, inicioDoHorario, janelaDeDatas, MAX_PESSOAS, ocupacaoBase } from "./horarios";
import type { Sessao } from "./sessoes";
import { ajustarVisitaNoCancelamento, type ErroDeVisita, FalhaDeVisita, registrarVisita, type VisitaPedida } from "./visitas";

export interface PedidoDeReserva {
  restaurante: string;
  data: string;
  hora: string;
  pessoas: number;
  chave: string;
  // Reserva inteligente: pratos, pagamento e transporte simulados. Sem isto, a reserva é só de mesa.
  visita?: VisitaPedida;
}

export type ErroDeReserva = "dados_invalidos" | "horario_passado" | "sem_vagas" | ErroDeVisita;
export type ResultadoDeReserva = { ok: true; id: string } | { ok: false; erro: ErroDeReserva };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ehUuid = (valor: string) => UUID.test(valor);

export function validarPedido(pedido: PedidoDeReserva, agora: Date): ErroDeReserva | null {
  if (
    !Number.isInteger(pedido.pessoas) ||
    pedido.pessoas < 1 ||
    pedido.pessoas > MAX_PESSOAS ||
    !HORAS.includes(pedido.hora) ||
    !ehUuid(pedido.chave) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(pedido.data)
  )
    return "dados_invalidos";
  const inicio = inicioDoHorario(pedido.data, pedido.hora);
  if (Number.isNaN(inicio.getTime())) return "dados_invalidos";
  if (inicio <= agora) return "horario_passado";
  return janelaDeDatas(agora).includes(pedido.data) ? null : "dados_invalidos";
}

class ChaveRepetida extends Error {}

// Capacidade protegida por atualização condicional e inserção na mesma transação.
export async function criarReserva(
  banco: Banco,
  sessao: Sessao,
  pedido: PedidoDeReserva,
  agora: Date,
): Promise<ResultadoDeReserva> {
  const invalido = validarPedido(pedido, agora);
  if (invalido) return { ok: false, erro: invalido };

  const buscarPorChave = async (executor: Pick<Banco, "select">) => {
    const [r] = await executor
      .select({ id: reservations.id })
      .from(reservations)
      .where(
        and(
          eq(reservations.workspaceId, sessao.workspaceId),
          eq(reservations.idempotencyKey, pedido.chave),
        ),
      );
    return r;
  };

  // Experiências iniciais e prazos vencidos entram na conta antes de ocupar a mesa.
  await sincronizar(banco, sessao, agora);

  try {
    return await banco.transaction(async (tx): Promise<ResultadoDeReserva> => {
      const existente = await buscarPorChave(tx);
      if (existente) return { ok: true, id: existente.id };

      const [restaurante] = await tx
        .select()
        .from(restaurants)
        .where(eq(restaurants.slug, pedido.restaurante));
      if (!restaurante) return { ok: false, erro: "dados_invalidos" };

      const inicio = inicioDoHorario(pedido.data, pedido.hora);
      const s = restaurantSlots;
      await tx
        .insert(s)
        .values({
          workspaceId: sessao.workspaceId,
          restaurantId: restaurante.id,
          startsAt: inicio,
          capacity: restaurante.slotCapacity,
          baseBooked: ocupacaoBase(restaurante.slug, pedido.data, pedido.hora, restaurante.slotCapacity),
        })
        .onConflictDoNothing();

      const [vaga] = await tx
        .update(s)
        .set({ reservedSeats: sql`${s.reservedSeats} + ${pedido.pessoas}` })
        .where(
          and(
            eq(s.workspaceId, sessao.workspaceId),
            eq(s.restaurantId, restaurante.id),
            eq(s.startsAt, inicio),
            sql`${s.capacity} - ${s.baseBooked} - ${s.reservedSeats} - ${s.allocatedSeats} >= ${pedido.pessoas}`,
          ),
        )
        .returning({ id: s.id });
      if (!vaga) {
        // Um envio repetido pode ter concluído enquanto esperávamos o bloqueio da linha.
        const repetida = await buscarPorChave(tx);
        return repetida ? { ok: true, id: repetida.id } : { ok: false, erro: "sem_vagas" };
      }

      const [nova] = await tx
        .insert(reservations)
        .values({
          workspaceId: sessao.workspaceId,
          consumerId: sessao.consumerId,
          slotId: vaga.id,
          partySize: pedido.pessoas,
          status: "confirmed",
          priceSnapshotCents: restaurante.pricePerPersonCents,
          idempotencyKey: pedido.chave,
        })
        .onConflictDoNothing()
        .returning({ id: reservations.id });
      if (!nova) throw new ChaveRepetida(); // desfaz a ocupação desta tentativa
      if (pedido.visita)
        await registrarVisita(
          tx,
          {
            sessao,
            reservaId: nova.id,
            slotId: vaga.id,
            restaurante: { id: restaurante.id, slug: restaurante.slug, kitchenLimit: restaurante.kitchenLimit },
          },
          pedido.visita,
        );
      return { ok: true, id: nova.id };
    });
  } catch (erro) {
    // A falha da visita desfaz a reserva e a ocupação da mesa na mesma transação.
    if (erro instanceof FalhaDeVisita) return { ok: false, erro: erro.erro };
    if (!(erro instanceof ChaveRepetida)) throw erro;
    const existente = await buscarPorChave(banco);
    if (!existente) throw erro;
    return { ok: true, id: existente.id };
  }
}

export type ResultadoDeCancelamento = "cancelada" | "ja_cancelada" | "nao_permitido" | "nao_encontrada";

// Idempotente: a vaga é devolvida somente por quem efetivamente muda o estado.
export async function cancelarReserva(
  banco: Banco,
  sessao: Sessao,
  id: string,
  agora: Date,
): Promise<ResultadoDeCancelamento> {
  if (!ehUuid(id)) return "nao_encontrada";
  return banco.transaction(async (tx): Promise<ResultadoDeCancelamento> => {
    const daSessao = and(eq(reservations.id, id), eq(reservations.workspaceId, sessao.workspaceId));
    const [atual] = await tx
      .select({ status: reservations.status, inicio: restaurantSlots.startsAt })
      .from(reservations)
      .innerJoin(restaurantSlots, eq(restaurantSlots.id, reservations.slotId))
      .where(daSessao);
    if (!atual) return "nao_encontrada";
    if (atual.status === "cancelled") return "ja_cancelada";
    if (atual.status === "completed" || atual.inicio <= agora) return "nao_permitido";

    const [mudou] = await tx
      .update(reservations)
      .set({ status: "cancelled", cancelledAt: agora })
      .where(and(daSessao, inArray(reservations.status, ["pending", "confirmed"])))
      .returning({ slotId: reservations.slotId, pessoas: reservations.partySize });
    if (!mudou) return "ja_cancelada";
    await tx
      .update(restaurantSlots)
      .set({ reservedSeats: sql`${restaurantSlots.reservedSeats} - ${mudou.pessoas}` })
      .where(eq(restaurantSlots.id, mudou.slotId));
    await ajustarVisitaNoCancelamento(tx, sessao, id);
    return "cancelada";
  });
}

export function listarReservas(banco: Banco, sessao: Sessao, id?: string) {
  return banco
    .select({
      id: reservations.id,
      status: reservations.status,
      pessoas: reservations.partySize,
      precoCents: reservations.priceSnapshotCents,
      inicio: restaurantSlots.startsAt,
      restaurante: restaurants.name,
      slug: restaurants.slug,
      bairro: restaurants.neighborhood,
      foto: restaurants.photo,
    })
    .from(reservations)
    .innerJoin(restaurantSlots, eq(restaurantSlots.id, reservations.slotId))
    .innerJoin(restaurants, eq(restaurants.id, restaurantSlots.restaurantId))
    .where(
      and(eq(reservations.workspaceId, sessao.workspaceId), id ? eq(reservations.id, id) : undefined),
    )
    .orderBy(desc(reservations.createdAt));
}

export function horariosDoDia(banco: Pick<Banco, "select">, sessao: Sessao, data: string) {
  const inicio = inicioDoHorario(data, "00:00");
  return banco
    .select()
    .from(restaurantSlots)
    .where(
      and(
        eq(restaurantSlots.workspaceId, sessao.workspaceId),
        gte(restaurantSlots.startsAt, inicio),
        lt(restaurantSlots.startsAt, new Date(inicio.getTime() + 86_400_000)),
      ),
    );
}
