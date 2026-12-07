// Opcional, só para os testes de integração: INTEGRACAO_HORA=HH:MM fixa a hora do dia local no Date do processo de
// teste (nada no banco nem na aplicação), para validar comportamento que depende do horário, como a janela de datas
// depois das 20:30. Sem a variável, não faz nada: vale o relógio real.
import { vi } from "vitest";

const hora = process.env.INTEGRACAO_HORA;
if (hora) {
  const [h, m] = hora.split(":").map(Number);
  const fixo = new Date();
  fixo.setHours(h!, m!, 0, 0);
  vi.useFakeTimers({ toFake: ["Date"], now: fixo });
}
