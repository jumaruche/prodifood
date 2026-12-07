// Executado antes de cada arquivo de integração na configuração isolada.
// ISOLADO_DEMANDA escolhe o estado da demanda: "58" (padrão), "186" (grava os 128 novos) ou "revertido"
// (grava e reverte com as próprias funções do seed-demanda).
import { vi } from "vitest";
import { gravar, reverter } from "../../scripts/demanda/operacoes.mjs";
import { criarBancoIsolado } from "./banco";
import { definirBancoIsolado } from "./instancia";

// Segurança: nada neste processo deve alcançar o banco compartilhado. O valor abaixo não é uma conexão real.
process.env.DATABASE_URL = "pglite://isolado";
process.env.DATABASE_URL_UNPOOLED = "pglite://isolado";

// Relógio fixo às 09:00 do dia local (só o Date). Motivo: tests/integracao/visita.int.ts reserva 14 datas distintas, mas a
// janela de datas perde o dia de hoje depois do último horário (20:30); depois disso o teste falha com "Invalid time value",
// com ou sem banco isolado. Fixar a hora torna a execução reprodutível a qualquer hora do dia.
if (process.env.ISOLADO_RELOGIO_REAL !== "1") {
  const manha = new Date();
  manha.setHours(9, 0, 0, 0);
  vi.useFakeTimers({ toFake: ["Date"], now: manha });
}

const banco = await criarBancoIsolado();
const estado = process.env.ISOLADO_DEMANDA ?? "58";
if (estado === "186" || estado === "revertido") await gravar(banco);
if (estado === "revertido") await reverter(banco);
definirBancoIsolado(banco);
