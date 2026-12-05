// Estados de uma experiência (GRO-06). Funções puras: quem grava é experiencias.ts.
export type SituacaoDoEvento = "pending" | "confirmed" | "cancelled";

export const PRAZOS_EM_HORAS = [72, 48, 24] as const;
export const PRAZO_PADRAO_EM_HORAS = 48;
// Parâmetro inicial: só se publica com o prazo pelo menos este tanto no futuro.
export const ANTECEDENCIA_MINIMA_EM_HORAS = 24;

export const prazoDeConfirmacao = (inicio: Date, horasAntes: number) =>
  new Date(inicio.getTime() - horasAntes * 3_600_000);

export const prazoPermitePublicar = (prazo: Date, agora: Date) =>
  prazo.getTime() - agora.getTime() >= ANTECEDENCIA_MINIMA_EM_HORAS * 3_600_000;

export interface Evento {
  situacao: SituacaoDoEvento;
  inicio: Date;
  prazo: Date;
  // O restaurante pode simular o fim do prazo; a data registrada não é alterada.
  prazoSimulado: boolean;
  minimo: number;
  participantes: number;
}

export const prazoEncerrado = (e: Pick<Evento, "prazo" | "prazoSimulado">, agora: Date) =>
  e.prazoSimulado || agora >= e.prazo;

export interface Avaliacao {
  situacao: SituacaoDoEvento;
  // Confirmado que ficou abaixo do mínimo depois do prazo: apenas sinaliza o parceiro.
  alerta: boolean;
}

export function avaliarEvento(e: Evento, agora: Date): Avaliacao {
  if (e.situacao === "cancelled") return { situacao: "cancelled", alerta: false };
  const fechado = e.participantes >= e.minimo;
  if (!prazoEncerrado(e, agora))
    return { situacao: fechado ? "confirmed" : "pending", alerta: false };
  if (e.situacao === "confirmed") return { situacao: "confirmed", alerta: !fechado };
  return { situacao: fechado ? "confirmed" : "cancelled", alerta: false };
}

export type ImpedimentoDeReserva = "evento_cancelado" | "horario_passado" | "prazo_encerrado" | "sem_vagas";

export function impedimentoDeReserva(
  e: Evento & { capacidade: number },
  pessoas: number,
  agora: Date,
): ImpedimentoDeReserva | null {
  if (e.situacao === "cancelled") return "evento_cancelado";
  if (e.inicio <= agora) return "horario_passado";
  if (prazoEncerrado(e, agora) && e.situacao !== "confirmed") return "prazo_encerrado";
  return e.capacidade - e.participantes >= pessoas ? null : "sem_vagas";
}
