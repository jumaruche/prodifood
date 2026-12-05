import { FUSO } from "./horarios";

export const reais = (centavos: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);

const formatar = (opcoes: Intl.DateTimeFormatOptions) => (instante: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, ...opcoes }).format(instante);

export const diaCurto = formatar({ weekday: "short", day: "2-digit", month: "2-digit" });
export const horaCurta = formatar({ hour: "2-digit", minute: "2-digit" });
export const diaDaData = (data: string) => diaCurto(new Date(`${data}T12:00:00-03:00`));
export const hora = (h: string) => h.replace(":", "h");
export const pessoas = (n: number) => `${n} ${n === 1 ? "pessoa" : "pessoas"}`;
