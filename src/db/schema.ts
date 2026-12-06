import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const instante = (nome: string) => timestamp(nome, { withTimezone: true });

// Sessão demonstrativa isolada. Guarda apenas o hash do token opaco do cookie.
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: instante("created_at").notNull().defaultNow(),
  expiresAt: instante("expires_at").notNull(),
});

export const consumers = pgTable(
  "consumers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
  },
  (t) => [unique("consumers_workspace_id").on(t.workspaceId, t.id)],
);

// Catálogo sintético, somente leitura e compartilhado entre sessões.
export const restaurants = pgTable("restaurants", {
  id: uuid("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  neighborhood: text("neighborhood").notNull(),
  city: text("city").notNull(),
  cuisine: text("cuisine").notNull(),
  description: text("description").notNull(),
  tags: text("tags").array().notNull(),
  amenities: text("amenities").array().notNull(),
  pricePerPersonCents: integer("price_per_person_cents").notNull(),
  slotCapacity: integer("slot_capacity").notNull(),
  kitchenLimit: integer("kitchen_limit").notNull(),
  photo: text("photo").notNull(),
  synthetic: boolean("synthetic").notNull().default(true),
});

export const menuItems = pgTable(
  "menu_items",
  {
    id: uuid("id").primaryKey(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    priceCents: integer("price_cents").notNull(),
    prepMinutes: integer("prep_minutes").notNull(),
    available: boolean("available").notNull(),
    photo: text("photo"),
  },
  (t) => [index("menu_items_restaurant").on(t.restaurantId)],
);

// Capacidade mutável por sessão. A linha nasce na primeira reserva do horário.
export const restaurantSlots = pgTable(
  "restaurant_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    startsAt: instante("starts_at").notNull(),
    capacity: integer("capacity").notNull(),
    baseBooked: integer("base_booked").notNull(),
    reservedSeats: integer("reserved_seats").notNull().default(0),
    allocatedSeats: integer("allocated_seats").notNull().default(0),
  },
  (t) => [
    unique("slots_horario_unico").on(t.workspaceId, t.restaurantId, t.startsAt),
    unique("slots_workspace_id").on(t.workspaceId, t.id),
    check(
      "slots_capacidade",
      sql`${t.baseBooked} >= 0 and ${t.reservedSeats} >= 0 and ${t.allocatedSeats} >= 0 and ${t.baseBooked} + ${t.reservedSeats} + ${t.allocatedSeats} <= ${t.capacity}`,
    ),
  ],
);

export const reservationStatus = pgEnum("reservation_status", [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
]);

export const reservations = pgTable(
  "reservations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    consumerId: uuid("consumer_id").notNull(),
    slotId: uuid("slot_id").notNull(),
    partySize: integer("party_size").notNull(),
    status: reservationStatus("status").notNull(),
    priceSnapshotCents: integer("price_snapshot_cents").notNull(),
    idempotencyKey: uuid("idempotency_key").notNull(),
    createdAt: instante("created_at").notNull().defaultNow(),
    cancelledAt: instante("cancelled_at"),
  },
  (t) => [
    unique("reservations_idempotencia").on(t.workspaceId, t.idempotencyKey),
    index("reservations_workspace").on(t.workspaceId, t.createdAt),
    check("reservations_pessoas", sql`${t.partySize} between 1 and 8`),
    // Chaves compostas impedem ligar uma reserva a dados de outra sessão.
    foreignKey({
      name: "reservations_slot_da_sessao",
      columns: [t.workspaceId, t.slotId],
      foreignColumns: [restaurantSlots.workspaceId, restaurantSlots.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "reservations_consumidor_da_sessao",
      columns: [t.workspaceId, t.consumerId],
      foreignColumns: [consumers.workspaceId, consumers.id],
    }).onDelete("cascade"),
  ],
);

// --- Incremento 2: Descobrir e Crescer. Somente tabelas novas; nada acima é alterado. ---

// Produtores e demanda de base: sintéticos, somente leitura e compartilhados entre sessões.
export const producers = pgTable(
  "producers",
  {
    id: uuid("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    activities: text("activities").array().notNull(),
    regions: text("regions").array().notNull(),
    weekdays: integer("weekdays").array().notNull(),
    periods: text("periods").array().notNull(),
    capacityMax: integer("capacity_max").notNull(),
    suppliesMaterials: boolean("supplies_materials").notNull(),
    materialCostCents: integer("material_cost_cents").notNull(),
    feeCents: integer("fee_cents").notNull(),
    photo: text("photo"),
    synthetic: boolean("synthetic").notNull().default(true),
    // Incremento 5: produtor cadastrado na sessão. Nulo = base sintética global, somente leitura.
    workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
    description: text("description"),
    capacityMin: integer("capacity_min"),
    durationMin: integer("duration_min"),
    infrastructure: text("infrastructure").array().notNull().default(sql`'{}'::text[]`),
    acceptsProposals: boolean("accepts_proposals").notNull().default(true),
    updatedAt: instante("updated_at"),
  },
  (t) => [uniqueIndex("producers_um_por_sessao").on(t.workspaceId).where(sql`${t.workspaceId} is not null`)],
);

// Interesses fictícios de outras pessoas. Não entram em consumers.
export const demandSignals = pgTable(
  "demand_signals",
  {
    id: uuid("id").primaryKey(),
    region: text("region").notNull(),
    activity: text("activity").notNull(),
    profileKey: text("profile_key").notNull(),
    people: integer("people").notNull(),
    budgetCents: integer("budget_cents").notNull(),
    weekday: integer("weekday").notNull(),
    period: text("period").notNull(),
    synthetic: boolean("synthetic").notNull().default(true),
  },
  (t) => [index("demand_signals_region").on(t.region)],
);

export const interests = pgTable(
  "interests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    consumerId: uuid("consumer_id").notNull(),
    activity: text("activity").notNull(),
    region: text("region").notNull(),
    budgetCents: integer("budget_cents").notNull(),
    desiredDate: date("desired_date", { mode: "string" }).notNull(),
    period: text("period").notNull(),
    people: integer("people").notNull(),
    createdAt: instante("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("interests_sem_duplicata").on(
      t.workspaceId,
      t.consumerId,
      t.activity,
      t.region,
      t.desiredDate,
      t.period,
      t.people,
      t.budgetCents,
    ),
    check("interests_pessoas", sql`${t.people} between 1 and 8`),
    foreignKey({
      name: "interests_consumidor_da_sessao",
      columns: [t.workspaceId, t.consumerId],
      foreignColumns: [consumers.workspaceId, consumers.id],
    }).onDelete("cascade"),
  ],
);

export const experienceStatus = pgEnum("experience_status", ["pending", "confirmed", "cancelled"]);
export const experienceOrigin = pgEnum("experience_origin", ["catalog", "partner"]);

// Experiências da sessão: publicadas pelo restaurante ou ocorrências do catálogo já utilizadas.
export const experiences = pgTable(
  "experiences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    producerId: uuid("producer_id")
      .notNull()
      .references(() => producers.id),
    origin: experienceOrigin("origin").notNull(),
    catalogSlug: text("catalog_slug"),
    title: text("title").notNull(),
    description: text("description").notNull(),
    included: text("included").notNull(),
    activity: text("activity").notNull(),
    startsAt: instante("starts_at").notNull(),
    endsAt: instante("ends_at").notNull(),
    priceCents: integer("price_cents").notNull(),
    capacity: integer("capacity").notNull(),
    minParticipants: integer("min_participants").notNull(),
    baseParticipants: integer("base_participants").notNull().default(0),
    bookedSeats: integer("booked_seats").notNull().default(0),
    deadlineAt: instante("deadline_at").notNull(),
    deadlineSimulatedAt: instante("deadline_simulated_at"),
    status: experienceStatus("status").notNull(),
    cancelledAt: instante("cancelled_at"),
    cancelReason: text("cancel_reason"),
    photo: text("photo"),
    // Premissas aprovadas no simulador, para conferência posterior.
    simulation: jsonb("simulation"),
    idempotencyKey: uuid("idempotency_key"),
    createdAt: instante("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("experiences_workspace_id").on(t.workspaceId, t.id),
    unique("experiences_ocorrencia").on(t.workspaceId, t.catalogSlug, t.startsAt),
    unique("experiences_idempotencia").on(t.workspaceId, t.idempotencyKey),
    check(
      "experiences_vagas",
      sql`${t.capacity} between 1 and 200 and ${t.baseParticipants} >= 0 and ${t.bookedSeats} >= 0 and ${t.baseParticipants} + ${t.bookedSeats} <= ${t.capacity}`,
    ),
    check("experiences_minimo", sql`${t.minParticipants} between 1 and ${t.capacity}`),
    check("experiences_periodo", sql`${t.endsAt} > ${t.startsAt} and ${t.priceCents} > 0`),
  ],
);

// Vagas retiradas dos horários de mesa cobertos pela experiência.
export const experienceAllocations = pgTable(
  "experience_allocations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    experienceId: uuid("experience_id").notNull(),
    slotId: uuid("slot_id").notNull(),
    seats: integer("seats").notNull(),
    releasedAt: instante("released_at"),
  },
  (t) => [
    unique("allocations_unica").on(t.experienceId, t.slotId),
    check("allocations_vagas", sql`${t.seats} > 0`),
    foreignKey({
      name: "allocations_experiencia_da_sessao",
      columns: [t.workspaceId, t.experienceId],
      foreignColumns: [experiences.workspaceId, experiences.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "allocations_slot_da_sessao",
      columns: [t.workspaceId, t.slotId],
      foreignColumns: [restaurantSlots.workspaceId, restaurantSlots.id],
    }).onDelete("cascade"),
  ],
);

export const bookingOrigin = pgEnum("booking_origin", ["consumer", "simulation"]);
export const bookingStatus = pgEnum("booking_status", ["active", "cancelled"]);

// Reservas de experiência ficam separadas das reservas de mesa: capacidade e cancelamento
// seguem regras próprias, e a versão publicada anterior não as enxerga.
export const experienceBookings = pgTable(
  "experience_bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    experienceId: uuid("experience_id").notNull(),
    // Nulo somente nas reservas simuladas pelo restaurante.
    consumerId: uuid("consumer_id"),
    origin: bookingOrigin("origin").notNull(),
    label: text("label").notNull(),
    partySize: integer("party_size").notNull(),
    status: bookingStatus("status").notNull().default("active"),
    priceSnapshotCents: integer("price_snapshot_cents").notNull(),
    idempotencyKey: uuid("idempotency_key").notNull(),
    createdAt: instante("created_at").notNull().defaultNow(),
    cancelledAt: instante("cancelled_at"),
    cancelReason: text("cancel_reason"),
  },
  (t) => [
    unique("bookings_idempotencia").on(t.workspaceId, t.idempotencyKey),
    index("bookings_experiencia").on(t.workspaceId, t.experienceId),
    check("bookings_pessoas", sql`${t.partySize} between 1 and 8`),
    check("bookings_origem", sql`(${t.origin} = 'consumer') = (${t.consumerId} is not null)`),
    foreignKey({
      name: "bookings_experiencia_da_sessao",
      columns: [t.workspaceId, t.experienceId],
      foreignColumns: [experiences.workspaceId, experiences.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "bookings_consumidor_da_sessao",
      columns: [t.workspaceId, t.consumerId],
      foreignColumns: [consumers.workspaceId, consumers.id],
    }).onDelete("cascade"),
  ],
);

// --- Incremento 3: IA. Somente tabelas novas; nada acima é alterado. ---

// Custo em nanodólares (1e-9 US$), inteiro, para não acumular erro de arredondamento.
// Uma única linha global: soma o custo real das chamadas concluídas e o pior caso das em andamento
// ou de consumo desconhecido. O teto é lido do ambiente, não gravado aqui.
export const aiBudget = pgTable(
  "ai_budget",
  {
    id: text("id").primaryKey(),
    committedNano: bigint("committed_nano", { mode: "number" }).notNull().default(0),
    updatedAt: instante("updated_at").notNull().defaultNow(),
  },
  (t) => [check("ai_budget_nao_negativo", sql`${t.committedNano} >= 0`)],
);

export const aiCallStatus = pgEnum("ai_call_status", ["reserved", "ok", "rejected", "failed", "unknown"]);

// Telemetria sem texto: nem o pedido do consumidor nem a resposta do modelo são gravados aqui.
// Sem chave estrangeira para a sessão: o histórico de gasto sobrevive à limpeza de sessões.
export const aiCalls = pgTable(
  "ai_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    task: text("task").notNull(),
    purpose: text("purpose").notNull().default("app"),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    status: aiCallStatus("status").notNull(),
    reason: text("reason"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    reservedNano: bigint("reserved_nano", { mode: "number" }).notNull(),
    actualNano: bigint("actual_nano", { mode: "number" }),
    latencyMs: integer("latency_ms"),
    createdAt: instante("created_at").notNull().defaultNow(),
    finishedAt: instante("finished_at"),
  },
  (t) => [index("ai_calls_dia").on(t.createdAt), index("ai_calls_sessao").on(t.workspaceId, t.task)],
);

// Propostas geradas por IA, guardadas para que recarregar a página nunca chame o modelo de novo.
// Contêm só dados derivados do sistema (nada digitado pelo consumidor).
export const aiProposals = pgTable(
  "ai_proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    output: jsonb("output").notNull(),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    createdAt: instante("created_at").notNull().defaultNow(),
  },
  (t) => [unique("ai_proposals_chave").on(t.workspaceId, t.key)],
);

