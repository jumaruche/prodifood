// Interesse não atendido (DIS-07): só campos estruturados, gravado apenas com confirmação.
import { and, desc, eq, gte } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { demandSignals, interests } from "@/db/schema";
import type { Sinal } from "./demanda";
import { BAIRROS, ORCAMENTOS } from "./filtros";
import { dataLocal, diaDaSemana, ehData, MAX_PESSOAS, somarDias } from "./horarios";
import type { Sessao } from "./sessoes";
import { ATIVIDADES, ehPeriodo, type Periodo } from "./vocabulario";

export const DIAS_PARA_INTERESSE = 60;

export interface PedidoDeInteresse {
  atividade: string;
  regiao: string;
  orcamento: number;
  data: string;
  periodo: string;
  pessoas: number;
  confirmado: boolean;
}

export type InteresseValido = Omit<PedidoDeInteresse, "periodo" | "confirmado"> & { periodo: Periodo };

export type ErroDeInteresse = "dados_invalidos" | "data_invalida" | "sem_confirmacao";

export function validarInteresse(
  p: PedidoDeInteresse,
  agora: Date,
): { ok: true; interesse: InteresseValido } | { ok: false; erro: ErroDeInteresse } {
  if (
    !ATIVIDADES.includes(p.atividade) ||
    !BAIRROS.includes(p.regiao) ||
    !ORCAMENTOS.includes(p.orcamento) ||
    !ehPeriodo(p.periodo) ||
    !Number.isInteger(p.pessoas) ||
    p.pessoas < 1 ||
    p.pessoas > MAX_PESSOAS
  )
    return { ok: false, erro: "dados_invalidos" };
  const hoje = dataLocal(agora);
  if (!ehData(p.data) || p.data < hoje || p.data > somarDias(hoje, DIAS_PARA_INTERESSE))
    return { ok: false, erro: "data_invalida" };
  if (!p.confirmado) return { ok: false, erro: "sem_confirmacao" };
  const { atividade, regiao, orcamento, data, periodo, pessoas } = p;
  return { ok: true, interesse: { atividade, regiao, orcamento, data, periodo, pessoas } };
}

// Interesses com data passada saem da agregação, mas continuam visíveis para quem registrou.
export const interesseVencido = (data: string, agora: Date) => data < dataLocal(agora);

export interface Compativel {
  atividade: string;
  regiao: string;
  precoCents: number;
  livres: number;
  data: string;
}

export function experienciaCompativel(
  i: { atividade: string; regiao: string; orcamentoCents: number; pessoas: number },
  e: Compativel,
): boolean {
  return (
    e.atividade === i.atividade &&
    e.regiao === i.regiao &&
    e.precoCents <= i.orcamentoCents &&
    e.livres >= i.pessoas
  );
}

// Repetir o mesmo pedido devolve o registro existente: a demanda não conta em dobro.
export async function registrarInteresse(
  banco: Banco,
  sessao: Sessao,
  pedido: PedidoDeInteresse,
  agora: Date,
): Promise<{ ok: true; id: string; repetido: boolean } | { ok: false; erro: ErroDeInteresse }> {
  const v = validarInteresse(pedido, agora);
  if (!v.ok) return v;
  const i = v.interesse;
  const valores = {
    workspaceId: sessao.workspaceId,
    consumerId: sessao.consumerId,
    activity: i.atividade,
    region: i.regiao,
    budgetCents: i.orcamento * 100,
    desiredDate: i.data,
    period: i.periodo,
    people: i.pessoas,
  };
  const [novo] = await banco.insert(interests).values(valores).onConflictDoNothing().returning({ id: interests.id });
  if (novo) return { ok: true, id: novo.id, repetido: false };
  const [existente] = await banco
    .select({ id: interests.id })
    .from(interests)
    .where(
      and(
        eq(interests.workspaceId, valores.workspaceId),
        eq(interests.consumerId, valores.consumerId),
        eq(interests.activity, valores.activity),
        eq(interests.region, valores.region),
        eq(interests.desiredDate, valores.desiredDate),
        eq(interests.period, valores.period),
        eq(interests.people, valores.people),
        eq(interests.budgetCents, valores.budgetCents),
      ),
    );
  return { ok: true, id: existente!.id, repetido: true };
}

export function listarInteresses(banco: Banco, sessao: Sessao) {
  return banco
    .select()
    .from(interests)
    .where(and(eq(interests.workspaceId, sessao.workspaceId), eq(interests.consumerId, sessao.consumerId)))
    .orderBy(desc(interests.createdAt));
}

// Base sintética global somada aos interesses válidos desta sessão.
export async function sinaisDaDemanda(banco: Banco, sessao: Sessao, agora: Date): Promise<Sinal[]> {
  const base = await banco.select().from(demandSignals);
  const daSessao = await banco
    .select()
    .from(interests)
    .where(and(eq(interests.workspaceId, sessao.workspaceId), gte(interests.desiredDate, dataLocal(agora))));
  return [
    ...base.map((s) => ({
      perfil: s.profileKey,
      regiao: s.region,
      atividade: s.activity,
      pessoas: s.people,
      orcamentoCents: s.budgetCents,
      diaSemana: s.weekday,
      periodo: s.period as Periodo,
      daSessao: false,
    })),
    ...daSessao.map((i) => ({
      perfil: i.consumerId,
      regiao: i.region,
      atividade: i.activity,
      pessoas: i.people,
      orcamentoCents: i.budgetCents,
      diaSemana: diaDaSemana(i.desiredDate),
      periodo: i.period as Periodo,
      daSessao: true,
    })),
  ];
}
