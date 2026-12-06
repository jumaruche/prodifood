// Reserva inteligente: pedido antecipado, pagamento e transporte simulados, atraso, cozinha e avaliação.
// Tudo é validado e calculado no servidor; o cliente só envia escolhas.
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { menuItems, orderItems, reservations, restaurants, restaurantSlots, visitPlans } from "@/db/schema";
import type { Sessao } from "./sessoes";
import { ATRASOS, estimarTransporte, type Pagamento, type PratoPedido, type Transporte } from "./visita";

export type Executor = Pick<Banco, "select" | "insert" | "update">;
export type Plano = typeof visitPlans.$inferSelect;
export type ItemDoPedido = typeof orderItems.$inferSelect;

export interface VisitaPedida {
  pratos: PratoPedido[];
  pagamento: Pagamento;
  transporte: Transporte;
}

export type ErroDeVisita = "dados_invalidos" | "prato_indisponivel" | "cozinha_lotada";

export class FalhaDeVisita extends Error {
  constructor(readonly erro: ErroDeVisita) {
    super(erro);
  }
}

const ATIVAS = ["pending", "confirmed", "completed"] as const;

// Pratos já pedidos para a mesma faixa horária, sem contar reservas canceladas.
export async function pratosNaFaixa(executor: Pick<Banco, "select">, slotId: string, exceto?: string) {
  const [linha] = await executor
    .select({ total: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int` })
    .from(orderItems)
    .innerJoin(reservations, eq(reservations.id, orderItems.reservationId))
    .where(
      and(
        eq(reservations.slotId, slotId),
        inArray(reservations.status, [...ATIVAS]),
        exceto ? sql`${reservations.id} <> ${exceto}` : undefined,
      ),
    );
  return linha?.total ?? 0;
}

// Chamada dentro da transação da reserva, depois de a vaga da mesa já estar bloqueada: pedidos
// concorrentes para a mesma faixa são serializados pela linha do horário. Falhas desfazem tudo.
export async function registrarVisita(
  tx: Executor,
  contexto: {
    sessao: Sessao;
    reservaId: string;
    slotId: string;
    restaurante: { id: string; slug: string; kitchenLimit: number };
  },
  visita: VisitaPedida,
): Promise<void> {
  const { sessao, reservaId, slotId, restaurante } = contexto;
  if (visita.pagamento === "antecipado" && visita.pratos.length === 0) throw new FalhaDeVisita("dados_invalidos");

  let itens: (typeof orderItems.$inferInsert)[] = [];
  if (visita.pratos.length > 0) {
    const cardapio = await tx
      .select()
      .from(menuItems)
      .where(
        and(
          eq(menuItems.restaurantId, restaurante.id),
          inArray(
            menuItems.id,
            visita.pratos.map((p) => p.prato),
          ),
        ),
      );
    const porId = new Map(cardapio.map((p) => [p.id, p]));
    for (const pedido of visita.pratos) {
      const prato = porId.get(pedido.prato);
      if (!prato) throw new FalhaDeVisita("dados_invalidos");
      if (!prato.available) throw new FalhaDeVisita("prato_indisponivel");
    }
    itens = visita.pratos.map((pedido) => {
      const prato = porId.get(pedido.prato)!;
      return {
        workspaceId: sessao.workspaceId,
        reservationId: reservaId,
        menuItemId: prato.id,
        name: prato.name,
        quantity: pedido.quantidade,
        priceCents: prato.priceCents,
        prepMinutes: prato.prepMinutes,
      };
    });
    const novos = itens.reduce((soma, i) => soma + i.quantity, 0);
    if ((await pratosNaFaixa(tx, slotId, reservaId)) + novos > restaurante.kitchenLimit)
      throw new FalhaDeVisita("cozinha_lotada");
  }

  const agendado = visita.transporte !== "proprio";
  const estimativa = agendado ? estimarTransporte(restaurante.slug, visita.transporte as "uberx" | "comfort") : null;
  await tx.insert(visitPlans).values({
    workspaceId: sessao.workspaceId,
    reservationId: reservaId,
    paymentState: visita.pagamento === "antecipado" ? "paid" : "on_site",
    transportMode: agendado ? "scheduled" : "own",
    transportCategory: agendado ? visita.transporte : null,
    transportMinutes: estimativa?.minutos ?? 0,
    transportCostCents: estimativa?.custoCents ?? 0,
  });
  if (itens.length > 0) await tx.insert(orderItems).values(itens);
}

export async function carregarVisita(banco: Pick<Banco, "select">, sessao: Sessao, reservaId: string) {
  const [plano] = await banco
    .select()
    .from(visitPlans)
    .where(and(eq(visitPlans.workspaceId, sessao.workspaceId), eq(visitPlans.reservationId, reservaId)));
  if (!plano) return null;
  const itens = await banco
    .select()
    .from(orderItems)
    .where(and(eq(orderItems.workspaceId, sessao.workspaceId), eq(orderItems.reservationId, reservaId)))
    .orderBy(asc(orderItems.name));
  return { plano, itens };
}

// Reserva ativa, ainda não concluída, da sessão; usada como condição das mudanças de estado.
const reservaAtiva = sql`exists (select 1 from ${reservations} where ${reservations.id} = ${visitPlans.reservationId} and ${reservations.status} = 'confirmed')`;

const daSessao = (sessao: Sessao, id: string) =>
  and(eq(visitPlans.workspaceId, sessao.workspaceId), eq(visitPlans.reservationId, id), reservaAtiva);

export type Resultado = "ok" | "nao_permitido";

// Atraso informado pelo consumidor: antes do início só desloca o início sugerido; depois, gera alerta.
export async function informarAtraso(banco: Banco, sessao: Sessao, id: string, atraso: number): Promise<Resultado> {
  if (!(ATRASOS as readonly number[]).includes(atraso)) return "nao_permitido";
  const atualizado = await banco
    .update(visitPlans)
    .set({
      delayMinutes: atraso,
      // O alerta vale enquanto houver atraso informado depois do início do preparo.
      delayAfterStart: atraso === 0 ? false : sql`(${visitPlans.prepState} <> 'waiting' or ${visitPlans.delayAfterStart})`,
    })
    .where(and(daSessao(sessao, id), sql`${visitPlans.arrivedAt} is null`))
    .returning({ id: visitPlans.id });
  return atualizado.length > 0 ? "ok" : "nao_permitido";
}

type Passo = { de: Plano["prepState"]; para: Plano["prepState"]; marca: "prepStartedAt" | "readyAt" | "deliveredAt" };
const PASSOS = {
  iniciar: { de: "waiting", para: "preparing", marca: "prepStartedAt" },
  pronto: { de: "preparing", para: "ready", marca: "readyAt" },
  entregue: { de: "ready", para: "delivered", marca: "deliveredAt" },
} as const satisfies Record<string, Passo>;
export type PassoDaCozinha = keyof typeof PASSOS;

// Planejamento vigente na confirmação: horário reservado + atraso atual − maior preparo, calculado no banco no mesmo
// comando que muda o estado. Assim, um atraso concorrente nunca fica entre a leitura e a gravação.
const inicioVigenteAgora = sql`(select ${restaurantSlots.startsAt} from ${reservations} inner join ${restaurantSlots} on ${restaurantSlots.id} = ${reservations.slotId} where ${reservations.id} = ${visitPlans.reservationId}) + (${visitPlans.delayMinutes} - (select max(${orderItems.prepMinutes}) from ${orderItems} where ${orderItems.reservationId} = ${visitPlans.reservationId})) * interval '1 minute'`;

// O preparo só começa com a confirmação do restaurante, e cada passo vale uma única vez.
export async function avancarCozinha(
  banco: Banco,
  sessao: Sessao,
  id: string,
  passo: PassoDaCozinha,
  agora: Date,
): Promise<Resultado> {
  const { de, para, marca } = PASSOS[passo];
  const momento =
    marca === "prepStartedAt"
      ? { prepStartedAt: agora, prepPlannedStartAt: inicioVigenteAgora }
      : marca === "readyAt"
        ? { readyAt: agora }
        : { deliveredAt: agora };
  const atualizado = await banco
    .update(visitPlans)
    .set({ prepState: para, ...momento })
    .where(
      and(
        daSessao(sessao, id),
        eq(visitPlans.prepState, de),
        sql`exists (select 1 from ${orderItems} where ${orderItems.reservationId} = ${visitPlans.reservationId})`,
      ),
    )
    .returning({ id: visitPlans.id });
  return atualizado.length > 0 ? "ok" : "nao_permitido";
}

export async function registrarChegada(banco: Banco, sessao: Sessao, id: string, agora: Date): Promise<Resultado> {
  const atualizado = await banco
    .update(visitPlans)
    .set({ arrivedAt: agora })
    .where(and(daSessao(sessao, id), sql`${visitPlans.arrivedAt} is null`))
    .returning({ id: visitPlans.id });
  return atualizado.length > 0 ? "ok" : "nao_permitido";
}

// Simulado: pode ocorrer antes do horário reservado. Com pedido antecipado, exige a refeição entregue.
export async function concluirVisita(banco: Banco, sessao: Sessao, id: string, agora: Date): Promise<Resultado> {
  return banco.transaction(async (tx) => {
    const atualizado = await tx
      .update(visitPlans)
      .set({ completedAt: agora })
      .where(
        and(
          daSessao(sessao, id),
          sql`${visitPlans.arrivedAt} is not null`,
          sql`${visitPlans.completedAt} is null`,
          sql`(${visitPlans.prepState} = 'delivered' or not exists (select 1 from ${orderItems} where ${orderItems.reservationId} = ${visitPlans.reservationId}))`,
        ),
      )
      .returning({ id: visitPlans.id });
    if (atualizado.length === 0) return "nao_permitido";
    await tx
      .update(reservations)
      .set({ status: "completed" })
      .where(and(eq(reservations.id, id), eq(reservations.workspaceId, sessao.workspaceId)));
    return "ok";
  });
}

export async function avaliarVisita(banco: Banco, sessao: Sessao, id: string, nota: number): Promise<Resultado> {
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) return "nao_permitido";
  const atualizado = await banco
    .update(visitPlans)
    .set({ rating: nota })
    .where(
      and(
        eq(visitPlans.workspaceId, sessao.workspaceId),
        eq(visitPlans.reservationId, id),
        sql`${visitPlans.completedAt} is not null`,
        sql`${visitPlans.rating} is null`,
      ),
    )
    .returning({ id: visitPlans.id });
  return atualizado.length > 0 ? "ok" : "nao_permitido";
}

// Cancelamento antes do preparo estorna; depois dele, o restaurante decide. Chamado na transação do cancelamento.
export async function ajustarVisitaNoCancelamento(tx: Pick<Banco, "update">, sessao: Sessao, id: string) {
  await tx
    .update(visitPlans)
    .set({
      prepState: "cancelled",
      paymentState: sql`(case when ${visitPlans.paymentState} = 'paid' then (case when ${visitPlans.prepState} = 'waiting' then 'refunded' else 'refund_review' end) else ${visitPlans.paymentState}::text end)::payment_state`,
    })
    .where(and(eq(visitPlans.workspaceId, sessao.workspaceId), eq(visitPlans.reservationId, id)));
}

export async function resolverEstorno(
  banco: Banco,
  sessao: Sessao,
  id: string,
  decisao: "aprovar" | "recusar",
): Promise<Resultado> {
  const atualizado = await banco
    .update(visitPlans)
    .set({ paymentState: decisao === "aprovar" ? "refunded" : "refund_denied" })
    .where(
      and(
        eq(visitPlans.workspaceId, sessao.workspaceId),
        eq(visitPlans.reservationId, id),
        eq(visitPlans.paymentState, "refund_review"),
      ),
    )
    .returning({ id: visitPlans.id });
  return atualizado.length > 0 ? "ok" : "nao_permitido";
}

// Visitas de um restaurante na sessão, com itens e carga da cozinha na faixa horária.
export async function listarVisitasDaCasa(banco: Banco, sessao: Sessao, slug: string) {
  const linhas = await banco
    .select({
      id: reservations.id,
      status: reservations.status,
      pessoas: reservations.partySize,
      slotId: reservations.slotId,
      inicio: restaurantSlots.startsAt,
      limite: restaurants.kitchenLimit,
      plano: visitPlans,
    })
    .from(visitPlans)
    .innerJoin(reservations, eq(reservations.id, visitPlans.reservationId))
    .innerJoin(restaurantSlots, eq(restaurantSlots.id, reservations.slotId))
    .innerJoin(restaurants, eq(restaurants.id, restaurantSlots.restaurantId))
    .where(and(eq(visitPlans.workspaceId, sessao.workspaceId), eq(restaurants.slug, slug)))
    .orderBy(asc(restaurantSlots.startsAt));
  if (linhas.length === 0) return [];
  const itens = await banco
    .select()
    .from(orderItems)
    .where(
      inArray(
        orderItems.reservationId,
        linhas.map((l) => l.id),
      ),
    );
  const cargas = new Map<string, number>();
  for (const slotId of new Set(linhas.map((l) => l.slotId))) cargas.set(slotId, await pratosNaFaixa(banco, slotId));
  return linhas.map((l) => ({
    ...l,
    itens: itens.filter((i) => i.reservationId === l.id),
    pratosNaFaixa: cargas.get(l.slotId) ?? 0,
  }));
}
