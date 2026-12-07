// Substitui "drizzle-orm/neon-serverless" SOMENTE na configuração isolada: mesmo drizzle, driver do PGlite.
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import type { Pool } from "./neon-pool";

export function drizzle(pool: Pool, configuracao?: { schema?: Record<string, unknown> }) {
  return drizzlePglite(pool.pglite, configuracao as never);
}
export type NeonDatabase<T extends Record<string, unknown> = Record<string, never>> = ReturnType<typeof drizzlePglite<T>>;
