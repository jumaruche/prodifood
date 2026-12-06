import type { Banco } from "@/db/cliente";
import { MODELOS } from "./config";
import { chamarModelo, type ContextoDaChamada, type MotivoDeFalha } from "./chamar";
import type { Criterios, FiltrosExplicitos } from "./criterios";
import {
  aplicarExplicitos,
  ESQUEMA_JSON_DE_INTENCAO,
  interpretarPorRegras,
  MAX_TOKENS_DE_INTENCAO,
  mensagemDoUsuario,
  prepararPedido,
  PROMPT_DE_SISTEMA_DE_INTENCAO,
  SaidaDeIntencao,
  TEMPO_MAXIMO_DE_INTENCAO_MS,
  validarIntencao,
  VERSAO_DO_PROMPT_DE_INTENCAO,
} from "./intencao";
import { lerConfiguracao } from "./config";
import { type MotivoDeRecusa, rejeitarChamada } from "./orcamento";

export type MotivoDoCaminhoSemIA = MotivoDeFalha | MotivoDeRecusa;

// Serializável: é o que o servidor devolve à tela. Nenhum texto digitado nem resposta bruta do modelo.
export type ResultadoDaBusca =
  | { tipo: "erro_de_entrada"; erro: "vazio" | "longo" }
  | {
      tipo: "criterios";
      origem: "ia" | "regras";
      criterios: Criterios;
      /** Quantos dados pessoais óbvios foram retirados do texto antes de qualquer envio. */
      removidos: number;
      modelo?: string;
      /** Presente quando a IA não foi usada e o motivo. */
      semIA?: MotivoDoCaminhoSemIA;
      /** Campos que o modelo preencheu sem apoio no texto e foram descartados. */
      descartados: number;
    };

export async function interpretarPedido(
  ctx: Omit<ContextoDaChamada, "tarefa" | "versaoDoPrompt"> & { banco: Banco },
  textoBruto: string,
  explicitos: FiltrosExplicitos,
): Promise<ResultadoDaBusca> {
  const agora = (ctx.agora ?? (() => new Date()))();
  const pedido = prepararPedido(textoBruto);
  if (!pedido.ok) return { tipo: "erro_de_entrada", erro: pedido.erro };

  const modelo = lerConfiguracao(ctx.ambiente).modeloIntencao;
  const r = await chamarModelo(
    { ...ctx, tarefa: "intencao", versaoDoPrompt: VERSAO_DO_PROMPT_DE_INTENCAO },
    {
      modelo,
      sistema: PROMPT_DE_SISTEMA_DE_INTENCAO,
      usuario: mensagemDoUsuario(pedido.texto),
      esquemaZod: SaidaDeIntencao,
      esquemaJson: ESQUEMA_JSON_DE_INTENCAO,
      maxTokens: MAX_TOKENS_DE_INTENCAO,
      esforco: "low",
      tempoMaximoMs: TEMPO_MAXIMO_DE_INTENCAO_MS,
    },
  );

  if (!r.ok)
    return {
      tipo: "criterios",
      origem: "regras",
      criterios: aplicarExplicitos(interpretarPorRegras(pedido.texto, agora), explicitos),
      removidos: pedido.removidos,
      semIA: r.motivo,
      descartados: 0,
    };

  const v = validarIntencao(r.dados, pedido.texto, agora);
  if (v.descartados.length > 0)
    await rejeitarChamada(ctx.banco, r.telemetria.chamadaId, `campo_sem_evidencia:${v.descartados.join(",")}`);
  return {
    tipo: "criterios",
    origem: "ia",
    criterios: aplicarExplicitos(v.criterios, explicitos),
    removidos: pedido.removidos,
    modelo: MODELOS[modelo].nome,
    descartados: v.descartados.length,
  };
}
