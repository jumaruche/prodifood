// Regras determinísticas de datas e capacidade. São Paulo não adota horário de verão.
export const FUSO = "America/Sao_Paulo";
export const HORAS = ["12:00", "12:30", "13:00", "13:30", "19:00", "19:30", "20:00", "20:30"];
export const DIAS_JANELA = 14;
export const MAX_PESSOAS = 8;

export function dataLocal(instante: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instante);
}

export function inicioDoHorario(data: string, hora: string): Date {
  return new Date(`${data}T${hora}:00-03:00`);
}

export function somarDias(data: string, dias: number): string {
  return dataLocal(new Date(inicioDoHorario(data, "12:00").getTime() + dias * 86_400_000));
}

// 0 é domingo. Meio-dia local evita virar o dia na conversão para UTC.
export const diaDaSemana = (data: string) => inicioDoHorario(data, "12:00").getUTCDay();

// Recusa datas que o JavaScript normalizaria silenciosamente (31/02, por exemplo).
export const ehData = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(inicioDoHorario(v, "12:00").getTime()) &&
  dataLocal(inicioDoHorario(v, "12:00")) === v;

export const horaLocal = (instante: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(
    instante,
  );

// Primeira data com o dia da semana pedido, a pelo menos `minimoDeDias` de hoje.
export function proximaData(dia: number, agora: Date, minimoDeDias: number): string {
  const base = somarDias(dataLocal(agora), minimoDeDias);
  return somarDias(base, (dia - diaDaSemana(base) + 7) % 7);
}

// Datas reserváveis: de hoje (se ainda houver horário futuro) até completar a janela.
export function janelaDeDatas(agora: Date): string[] {
  const meioDia = inicioDoHorario(dataLocal(agora), "12:00").getTime();
  const ultimoHorario = HORAS[HORAS.length - 1]!;
  return Array.from({ length: DIAS_JANELA }, (_, i) => dataLocal(new Date(meioDia + i * 86_400_000)))
    .filter((data) => inicioDoHorario(data, ultimoHorario) > agora);
}

function semente(texto: string): number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Ocupação sintética e reproduzível; representa reservas fictícias já existentes.
export function ocupacaoBase(slug: string, data: string, hora: string, capacidade: number): number {
  const n = semente(`${slug}|${data}|${hora}`);
  if (n % 19 === 0) return capacidade;
  const fimDeSemana = [0, 6].includes(inicioDoHorario(data, "12:00").getUTCDay());
  const jantar = hora >= "19:00";
  const fracao = 0.15 + (n % 55) / 100 + (fimDeSemana ? 0.1 : 0) + (jantar ? 0.1 : 0);
  return Math.min(capacidade, Math.floor(capacidade * fracao));
}

export interface RegistroDeHorario {
  startsAt: Date;
  capacity: number;
  baseBooked: number;
  reservedSeats: number;
  allocatedSeats: number;
}

export interface Horario {
  hora: string;
  inicio: Date;
  capacidade: number;
  livres: number;
}

export function montarHorarios(
  restaurante: { slug: string; slotCapacity: number },
  data: string,
  registros: RegistroDeHorario[],
): Horario[] {
  const porInicio = new Map(registros.map((r) => [r.startsAt.getTime(), r]));
  return HORAS.map((hora) => {
    const inicio = inicioDoHorario(data, hora);
    const r = porInicio.get(inicio.getTime());
    const capacidade = r?.capacity ?? restaurante.slotCapacity;
    const ocupadas = r
      ? r.baseBooked + r.reservedSeats + r.allocatedSeats
      : ocupacaoBase(restaurante.slug, data, hora, capacidade);
    return { hora, inicio, capacidade, livres: Math.max(0, capacidade - ocupadas) };
  });
}

export function aceitaReserva(horario: Horario, pessoas: number, agora: Date): boolean {
  return horario.inicio > agora && horario.livres >= pessoas;
}
