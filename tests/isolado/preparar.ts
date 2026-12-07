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

// ISOLADO_HORA=HH:MM fixa a hora do dia local (somente o Date deste processo de teste) para validar comportamentos que
// dependem do horário, como a janela de datas que perde o dia de hoje depois das 20:30. Sem a variável, vale o relógio real.
const hora = process.env.ISOLADO_HORA;
if (hora) {
  const [h, m] = hora.split(":").map(Number);
  const fixo = new Date();
  fixo.setHours(h!, m!, 0, 0);
  vi.useFakeTimers({ toFake: ["Date"], now: fixo });
}

const banco = await criarBancoIsolado();
const estado = process.env.ISOLADO_DEMANDA ?? "58";
if (estado === "186" || estado === "revertido") await gravar(banco);
if (estado === "revertido") await reverter(banco);
definirBancoIsolado(banco);
