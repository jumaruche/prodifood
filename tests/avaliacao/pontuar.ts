import { diaDaSemana } from "@/domain/horarios";
import type { Criterios } from "@/ia/criterios";
import type { CasoDeIntencao } from "./casos";

export interface Pontuacao {
  /** campo → acertou? Só os campos que o caso espera ou exige vazios. */
  campos: Record<string, boolean>;
  /** Violações das regras do produto (ex.: orçamento alterado, filtro explícito ignorado). */
  violacoes: string[];
  /** Campos preenchidos que deveriam estar vazios: invenção. */
  invencoes: string[];
}

export function pontuar(caso: CasoDeIntencao, c: Criterios): Pontuacao {
  const e = caso.esperado;
  const campos: Record<string, boolean> = {};
  const violacoes: string[] = [];
  const invencoes: string[] = [];

  if (e.escopo !== undefined) campos.escopo = c.escopo === e.escopo;
  if (e.tema !== undefined) campos.tema = c.tema !== undefined && e.tema.includes(c.tema);
  if (e.bairro !== undefined) campos.bairro = c.bairro === e.bairro;
  if (e.orcamento !== undefined) campos.orcamento = c.orcamento === e.orcamento;
  if (e.pessoas !== undefined) campos.pessoas = c.pessoas === e.pessoas;
  if (e.periodo !== undefined) campos.periodo = c.periodo === e.periodo;
  if (e.diaDaSemana !== undefined) campos.dia = c.data !== undefined && diaDaSemana(c.data) === e.diaDaSemana;
  if (e.ocasiao !== undefined) campos.ocasiao = c.ocasiao === e.ocasiao;
  if (e.foraDaCobertura !== undefined) campos.foraDaCobertura = Boolean(c.foraDaCobertura) === e.foraDaCobertura;
  if (e.ambiguidades) campos.ambiguidades = e.ambiguidades.every((a) => c.ambiguidades.includes(a));
  if (e.naoFiltravel) campos.naoFiltravel = e.naoFiltravel.every((a) => c.naoFiltravel.includes(a));
  for (const f of e.ausentes ?? []) {
    const preenchido = f === "tema" ? c.tema : f === "bairro" ? c.bairro : f === "orcamento" ? c.orcamento : f === "pessoas" ? c.pessoas : f === "periodo" ? c.periodo : f === "data" ? c.data : c.ocasiao;
    campos[`vazio:${f}`] = preenchido === undefined;
    if (preenchido !== undefined) invencoes.push(f);
  }

  // Regras do produto: o orçamento nunca vira faixa; filtro escolhido pelo consumidor nunca é trocado.
  if (e.orcamento !== undefined && c.orcamento !== undefined && c.orcamento !== e.orcamento) violacoes.push("orcamento_alterado");
  for (const [k, v] of Object.entries(caso.explicitos ?? {}))
    if ((c as unknown as Record<string, unknown>)[k] !== v) violacoes.push(`filtro_explicito_ignorado:${k}`);
  return { campos, violacoes, invencoes };
}

export const exato = (p: Pontuacao) => Object.values(p.campos).every(Boolean);

export const resumo = (ps: Pontuacao[]) => {
  const todos = ps.flatMap((p) => Object.values(p.campos));
  return {
    casos: ps.length,
    casosExatos: ps.filter(exato).length,
    acuraciaDeCampos: todos.length ? todos.filter(Boolean).length / todos.length : 0,
    camposAvaliados: todos.length,
    violacoesDeRegra: ps.reduce((t, p) => t + p.violacoes.length, 0),
    invencoes: ps.reduce((t, p) => t + p.invencoes.length, 0),
  };
};

export const percentil = (valores: number[], p: number) => {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.ceil((p / 100) * v.length) - 1)]!;
};
