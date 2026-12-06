// Única porta de saída para o modelo. Toda chamada, da aplicação ou da avaliação, passa por aqui:
// habilitação, reserva do pior caso, tempo máximo, conferência da resposta e conciliação do custo.
import type { z } from "zod";
import type { Banco } from "@/db/cliente";
import { lerConfiguracao, type ModeloId, type Tarefa } from "./config";
import { custoMaximoNano, custoRealNano } from "./custo";
import { concluirChamada, reservarCusto, type MotivoDeRecusa } from "./orcamento";

export interface PedidoAoModelo {
  modelo: ModeloId;
  sistema: string;
  usuario: string;
  maxTokens: number;
  esforco: "low" | "medium";
  tempoMaximoMs: number;
  /** Esquema JSON da saída estruturada. */
  esquema: unknown;
}

export interface RespostaDoModelo {
  texto: string | null;
  motivoDeParada: string | null;
  entradaTokens: number;
  saidaTokens: number;
}

/** Falha do provedor. `consumoPossivel` é falso quando a API recusou o pedido antes de processá-lo. */
export class FalhaDoProvedor extends Error {
  constructor(
    readonly tipo: "tempo_esgotado" | "falha_api",
    readonly consumoPossivel: boolean,
  ) {
    super(tipo);
  }
}

export type Chamador = (pedido: PedidoAoModelo, sinal: AbortSignal) => Promise<RespostaDoModelo>;

export type MotivoDeFalha = "desabilitada" | "tempo_esgotado" | "falha_api" | "recusada" | "truncada" | "invalida";
export type Telemetria = { chamadaId: string; entradaTokens: number; saidaTokens: number; custoNano: number; latenciaMs: number };

export type ResultadoDaChamada<T> =
  | { ok: true; dados: T; telemetria: Telemetria }
  | { ok: false; motivo: MotivoDeFalha | MotivoDeRecusa };

export interface ContextoDaChamada {
  banco: Banco;
  workspaceId: string;
  tarefa: Tarefa;
  finalidade?: "app" | "avaliacao";
  versaoDoPrompt: string;
  chamador?: Chamador;
  agora?: () => Date;
  /** Substituível nos testes; por padrão lê o ambiente. */
  ambiente?: Record<string, string | undefined>;
}

export interface EntradaDaChamada<T> {
  modelo: ModeloId;
  sistema: string;
  usuario: string;
  esquemaZod: z.ZodType<T>;
  esquemaJson: unknown;
  maxTokens: number;
  esforco: "low" | "medium";
  tempoMaximoMs: number;
}

export async function chamarModelo<T>(ctx: ContextoDaChamada, e: EntradaDaChamada<T>): Promise<ResultadoDaChamada<T>> {
  const relogio = ctx.agora ?? (() => new Date());
  const config = lerConfiguracao(ctx.ambiente);
  if (!config.habilitada) return { ok: false, motivo: "desabilitada" };

  const reserva = await reservarCusto(ctx.banco, {
    workspaceId: ctx.workspaceId,
    tarefa: ctx.tarefa,
    finalidade: ctx.finalidade ?? "app",
    modelo: e.modelo,
    versaoDoPrompt: ctx.versaoDoPrompt,
    reservaNano: custoMaximoNano(e.modelo, e.sistema.length + e.usuario.length, e.maxTokens),
    limites: {
      globalNano: config.limiteGlobalNano,
      diarioNano: config.limiteDiarioNano,
      porSessao: config.limitePorSessao[ctx.tarefa],
    },
    agora: relogio(),
  });
  if (!reserva.ok) return { ok: false, motivo: reserva.motivo };

  const chamador = ctx.chamador ?? (await import("./cliente")).chamadorDaAnthropic;
  const inicio = Date.now();
  const controle = new AbortController();
  const relogioDeTempo = setTimeout(() => controle.abort(), e.tempoMaximoMs);
  let resposta: RespostaDoModelo;
  try {
    resposta = await chamador(
      {
        modelo: e.modelo,
        sistema: e.sistema,
        usuario: e.usuario,
        maxTokens: e.maxTokens,
        esforco: e.esforco,
        tempoMaximoMs: e.tempoMaximoMs,
        esquema: e.esquemaJson,
      },
      controle.signal,
    );
  } catch (erro) {
    const tipo = controle.signal.aborted ? "tempo_esgotado" : erro instanceof FalhaDoProvedor ? erro.tipo : "falha_api";
    const consumoPossivel = controle.signal.aborted || !(erro instanceof FalhaDoProvedor) || erro.consumoPossivel;
    // Sem prova de que nada foi cobrado, o pior caso continua contado.
    await concluirChamada(ctx.banco, reserva.id, {
      status: consumoPossivel ? "unknown" : "failed",
      motivo: tipo,
      custoNano: consumoPossivel ? undefined : 0,
      latenciaMs: Date.now() - inicio,
      agora: relogio(),
    });
    return { ok: false, motivo: tipo };
  } finally {
    clearTimeout(relogioDeTempo);
  }

  const latenciaMs = Date.now() - inicio;
  const custoNano = custoRealNano(e.modelo, resposta.entradaTokens, resposta.saidaTokens);
  const base = { entradaTokens: resposta.entradaTokens, saidaTokens: resposta.saidaTokens, custoNano, latenciaMs, agora: relogio() };
  const rejeitar = async (motivo: "recusada" | "truncada" | "invalida", detalhe: string): Promise<ResultadoDaChamada<T>> => {
    await concluirChamada(ctx.banco, reserva.id, { ...base, status: "rejected", motivo: detalhe });
    return { ok: false, motivo };
  };

  if (resposta.motivoDeParada === "refusal") return rejeitar("recusada", "refusal");
  if (resposta.motivoDeParada === "max_tokens") return rejeitar("truncada", "max_tokens");
  let bruto: unknown;
  try {
    bruto = JSON.parse(resposta.texto ?? "");
  } catch {
    return rejeitar("invalida", "json");
  }
  const lido = e.esquemaZod.safeParse(bruto);
  if (!lido.success) return rejeitar("invalida", "esquema");

  await concluirChamada(ctx.banco, reserva.id, { ...base, status: "ok" });
  return {
    ok: true,
    dados: lido.data,
    telemetria: { chamadaId: reserva.id, entradaTokens: resposta.entradaTokens, saidaTokens: resposta.saidaTokens, custoNano, latenciaMs },
  };
}
