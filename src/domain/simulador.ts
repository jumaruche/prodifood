// Simulador de viabilidade (GRO-05). Tudo em centavos inteiros. Estima contribuição, não lucro.
export const CAPACIDADE_MAXIMA = 200;
const VALOR_MAXIMO_CENTS = 100_000_000;

export interface EntradaSimulacao {
  precoCents: number;
  participantes: number;
  capacidade: number;
  alimentacaoCents: number;
  materiaisCents: number;
  materiaisInclusos: boolean;
  cacheCents: number;
  outrosCents: number;
  // Taxa hipotética sobre a receita, em pontos-base: 1200 representa 12%.
  taxaBps: number;
}

export interface Simulacao {
  taxaPorParticipanteCents: number;
  unitariaCents: number;
  participantes: number;
  receitaCents: number;
  custosCents: number;
  contribuicaoCents: number;
  margemPercentual: number | null;
  equilibrioParticipantes: number | null;
  minimoEconomico: number | null;
  motivoInviavel: "contribuicao" | "capacidade" | null;
}

const inteiroEntre = (v: number, min: number, max: number) => Number.isInteger(v) && v >= min && v <= max;

export function entradaValida(e: EntradaSimulacao): boolean {
  const valores = [e.precoCents, e.alimentacaoCents, e.materiaisCents, e.cacheCents, e.outrosCents];
  return (
    valores.every((v) => inteiroEntre(v, 0, VALOR_MAXIMO_CENTS)) &&
    inteiroEntre(e.capacidade, 1, CAPACIDADE_MAXIMA) &&
    inteiroEntre(e.participantes, 0, CAPACIDADE_MAXIMA) &&
    inteiroEntre(e.taxaBps, 0, 9999)
  );
}

export function simular(e: EntradaSimulacao): Simulacao | null {
  if (!entradaValida(e)) return null;
  // Arredonda a taxa para cima: a estimativa nunca favorece a viabilidade.
  const taxa = Math.ceil((e.precoCents * e.taxaBps) / 10_000);
  const materiais = e.materiaisInclusos ? 0 : e.materiaisCents;
  const fixos = e.cacheCents + e.outrosCents;
  const unitaria = e.precoCents - e.alimentacaoCents - materiais - taxa;
  const participantes = Math.min(e.participantes, e.capacidade);
  const receita = e.precoCents * participantes;
  const custos = (e.alimentacaoCents + materiais + taxa) * participantes + fixos;
  const contribuicao = receita - custos;
  const minimo = unitaria > 0 ? Math.max(1, Math.ceil(fixos / unitaria)) : null;
  return {
    taxaPorParticipanteCents: taxa,
    unitariaCents: unitaria,
    participantes,
    receitaCents: receita,
    custosCents: custos,
    contribuicaoCents: contribuicao,
    margemPercentual: receita ? (contribuicao * 100) / receita : null,
    equilibrioParticipantes: unitaria > 0 ? fixos / unitaria : null,
    minimoEconomico: minimo,
    motivoInviavel: minimo === null ? "contribuicao" : minimo > e.capacidade ? "capacidade" : null,
  };
}

// O parceiro pode elevar o mínimo, nunca reduzi-lo abaixo do econômico.
export function minimoAceito(s: Simulacao, capacidade: number, minimoEscolhido: number): boolean {
  return (
    s.motivoInviavel === null &&
    Number.isInteger(minimoEscolhido) &&
    minimoEscolhido >= s.minimoEconomico! &&
    minimoEscolhido <= capacidade
  );
}
