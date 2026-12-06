// Critérios confirmáveis pelo consumidor e sua conversão em parâmetros dos mecanismos de busca existentes.
// Módulo leve e sem segredos: é usado também no navegador. O prompt e o esquema ficam em intencao.ts.
import { OCASIOES } from "@/domain/filtros";

export const LIMITE_DO_PEDIDO = 400;

// --- Critérios confirmáveis ---

export const AMBIGUIDADES = ["escopo", "atividade", "regiao", "orcamento", "data", "pessoas", "ocasiao"] as const;
export const NAO_FILTRAVEIS = ["restricao_alimentar", "acessibilidade", "endereco_exato", "transporte", "outro"] as const;
export type Ambiguidade = (typeof AMBIGUIDADES)[number];
export type NaoFiltravel = (typeof NAO_FILTRAVEIS)[number];
export type Faltante = "atividade" | "regiao" | "orcamento" | "data" | "periodo" | "pessoas";

export interface Criterios {
  escopo: "experiencia" | "mesa" | "indefinido";
  /** Atividade ou categoria do vocabulário controlado. */
  tema?: string;
  bairro?: string;
  /** Reais por pessoa, exatamente como informado. */
  orcamento?: number;
  pessoas?: number;
  /** AAAA-MM-DD, calculado no servidor. */
  data?: string;
  periodo?: "manha" | "tarde" | "noite";
  refeicao?: "almoco" | "jantar";
  ocasiao?: string;
  foraDaCobertura?: boolean;
  faltando: Faltante[];
  ambiguidades: Ambiguidade[];
  naoFiltravel: NaoFiltravel[];
  /** Campos que vieram de um filtro escolhido pelo consumidor e não da interpretação. */
  explicitos: string[];
}

export type FiltrosExplicitos = Partial<Pick<Criterios, "bairro" | "orcamento" | "pessoas" | "data">>;

// --- Destino: parâmetros dos mecanismos determinísticos existentes ---

export function parametrosDeExperiencias(c: Criterios): URLSearchParams {
  const p = new URLSearchParams();
  if (c.tema) p.set("tema", c.tema);
  if (c.bairro) p.set("bairro", c.bairro);
  if (c.orcamento) p.set("orcamento", String(c.orcamento));
  if (c.data) p.set("data", c.data);
  if (c.periodo) p.set("periodo", c.periodo);
  if (c.pessoas) p.set("pessoas", String(c.pessoas));
  return p;
}

export function parametrosDeMesa(c: Criterios): URLSearchParams {
  const p = new URLSearchParams();
  if (c.bairro) p.set("bairro", c.bairro);
  if (c.orcamento) p.set("orcamento", String(c.orcamento));
  if (c.data) p.set("data", c.data);
  if (c.pessoas) p.set("pessoas", String(c.pessoas));
  if (c.refeicao) p.set("periodo", c.refeicao);
  if (c.ocasiao && Object.hasOwn(OCASIOES, c.ocasiao)) p.set("ocasiao", c.ocasiao);
  return p;
}

