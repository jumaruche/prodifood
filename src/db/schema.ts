import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Sessão demonstrativa isolada. Guarda apenas o hash do token opaco do cookie.
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
