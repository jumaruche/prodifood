// Configuração da IA lida do ambiente. A chave nunca sai do servidor e nunca é repassada ao cliente.
// Preços em nanodólares (1e-9 US$) por token, conforme a página oficial de preços da API (consulta de
// 05/12/2026, prompts de até 100 mil tokens). Se o provedor mudar os preços, só esta tabela muda.

export const MODELOS = {
  "claude-haiku-5-5": { nome: "Claude Haiku 5.5", entradaNano: 100, saidaNano: 500 },
  "claude-sonnet-5-5": { nome: "Claude Sonnet 5.5", entradaNano: 2000, saidaNano: 10_000 },
} as const;
export type ModeloId = keyof typeof MODELOS;
export const nomeDoModelo = (id: string) => (id in MODELOS ? MODELOS[id as ModeloId].nome : id);
export const MODELO_PADRAO: ModeloId = "claude-haiku-5-5";

export type Tarefa = "intencao" | "proposta";

export interface ConfiguracaoDaIA {
  /** Falso sem chave ou com IA_HABILITADA=nao (chave de emergência). */
  habilitada: boolean;
  modeloIntencao: ModeloId;
  modeloProposta: ModeloId;
  limiteGlobalNano: number;
  limiteDiarioNano: number;
  limitePorSessao: Record<Tarefa, number>;
}

const dolaresParaNano = (v: string | undefined, padrao: number) => {
  const n = Number(v);
  return Math.round((Number.isFinite(n) && n >= 0 && v !== undefined && v !== "" ? n : padrao) * 1e9);
};
const inteiro = (v: string | undefined, padrao: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && v !== undefined && v !== "" ? n : padrao;
};
const modelo = (v: string | undefined): ModeloId => (v && v in MODELOS ? (v as ModeloId) : MODELO_PADRAO);

export function lerConfiguracao(env: Record<string, string | undefined> = process.env): ConfiguracaoDaIA {
  return {
    habilitada: Boolean(env.ANTHROPIC_API_KEY) && env.IA_HABILITADA !== "nao",
    modeloIntencao: modelo(env.IA_MODELO_INTENCAO),
    modeloProposta: modelo(env.IA_MODELO_PROPOSTA),
    // Teto interno abaixo dos US$ 5 de créditos, para sobrar margem a avaliadores e a erros de estimativa.
    limiteGlobalNano: dolaresParaNano(env.IA_LIMITE_GLOBAL_USD, 4.5),
    limiteDiarioNano: dolaresParaNano(env.IA_LIMITE_DIARIO_USD, 0.5),
    limitePorSessao: {
      intencao: inteiro(env.IA_LIMITE_SESSAO_INTENCAO, 10),
      proposta: inteiro(env.IA_LIMITE_SESSAO_PROPOSTA, 5),
    },
  };
}

export const emDolares = (nano: number) => nano / 1e9;
