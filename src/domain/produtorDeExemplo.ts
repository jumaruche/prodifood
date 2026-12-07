// Produtor de exemplo da sessão: só para a demonstração ter dados nas telas do produtor (convites, aguardando
// aprovação, eventos e agenda). Usa as mesmas funções e regras do uso normal (perfil, detecção, resposta,
// aprovação do restaurante e confirmação do produtor); nada é gravado fora da sessão e não há IA nem custo.
import { and, eq } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { experienceProposals, producerInvitations } from "@/db/schema";
import { confirmarDefinitivo, decidirProposta, identificarOportunidades, responderConvite, type Termos } from "./orquestracao";
import { produtorDaSessao, salvarPerfil, type PerfilDoProdutor } from "./produtorDaSessao";
import type { Sessao } from "./sessoes";

export const PERFIL_DE_EXEMPLO: PerfilDoProdutor = {
  nome: "Ateliê Argila Viva (exemplo)",
  descricao: "Produtor fictício, criado para a demonstração.",
  atividades: ["Cerâmica", "Pintura", "Massas", "Cafés", "Jogos de tabuleiro"],
  regioes: ["Pinheiros", "Vila Madalena", "Vila Mariana", "Moema", "Itaim Bibi", "Santana"],
  diasDaSemana: [1, 2, 3, 4, 5, 6],
  periodos: ["manha", "tarde", "noite"],
  duracaoMin: 90,
  minimo: 6,
  maximo: 20,
  // Valores baixos fazem este produtor ser o escolhido (menor mínimo econômico) em várias oportunidades.
  cacheCents: 20000,
  custoVariavelCents: 1000,
  fornecemMateriais: true,
  infraestrutura: ["Mesa grande", "Pia por perto"],
  recebePropostas: true,
};

export interface ResultadoDoExemplo {
  convitesNovos: number;
  aguardandoRestaurante: number;
  aguardandoConfirmacao: number;
  publicados: number;
}

// Rodadas de detecção (cada uma cria no máximo 3 convites) até haver convites suficientes para os quatro estados.
const RODADAS = 4;
const CONVITES_DESEJADOS = 6;

export async function carregarProdutorDeExemplo(
  banco: Banco,
  sessao: Sessao,
  agora: Date,
): Promise<{ ok: true; resultado: ResultadoDoExemplo } | { ok: false; erro: "ja_tem_perfil" | "perfil" | "sem_convites" }> {
  if (await produtorDaSessao(banco, sessao)) return { ok: false, erro: "ja_tem_perfil" };
  const salvo = await salvarPerfil(banco, sessao, PERFIL_DE_EXEMPLO, agora);
  if (!salvo.ok) return { ok: false, erro: "perfil" };
  const produtorId = salvo.produtor.id;

  const convitesDoProdutor = async () =>
    (
      await banco
        .select()
        .from(producerInvitations)
        .where(and(eq(producerInvitations.workspaceId, sessao.workspaceId), eq(producerInvitations.producerId, produtorId)))
    ).filter((c) => c.status === "enviado" || c.status === "visto");

  for (let i = 0; i < RODADAS; i++) {
    await identificarOportunidades(banco, sessao, agora);
    if ((await convitesDoProdutor()).length >= CONVITES_DESEJADOS) break;
  }
  const convites = (await convitesDoProdutor()).sort((a, b) =>
    `${(a.terms as Termos).data}${(a.terms as Termos).janelaInicio}`.localeCompare(`${(b.terms as Termos).data}${(b.terms as Termos).janelaInicio}`),
  );
  if (convites.length === 0) return { ok: false, erro: "sem_convites" };

  const resultado: ResultadoDoExemplo = { convitesNovos: 0, aguardandoRestaurante: 0, aguardandoConfirmacao: 0, publicados: 0 };
  // Os convites de datas mais próximas viram os estados mais avançados; os demais ficam como novos.
  // Estados: 0 publicado, 1 aguardando minha confirmação, 2 aguardando o restaurante, o resto novo.
  for (const [indice, convite] of convites.entries()) {
    if (indice > 2) {
      resultado.convitesNovos++;
      continue;
    }
    const r = await responderConvite(banco, sessao, convite.id, { acao: "interesse" }, "produtor", agora);
    if (!r.ok || !r.propostaId) {
      resultado.convitesNovos++;
      continue;
    }
    if (indice === 2) {
      resultado.aguardandoRestaurante++;
      continue;
    }
    const aprovada = await decidirProposta(banco, sessao, r.propostaId, { acao: "aprovar" }, agora);
    if (!aprovada.ok) {
      resultado.aguardandoRestaurante++;
      continue;
    }
    if (indice === 1) {
      resultado.aguardandoConfirmacao++;
      continue;
    }
    const [proposta] = await banco.select().from(experienceProposals).where(eq(experienceProposals.id, r.propostaId));
    const publicada = proposta
      ? await confirmarDefinitivo(banco, sessao, r.propostaId, { versaoVista: proposta.termsVersion, como: "produtor" }, agora)
      : null;
    if (publicada?.ok) resultado.publicados++;
    else resultado.aguardandoConfirmacao++;
  }
  return { ok: true, resultado };
}
