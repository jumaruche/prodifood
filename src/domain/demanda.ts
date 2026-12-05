// Demanda agregada por código (GRO-02). Interesse registrado não é venda.
import { categoriaDa, type Periodo } from "./vocabulario";

export interface Sinal {
  perfil: string;
  regiao: string;
  atividade: string;
  pessoas: number;
  orcamentoCents: number;
  diaSemana: number;
  periodo: Periodo;
  // true: registrado nesta sessão. false: base sintética.
  daSessao: boolean;
}

export interface DemandaDaAtividade {
  categoria: string;
  atividade: string;
  interesses: number;
  novos: number;
  consumidores: number;
  potencial: number;
  medianaCents: number;
  preferencia: { diaSemana: number; periodo: Periodo; quantidade: number };
}

export function mediana(valores: number[]): number {
  if (valores.length === 0) return 0;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio]! : Math.round((v[meio - 1]! + v[meio]!) / 2);
}

function preferida(sinais: Sinal[]): DemandaDaAtividade["preferencia"] {
  const contagem = new Map<string, { diaSemana: number; periodo: Periodo; quantidade: number }>();
  for (const s of sinais) {
    const chave = `${s.diaSemana}|${s.periodo}`;
    const atual = contagem.get(chave) ?? { diaSemana: s.diaSemana, periodo: s.periodo, quantidade: 0 };
    contagem.set(chave, { ...atual, quantidade: atual.quantidade + 1 });
  }
  return [...contagem.values()].sort(
    (a, b) => b.quantidade - a.quantidade || a.diaSemana - b.diaSemana || a.periodo.localeCompare(b.periodo),
  )[0]!;
}

export function agregarDemanda(sinais: Sinal[], regiao: string) {
  const daRegiao = sinais.filter((s) => s.regiao === regiao);
  const grupos = new Map<string, Sinal[]>();
  for (const s of daRegiao) grupos.set(s.atividade, [...(grupos.get(s.atividade) ?? []), s]);
  const atividades: DemandaDaAtividade[] = [...grupos.entries()]
    .map(([atividade, lista]) => ({
      categoria: categoriaDa(atividade) ?? "",
      atividade,
      interesses: lista.length,
      novos: lista.filter((s) => s.daSessao).length,
      consumidores: new Set(lista.map((s) => s.perfil)).size,
      potencial: lista.reduce((t, s) => t + s.pessoas, 0),
      medianaCents: mediana(lista.map((s) => s.orcamentoCents)),
      preferencia: preferida(lista),
    }))
    .sort(
      (a, b) => b.interesses - a.interesses || b.potencial - a.potencial || a.atividade.localeCompare(b.atividade),
    );
  return {
    atividades,
    totais: {
      interesses: daRegiao.length,
      base: daRegiao.filter((s) => !s.daSessao).length,
      novos: daRegiao.filter((s) => s.daSessao).length,
      consumidores: new Set(daRegiao.map((s) => s.perfil)).size,
      potencial: daRegiao.reduce((t, s) => t + s.pessoas, 0),
    },
  };
}
