// Texto da proposta ao restaurante (Incremento 5), escrito pela mesma IA 2 (proposta@v2) que já existe.
// Chamado só depois de haver produtor interessado. Valores, datas, capacidade e cálculos vêm dos termos
// gravados pelo sistema; a IA não decide nada. Reaproveita o texto já gerado quando a entrada é idêntica.
import { createHash } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { experienceProposals } from "@/db/schema";
import { carregarPainel } from "@/domain/painel";
import type { Termos } from "@/domain/orquestracao";
import type { Sessao } from "@/domain/sessoes";
import { simular } from "@/domain/simulador";
import type { Proposta } from "@/domain/propostas";
import { prepararProposta } from "./contextoDaProposta";
import { carregarPropostaDaIA, gerarPropostaComIA, type EntradaDaProposta } from "./proposta";

export type ResultadoDoTexto = "gerada" | "reaproveitada" | "nao_aplicavel" | string;

const reais = (cents: number) => cents / 100;

export async function gerarTextoDaProposta(
  banco: Banco,
  sessao: Sessao,
  propostaId: string,
  agora: Date,
  ambiente?: Record<string, string | undefined>,
): Promise<ResultadoDoTexto> {
  const [p] = await banco
    .select()
    .from(experienceProposals)
    .where(and(eq(experienceProposals.id, propostaId), eq(experienceProposals.workspaceId, sessao.workspaceId)));
  if (!p || !["aguardando_restaurante", "aguardando_produtor", "reaprovacao_do_produtor"].includes(p.status)) return "nao_aplicavel";
  const termos = p.terms as Termos;
  const painel = await carregarPainel(banco, sessao, termos.restauranteSlug, agora);
  const preparada = prepararProposta(painel, {
    atividade: termos.atividade,
    produtor: termos.produtor.slug,
    data: termos.data,
    inicio: termos.janelaInicio,
  });
  if (!preparada) return "dados_invalidos";

  // A estimativa que a IA enxerga é a dos termos desta proposta (inclusive ajustes do restaurante), não a sugerida.
  const sim = simular(termos.entrada);
  const entrada: EntradaDaProposta = {
    ...preparada.entrada,
    estimativa: {
      precoSugeridoReais: reais(termos.entrada.precoCents),
      participantesEstimados: termos.entrada.participantes,
      capacidade: termos.entrada.capacidade,
      minimoEconomico: sim?.minimoEconomico ?? null,
      contribuicaoEstimadaReais: reais(sim?.contribuicaoCents ?? 0),
    },
  };
  // A chave cobre toda a entrada: mudou qualquer fato, é outro texto; igual, nenhuma chamada nova.
  const chave = createHash("sha256").update(JSON.stringify(entrada)).digest("hex").slice(0, 32);

  let guardada = await carregarPropostaDaIA(banco, sessao.workspaceId, chave);
  let resultado: ResultadoDoTexto = "reaproveitada";
  if (!guardada) {
    const r = await gerarPropostaComIA({ banco, workspaceId: sessao.workspaceId, ambiente, agora: () => agora }, entrada, chave);
    if (r.tipo !== "gerada") return r.motivo;
    guardada = r.guardada;
    resultado = "gerada";
  }
  const conteudo: Proposta = guardada.proposta;
  await banco
    .update(experienceProposals)
    .set({ content: conteudo, aiProposalId: guardada.id, updatedAt: agora })
    .where(
      and(
        eq(experienceProposals.id, propostaId),
        eq(experienceProposals.termsVersion, p.termsVersion),
        inArray(experienceProposals.status, ["aguardando_restaurante", "aguardando_produtor", "reaprovacao_do_produtor"]),
      ),
    );
  return resultado;
}
