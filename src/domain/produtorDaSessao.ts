// Produtor de experiências cadastrado na sessão (Incremento 5). Reaproveita a tabela `producers`:
// a base sintética tem workspace_id nulo e é somente leitura; o produtor da sessão tem o id da sessão.
import { randomUUID } from "node:crypto";
import { eq, isNull, or, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { producers } from "@/db/schema";
import { BAIRROS } from "./filtros";
import type { Produtor } from "./produtores";
import type { Sessao } from "./sessoes";
import { CAPACIDADE_MAXIMA } from "./simulador";
import { ATIVIDADES, ehPeriodo } from "./vocabulario";

// Toda leitura de produtores passa por este filtro: base global ou o produtor desta sessão.
export const produtorVisivel = (sessao: Sessao) =>
  or(isNull(producers.workspaceId), eq(producers.workspaceId, sessao.workspaceId));

export interface PerfilDoProdutor {
  nome: string;
  descricao: string;
  atividades: string[];
  regioes: string[];
  diasDaSemana: number[];
  periodos: string[];
  duracaoMin: number;
  minimo: number;
  maximo: number;
  cacheCents: number;
  custoVariavelCents: number;
  fornecemMateriais: boolean;
  infraestrutura: string[];
  recebePropostas: boolean;
}

export type ErroDePerfil =
  | "nome"
  | "atividades"
  | "regioes"
  | "agenda"
  | "duracao"
  | "participantes"
  | "valores"
  | "infraestrutura";

const inteiro = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const tamanho = (t: string, min: number, max: number) => t.trim().length >= min && t.trim().length <= max;
const unicos = <T,>(xs: T[]) => [...new Set(xs)];

// Janelas de experiência duram 2 horas; a atividade precisa caber nelas.
export const DURACAO_MAXIMA_EM_MINUTOS = 120;
export const VALOR_MAXIMO_EM_CENTAVOS = 5_000_000;

export function validarPerfil(p: PerfilDoProdutor): { ok: true; perfil: PerfilDoProdutor } | { ok: false; erro: ErroDePerfil } {
  const atividades = unicos(p.atividades);
  const regioes = unicos(p.regioes);
  const dias = unicos(p.diasDaSemana);
  const periodos = unicos(p.periodos);
  const infraestrutura = unicos(p.infraestrutura.map((i) => i.trim()).filter(Boolean));
  if (!tamanho(p.nome, 3, 60)) return { ok: false, erro: "nome" };
  if (p.descricao.trim().length > 300) return { ok: false, erro: "nome" };
  if (atividades.length < 1 || !atividades.every((a) => ATIVIDADES.includes(a))) return { ok: false, erro: "atividades" };
  if (regioes.length < 1 || !regioes.every((r) => BAIRROS.includes(r))) return { ok: false, erro: "regioes" };
  if (dias.length < 1 || !dias.every((d) => inteiro(d, 0, 6)) || periodos.length < 1 || !periodos.every(ehPeriodo))
    return { ok: false, erro: "agenda" };
  if (!inteiro(p.duracaoMin, 30, DURACAO_MAXIMA_EM_MINUTOS)) return { ok: false, erro: "duracao" };
  if (!inteiro(p.maximo, 1, CAPACIDADE_MAXIMA) || !inteiro(p.minimo, 1, p.maximo)) return { ok: false, erro: "participantes" };
  if (!inteiro(p.cacheCents, 0, VALOR_MAXIMO_EM_CENTAVOS) || !inteiro(p.custoVariavelCents, 0, VALOR_MAXIMO_EM_CENTAVOS))
    return { ok: false, erro: "valores" };
  if (infraestrutura.length > 8 || !infraestrutura.every((i) => tamanho(i, 2, 60))) return { ok: false, erro: "infraestrutura" };
  return {
    ok: true,
    perfil: {
      ...p,
      nome: p.nome.trim(),
      descricao: p.descricao.trim(),
      atividades,
      regioes,
      diasDaSemana: dias.sort((a, b) => a - b),
      periodos,
      infraestrutura,
    },
  };
}

export async function produtorDaSessao(banco: Banco, sessao: Sessao) {
  const [linha] = await banco.select().from(producers).where(eq(producers.workspaceId, sessao.workspaceId));
  return linha ?? null;
}

// Um produtor por sessão (índice único parcial). Salvar de novo atualiza o mesmo registro.
export async function salvarPerfil(
  banco: Banco,
  sessao: Sessao,
  entrada: PerfilDoProdutor,
  agora: Date,
): Promise<{ ok: true; produtor: Produtor & { slug: string; id: string } } | { ok: false; erro: ErroDePerfil }> {
  const v = validarPerfil(entrada);
  if (!v.ok) return v;
  const p = v.perfil;
  const valores = {
    name: p.nome,
    description: p.descricao || null,
    activities: p.atividades,
    regions: p.regioes,
    weekdays: p.diasDaSemana,
    periods: p.periodos,
    durationMin: p.duracaoMin,
    capacityMin: p.minimo,
    capacityMax: p.maximo,
    feeCents: p.cacheCents,
    materialCostCents: p.custoVariavelCents,
    suppliesMaterials: p.fornecemMateriais,
    infrastructure: p.infraestrutura,
    acceptsProposals: p.recebePropostas,
    synthetic: true,
    updatedAt: agora,
  };
  const [gravado] = await banco
    .insert(producers)
    .values({ id: randomUUID(), slug: `sessao-${sessao.workspaceId.slice(0, 8)}`, workspaceId: sessao.workspaceId, ...valores })
    .onConflictDoUpdate({
      target: producers.workspaceId,
      targetWhere: sql`${producers.workspaceId} is not null`,
      set: valores,
    })
    .returning();
  return { ok: true, produtor: gravado! };
}