// --- Incremento 4: reserva inteligente. Somente tabelas novas; nada acima é alterado. ---

export const paymentState = pgEnum("payment_state", ["on_site", "paid", "refunded", "refund_review", "refund_denied"]);
export const prepState = pgEnum("prep_state", ["waiting", "preparing", "ready", "delivered", "cancelled"]);
export const transportMode = pgEnum("transport_mode", ["own", "scheduled"]);

// Planejamento da visita ligado a uma reserva de mesa. Reservas só de mesa não têm linha aqui.
// Pagamento e transporte são simulados: guardam apenas estado e estimativas fictícias.
export const visitPlans = pgTable(
  "visit_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    reservationId: uuid("reservation_id")
      .notNull()
      .unique()
      .references(() => reservations.id, { onDelete: "cascade" }),
    paymentState: paymentState("payment_state").notNull(),
    transportMode: transportMode("transport_mode").notNull(),
    transportCategory: text("transport_category"),
    transportMinutes: integer("transport_minutes").notNull().default(0),
    transportCostCents: integer("transport_cost_cents").notNull().default(0),
    // O horário reservado é a chegada prevista; o atraso só a desloca, sem apagar o original.
    delayMinutes: integer("delay_minutes").notNull().default(0),
    delayAfterStart: boolean("delay_after_start").notNull().default(false),
    prepState: prepState("prep_state").notNull().default("waiting"),
    // Registro efetivo da ação do restaurante (relógio real do clique).
    prepStartedAt: instante("prep_started_at"),
    // Planejamento vigente no instante da confirmação (ex.: 19:25 após atraso de 20 min). Atrasos posteriores não o alteram.
    prepPlannedStartAt: instante("prep_planned_start_at"),
    readyAt: instante("ready_at"),
    deliveredAt: instante("delivered_at"),
    arrivedAt: instante("arrived_at"),
    completedAt: instante("completed_at"),
    rating: integer("rating"),
    createdAt: instante("created_at").notNull().defaultNow(),
  },
  (t) => [
    check("plans_atraso", sql`${t.delayMinutes} between 0 and 60`),
    check("plans_nota", sql`${t.rating} is null or ${t.rating} between 1 and 5`),
    check("plans_transporte", sql`(${t.transportMode} = 'scheduled') = (${t.transportCategory} is not null)`),
  ],
);

