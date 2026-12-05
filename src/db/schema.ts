import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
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
