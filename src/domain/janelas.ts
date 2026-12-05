// Ocupação habitual sintética, ociosidade e capacidade durante toda a duração de uma experiência.
import { diaDaSemana, HORAS, inicioDoHorario, montarHorarios, type RegistroDeHorario } from "./horarios";
import type { Periodo } from "./vocabulario";

export interface Janela {
  inicio: string;
  fim: string;
  periodo: Periodo;
}

export const JANELAS: readonly Janela[] = [
  { inicio: "10:00", fim: "12:00", periodo: "manha" },
  { inicio: "12:00", fim: "14:00", periodo: "tarde" },
  { inicio: "15:00", fim: "17:00", periodo: "tarde" },
  { inicio: "18:00", fim: "20:00", periodo: "noite" },
  { inicio: "20:00", fim: "22:00", periodo: "noite" },
];

export const janelaPorInicio = (inicio: string) => JANELAS.find((j) => j.inicio === inicio);

// Hipótese sem validação comercial: horário ocioso com pelo menos 40% de vagas livres.
export const LIVRE_MINIMO_PARA_OCIOSIDADE = 40;

// Linhas: janelas. Colunas: segunda a domingo. Percentual ocupado, dados fictícios (docs/17).
const HABITUAL_DEFINIDA: Record<string, number[][]> = {
  pitanga: [
    [35, 28, 35, 40, 55, 80, 85],
    [75, 78, 80, 85, 90, 95, 90],
    [25, 18, 22, 32, 45, 70, 75],
    [30, 26, 35, 48, 65, 85, 68],
    [48, 42, 55, 60, 90, 98, 85],
  ],
  jatoba: [
    [30, 32, 38, 45, 55, 72, 80],
    [68, 70, 74, 78, 88, 92, 94],
    [22, 20, 28, 30, 48, 64, 58],
    [38, 35, 44, 52, 74, 88, 62],
    [52, 58, 63, 70, 92, 97, 76],
  ],
};

function semente(texto: string): number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const BASE_POR_JANELA = [32, 76, 24, 34, 52];

// Os demais restaurantes recebem um padrão sintético reproduzível.
export function ocupacaoHabitual(slug: string, dia: number, inicio: string): number {
  const linha = JANELAS.findIndex((j) => j.inicio === inicio);
  if (linha < 0) throw new Error(`Janela desconhecida: ${inicio}`);
  const coluna = (dia + 6) % 7;
  const definida = HABITUAL_DEFINIDA[slug];
  if (definida) return definida[linha]![coluna]!;
  const variacao = (semente(`${slug}|${coluna}|${inicio}`) % 21) - 10;
  return Math.max(10, Math.min(96, BASE_POR_JANELA[linha]! + (coluna >= 4 ? 25 : 0) + variacao));
}

export const ehOciosa = (ocupacao: number, livreMinimo = LIVRE_MINIMO_PARA_OCIOSIDADE) =>
  100 - ocupacao >= livreMinimo;

export const horariosDeMesaNaJanela = (j: Pick<Janela, "inicio" | "fim">) =>
  HORAS.filter((h) => h >= j.inicio && h < j.fim);

export function limitesDaJanela(data: string, j: Pick<Janela, "inicio" | "fim">) {
  return { inicio: inicioDoHorario(data, j.inicio), fim: inicioDoHorario(data, j.fim) };
}

export const sobrepoe = (a: { inicio: Date; fim: Date }, b: { inicio: Date; fim: Date }) =>
  a.inicio < b.fim && b.inicio < a.fim;

export interface Alocacao {
  inicio: Date;
  fim: Date;
  capacidade: number;
  // false: experiência do catálogo, que não retirou vagas dos horários de mesa gravados.
  alocadaNasMesas?: boolean;
}

export interface Disponibilidade {
  livres: number;
  habituais: number;
  mesas: { hora: string; livres: number }[];
}

// Vagas utilizáveis na data durante toda a janela: a mais restritiva entre o histórico habitual
// (descontadas as experiências sobrepostas) e cada horário de mesa coberto (que já descontam
// reservas e alocações da própria data).
export function disponibilidadeNaJanela(
  restaurante: { slug: string; slotCapacity: number },
  data: string,
  janela: Janela,
  registros: RegistroDeHorario[],
  experiencias: Alocacao[],
): Disponibilidade {
  const limites = limitesDaJanela(data, janela);
  const ocupacao = ocupacaoHabitual(restaurante.slug, diaDaSemana(data), janela.inicio);
  const habituais = Math.round((restaurante.slotCapacity * (100 - ocupacao)) / 100);
  const sobrepostas = experiencias.filter((e) => sobrepoe(e, limites));
  const somar = (lista: Alocacao[]) => lista.reduce((total, e) => total + e.capacidade, 0);
  const alocadas = somar(sobrepostas);
  const foraDasMesas = somar(sobrepostas.filter((e) => e.alocadaNasMesas === false));
  const cobertos = horariosDeMesaNaJanela(janela);
  const mesas = montarHorarios(restaurante, data, registros)
    .filter((h) => cobertos.includes(h.hora))
    .map((h) => ({ hora: h.hora, livres: Math.max(0, h.livres - foraDasMesas) }));
  const livres = Math.max(0, Math.min(habituais - alocadas, ...mesas.map((m) => m.livres)));
  return { livres, habituais, mesas };
}