// Preço e tempo de preparo são copiados do cardápio no servidor, no momento da reserva.
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    menuItemId: uuid("menu_item_id")
      .notNull()
      .references(() => menuItems.id),
    name: text("name").notNull(),
    quantity: integer("quantity").notNull(),
    priceCents: integer("price_cents").notNull(),
    prepMinutes: integer("prep_minutes").notNull(),
  },
  (t) => [
    unique("order_items_prato_unico").on(t.reservationId, t.menuItemId),
    index("order_items_reserva").on(t.reservationId),
    check("order_items_quantidade", sql`${t.quantity} between 1 and 8`),
  ],
);

// --- Incremento 5: orquestração e engajamento. Somente tabelas novas (e colunas opcionais em producers). ---

export const ESTADOS_DE_CONVITE = [
  "enviado",
  "visto",
  "interessado",
  "recusado",
  "ajuste_solicitado",
  "expirado",
  "substituido",
] as const;
export const ESTADOS_DE_PROPOSTA = [
  "aguardando_restaurante",
  "reaprovacao_do_produtor",
  "aguardando_produtor",
  "publicada",
  "recusada_pelo_restaurante",
  "recusada_pelo_produtor",
  "bloqueada",
  "expirada",
] as const;

// Convite do sistema a um produtor para uma oportunidade (restaurante, atividade, data e janela).
export const producerInvitations = pgTable(
  "producer_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    opportunityKey: text("opportunity_key").notNull(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    producerId: uuid("producer_id")
      .notNull()
      .references(() => producers.id),
    rank: integer("rank").notNull(),
    terms: jsonb("terms").notNull(),
    explanation: jsonb("explanation").notNull(),
    status: text("status").notNull(),
    response: jsonb("response"),
    createdAt: instante("created_at").notNull().defaultNow(),
    viewedAt: instante("viewed_at"),
    respondedAt: instante("responded_at"),
    expiresAt: instante("expires_at").notNull(),
  },
  (t) => [
    unique("convites_sem_repeticao").on(t.workspaceId, t.opportunityKey, t.producerId),
    uniqueIndex("convite_ativo_por_oportunidade")
      .on(t.workspaceId, t.opportunityKey)
      .where(sql`${t.status} in ('enviado','visto','interessado','ajuste_solicitado')`),
    index("convites_do_produtor").on(t.workspaceId, t.producerId),
    check("convites_estado", sql`${t.status} in ('enviado','visto','interessado','recusado','ajuste_solicitado','expirado','substituido')`),
  ],
);

