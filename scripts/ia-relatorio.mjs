// Relatório de telemetria da IA, agregado a partir de ai_calls (somente leitura).
// Não há texto de pedido nem de resposta no banco: só contagens, tokens, custo, latência e estado.
import { existsSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL não configurada.");
  process.exit(2);
}
const pool = new Pool({ connectionString: url });
try {
  const { rows } = await pool.query(`
    select task, purpose, model, prompt_version, status::text as status,
           count(*)::int as chamadas,
           coalesce(sum(input_tokens), 0)::int as tokens_entrada,
           coalesce(sum(output_tokens), 0)::int as tokens_saida,
           round(coalesce(sum(coalesce(actual_nano, reserved_nano)), 0) / 1e9, 6)::float as custo_usd,
           round(percentile_cont(0.5) within group (order by latency_ms)::numeric)::int as latencia_p50_ms,
           round(percentile_cont(0.95) within group (order by latency_ms)::numeric)::int as latencia_p95_ms
    from ai_calls
    group by 1, 2, 3, 4, 5
    order by 1, 2, 3, 4, 5`);
  const { rows: orc } = await pool.query("select round(committed_nano / 1e9, 6)::float as comprometido_usd from ai_budget where id = 'global'");
  if (rows.length) console.table(rows);
  else console.log("Nenhuma chamada registrada.");
  console.log("Comprometido no orçamento global (US$):", orc[0]?.comprometido_usd ?? 0);
  console.log("Obs.: 'ok' sem actual_nano não existe; chamadas 'unknown' contam o pior caso reservado.");
} finally {
  await pool.end();
}
