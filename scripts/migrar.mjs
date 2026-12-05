// Aplica as migrations versionadas em drizzle/. Nunca imprime a string de conexão.
import { existsSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL não configurada.");
  process.exit(2);
}

const pool = new Pool({ connectionString });
try {
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  const { rows } = await pool.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by 1",
  );
  console.log("Migrations aplicadas. Tabelas públicas:", rows.map((r) => r.table_name).join(", "));
} catch (erro) {
  console.error("Falha na migration:", String(erro.message).replace(/postgres(ql)?:\/\/\S+/g, "<oculto>"));
  process.exitCode = 1;
} finally {
  await pool.end();
}
