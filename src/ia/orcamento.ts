// Proteção contra consumo excessivo: o gasto é reservado ANTES da chamada, no banco, de forma atômica.
// Alertas do provedor não bastam; este controle recusa a chamada que poderia estourar o teto.
import { and, eq, gte, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { aiBudget, aiCalls } from "@/db/schema";
import { dataLocal, inicioDoHorario } from "@/domain/horarios";
import type { ModeloId, Tarefa } from "./config";

export type MotivoDeRecusa = "limite_global" | "limite_diario" | "limite_sessao";

export interface PedidoDeReserva {
  workspaceId: string;
  tarefa: Tarefa;
  finalidade: "app" | "avaliacao";
  modelo: ModeloId;
  versaoDoPrompt: string;
  reservaNano: number;
  limites: { globalNano: number; diarioNano: number; porSessao: number };
  agora: Date;
}

class Recusa extends Error {
  constructor(readonly motivo: MotivoDeRecusa) {
    super(motivo);
  }
}

const GLOBAL = "global";

// A atualização condicional trava a linha única: reservas concorrentes são serializadas, então
// duas chamadas simultâneas nunca somam acima do teto. Recusas desfazem a própria reserva.
export async function reservarCusto(
  banco: Banco,
  p: PedidoDeReserva,
): Promise<{ ok: true; id: string } | { ok: false; motivo: MotivoDeRecusa }> {
  try {
    return await banco.transaction(async (tx) => {
      await tx.insert(aiBudget).values({ id: GLOBAL }).onConflictDoNothing();
      const [linha] = await tx
        .update(aiBudget)
        .set({ committedNano: sql`${aiBudget.committedNano} + ${p.reservaNano}`, updatedAt: p.agora })
        .where(and(eq(aiBudget.id, GLOBAL), sql`${aiBudget.committedNano} + ${p.reservaNano} <= ${p.limites.globalNano}`))
        .returning({ id: aiBudget.id });
      if (!linha) throw new Recusa("limite_global");

      const [sessao] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(aiCalls)
        .where(and(eq(aiCalls.workspaceId, p.workspaceId), eq(aiCalls.task, p.tarefa), eq(aiCalls.purpose, p.finalidade)));
      if (p.finalidade === "app" && (sessao?.n ?? 0) >= p.limites.porSessao) throw new Recusa("limite_sessao");

      if (p.finalidade === "app") {
        const inicioDoDia = inicioDoHorario(dataLocal(p.agora), "00:00");
        const [dia] = await tx
          .select({ total: sql<number>`coalesce(sum(coalesce(${aiCalls.actualNano}, ${aiCalls.reservedNano})), 0)::float8` })
          .from(aiCalls)
          .where(and(eq(aiCalls.purpose, "app"), gte(aiCalls.createdAt, inicioDoDia)));
        if ((dia?.total ?? 0) + p.reservaNano > p.limites.diarioNano) throw new Recusa("limite_diario");
      }

      const [chamada] = await tx
        .insert(aiCalls)
        .values({
          workspaceId: p.workspaceId,
          task: p.tarefa,
          purpose: p.finalidade,
          model: p.modelo,
          promptVersion: p.versaoDoPrompt,
          status: "reserved",
          reservedNano: p.reservaNano,
          createdAt: p.agora,
        })
        .returning({ id: aiCalls.id });
      return { ok: true as const, id: chamada!.id };
    });
  } catch (erro) {
    if (erro instanceof Recusa) return { ok: false, motivo: erro.motivo };
    throw erro;
  }
}

export interface Conclusao {
  status: "ok" | "rejected" | "failed" | "unknown";
  motivo?: string;
  entradaTokens?: number;
  saidaTokens?: number;
  /**
   * Custo efetivo conhecido, em nanodólares. Ausente quando o consumo não pôde ser confirmado:
   * nesse caso o pior caso reservado continua contado, e o gasto nunca é subestimado.
   */
  custoNano?: number;
  latenciaMs?: number;
  agora: Date;
}

// Troca a reserva (pior caso) pelo custo efetivo. Idempotente: só a primeira conclusão atua.
export async function concluirChamada(banco: Banco, id: string, c: Conclusao): Promise<void> {
  await banco.transaction(async (tx) => {
    const [antes] = await tx
      .update(aiCalls)
      .set({
        status: c.status,
        reason: c.motivo ?? null,
        inputTokens: c.entradaTokens ?? null,
        outputTokens: c.saidaTokens ?? null,
        actualNano: c.custoNano ?? null,
        latencyMs: c.latenciaMs ?? null,
        finishedAt: c.agora,
      })
      .where(and(eq(aiCalls.id, id), eq(aiCalls.status, "reserved")))
      .returning({ reservado: aiCalls.reservedNano });
    if (!antes || c.custoNano === undefined) return;
    await tx
      .update(aiBudget)
      .set({ committedNano: sql`greatest(0, ${aiBudget.committedNano} - ${antes.reservado} + ${c.custoNano})`, updatedAt: c.agora })
      .where(eq(aiBudget.id, GLOBAL));
  });
}

// Rejeição semântica depois de uma resposta válida: o custo continua o efetivo, só o status muda.
export async function rejeitarChamada(banco: Banco, id: string, motivo: string): Promise<void> {
  await banco
    .update(aiCalls)
    .set({ status: "rejected", reason: motivo })
    .where(and(eq(aiCalls.id, id), eq(aiCalls.status, "ok")));
}

export async function gastoTotalNano(banco: Banco): Promise<number> {
  const [linha] = await banco.select({ n: aiBudget.committedNano }).from(aiBudget).where(eq(aiBudget.id, GLOBAL));
  return linha?.n ?? 0;
}
