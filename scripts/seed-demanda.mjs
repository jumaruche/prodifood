// Demanda sintética ampliada (128 sinais novos que se somam aos 58 originais).
//
//   npm run db:seed-demanda                    -> --verificar (padrão): somente leitura, nada é gravado
//   npm run db:seed-demanda -- --gravar --confirmar-banco-compartilhado
//   npm run db:seed-demanda -- --reverter --confirmar-banco-compartilhado
//
// Gravar e reverter exigem a confirmação explícita porque o banco é compartilhado por produção e preview:
// a mudança vale na hora para o site publicado. Reverter remove somente os 128 ids novos que ainda têm o conteúdo
// declarado: uma linha alterada depois é preservada e o comando sai com código 3.
// Mudar o código de volta (git revert, rollback na Vercel) NÃO remove o que já foi gravado no banco.
import { existsSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { sinais } from "./dados/crescer.mjs";
import { distribuir, ErroDeDemanda, gravar, LINHAS_NOVAS, reverter, verificar } from "./demanda/operacoes.mjs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL não configurada.");
  process.exit(2);
}

const args = new Set(process.argv.slice(2));
const modo = args.has("--gravar") ? "gravar" : args.has("--reverter") ? "reverter" : "verificar";
if (args.has("--gravar") && args.has("--reverter")) {
  console.error("Use --gravar ou --reverter, não os dois.");
  process.exit(2);
}
if (modo !== "verificar" && !args.has("--confirmar-banco-compartilhado")) {
  console.error(`"${modo}" altera o banco compartilhado (produção e preview). Repita com --confirmar-banco-compartilhado após a autorização.`);
  process.exit(2);
}

const mostrar = (titulo, d) => {
  console.log(`${titulo}: no banco ${d.totalNoBanco} | originais ${d.originais.presentes}/${d.originais.esperados}` +
    ` (divergentes ${d.originais.diferentes.length}) | novos ${d.novos.presentes}/${d.novos.esperados}` +
    ` (divergentes ${d.novos.diferentes.length}) | outras linhas ${d.outros}`);
};

const pool = new Pool({ connectionString });
const cliente = await pool.connect();
try {
  if (modo === "verificar") {
    const r = await verificar(cliente);
    console.log("Modo: VERIFICAR (transação somente leitura; nada foi gravado)");
    mostrar("Estado atual", r.diagnostico);
    console.log(`A inserir se gravar: ${r.aInserir} sinais (já presentes: ${r.diagnostico.novos.presentes})`);
    console.log(`SQL planejado contra o esquema real (EXPLAIN, sem executar): inserir=${r.planoDoSql.inserir}; remover=${r.planoDoSql.remover}`);
    const alvo = distribuir([...sinais.map((s) => ({ region: s.region, activity: s.activity })), ...LINHAS_NOVAS]);
    console.log("Distribuição prevista por bairro:", JSON.stringify(alvo.regiao));
    console.log("Distribuição prevista por atividade:", JSON.stringify(alvo.atividade));
  } else if (modo === "gravar") {
    const r = await gravar(cliente);
    console.log(`Gravado: ${r.inseridos} sinais inseridos.`);
    mostrar("Antes", r.antes);
    mostrar("Depois", r.depois);
  } else {
    const r = await reverter(cliente);
    console.log(`Revertido: ${r.removidos} sinais removidos (somente ids novos com o conteúdo declarado).`);
    mostrar("Antes", r.antes);
    mostrar("Depois", r.depois);
    if (r.preservadosPorDivergencia.length > 0) {
      console.warn(`ATENÇÃO: ${r.preservadosPorDivergencia.length} sinal(is) novo(s) foram alterados depois da gravação e NÃO foram removidos: ${r.preservadosPorDivergencia.join(", ")}`);
      process.exitCode = 3;
    }
  }
} catch (erro) {
  const codigo = erro instanceof ErroDeDemanda ? ` [${erro.codigo}]` : "";
  console.error(`Falha${codigo}:`, String(erro.message).replace(/postgres(ql)?:\/\/\S+/g, "<oculto>"));
  process.exitCode = 1;
} finally {
  cliente.release();
  await pool.end();
}
