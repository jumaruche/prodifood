import "server-only";
import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

export type Banco = NeonDatabase<typeof schema>;

export function bancoConfigurado(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

// Pool via WebSocket (permite transações interativas), aberto e fechado por operação,
// porque a conexão não deve sobreviver à requisição em ambiente serverless.
export async function comBanco<T>(operacao: (banco: Banco) => Promise<T>): Promise<T> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL não configurada");
  const pool = new Pool({ connectionString });
  try {
    return await operacao(drizzle(pool, { schema }));
  } finally {
    await pool.end();
  }
}