// Proposta ao restaurante, criada só depois do interesse de um produtor. Valores e datas vêm do sistema.
export const experienceProposals = pgTable(
  "experience_proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => producerInvitations.id),
    opportunityKey: text("opportunity_key").notNull(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    producerId: uuid("producer_id")
      .notNull()
      .references(() => producers.id),
    terms: jsonb("terms").notNull(),
    termsVersion: integer("terms_version").notNull().default(1),
    financial: jsonb("financial").notNull(),
    content: jsonb("content").notNull(),
    aiProposalId: uuid("ai_proposal_id").references(() => aiProposals.id, { onDelete: "set null" }),
    status: text("status").notNull(),
    blockReason: text("block_reason"),
    experienceId: uuid("experience_id")
      .references(() => experiences.id)
      .unique(),
    createdAt: instante("created_at").notNull().defaultNow(),
    updatedAt: instante("updated_at").notNull().defaultNow(),
  },
  (t) => [
    unique("propostas_um_convite").on(t.workspaceId, t.invitationId),
    uniqueIndex("proposta_viva_por_oportunidade")
      .on(t.workspaceId, t.opportunityKey)
      .where(sql`${t.status} not in ('recusada_pelo_restaurante','recusada_pelo_produtor','expirada')`),
    index("propostas_do_restaurante").on(t.workspaceId, t.restaurantId),
    check("propostas_versao", sql`${t.termsVersion} >= 1`),
    check(
      "propostas_estado",
      sql`${t.status} in ('aguardando_restaurante','reaprovacao_do_produtor','aguardando_produtor','publicada','recusada_pelo_restaurante','recusada_pelo_produtor','bloqueada','expirada')`,
    ),
  ],
);

// Central de notificações dentro do app. A chave de deduplicação impede repetir o mesmo aviso.
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    audience: text("audience").notNull(),
    kind: text("kind").notNull(),
    dedupKey: text("dedup_key").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link").notNull(),
    payload: jsonb("payload").notNull().default(sql`'{}'::jsonb`),
    createdAt: instante("created_at").notNull().defaultNow(),
    readAt: instante("read_at"),
  },
  (t) => [
    unique("notificacoes_sem_repeticao").on(t.workspaceId, t.dedupKey),
    index("notificacoes_nao_lidas").on(t.workspaceId, t.audience).where(sql`${t.readAt} is null`),
    check("notificacoes_publico", sql`${t.audience} in ('consumidor','restaurante','produtor')`),
  ],
);

// Ajustes do Radar Comer Fora (simulado): ligado/desligado, região e hora simuladas.
export const radarSettings = pgTable("radar_settings", {
  workspaceId: uuid("workspace_id")
    .primaryKey()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  region: text("region"),
  simulatedAt: instante("simulated_at"),
  updatedAt: instante("updated_at").notNull().defaultNow(),
});
