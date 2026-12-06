// Orquestração do Incremento 5: oportunidade -> convite ao produtor -> proposta ao restaurante ->
// confirmação do produtor -> publicação. Regras e transições aqui; a IA só escreve texto (src/ia).
// Toda transição é um UPDATE condicional ao estado esperado: repetir ou correr em paralelo não duplica nada.
import { and, asc, eq, inArray, lt, notInArray, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { experienceProposals, interests, producerInvitations, producers, restaurants } from "@/db/schema";
import { bloquearSessao } from "./capacidade";
import { PRAZO_PADRAO_EM_HORAS } from "./eventos";
import { publicarExperiencia, type PedidoDePublicacao } from "./experiencias";
import { dataLocal, diaDaSemana, inicioDoHorario } from "./horarios";
import { janelaPorInicio, JANELAS } from "./janelas";
import { carregarPainel } from "./painel";
import type { AvaliacaoDoProdutor, Produtor } from "./produtores";
import { produtorDaSessao } from "./produtorDaSessao";
import { entradaSugerida, gerarPropostaPorModelo, type Oportunidade, type Proposta } from "./propostas";
import type { Sessao } from "./sessoes";
import { simular, type EntradaSimulacao } from "./simulador";
import { criarNotificacao } from "./notificacoes";
import { DIAS_DA_SEMANA, PERIODOS, type Periodo } from "./vocabulario";

export const VALIDADE_DO_CONVITE_EM_HORAS = 48;
export const MAX_CONVITES_POR_EXECUCAO = 3;
export const ESTADOS_ATIVOS_DO_CONVITE = ["enviado", "visto", "interessado", "ajuste_solicitado"] as const;
export const ESTADOS_ENCERRADOS_DA_PROPOSTA = ["recusada_pelo_restaurante", "recusada_pelo_produtor", "expirada"] as const;

export interface Termos {
  restauranteSlug: string;
  restaurante: string;
  bairro: string;
  atividade: string;
  categoria: string;
  data: string;
  janelaInicio: string;
  janelaFim: string;
  minimo: number;
  prazoHoras: number;
  // Fonte de todos os cálculos: preço, capacidade, cachê, custo variável (materiais) e taxa.
  entrada: EntradaSimulacao;
  produtor: { slug: string; nome: string; fornecemMateriais: boolean; infraestrutura: string[] };
  demanda: { interesses: number; potencial: number; medianaCents: number };
  ociosidade: { ocupacaoHabitualPct: number; vagasLivres: number };
}

export const chaveDaOportunidade = (restauranteSlug: string, atividade: string) => `${restauranteSlug}|${atividade}`;

export const remuneracaoDoProdutor = (t: Pick<Termos, "entrada" | "produtor" | "minimo">, participantes: number) =>
  t.entrada.cacheCents + (t.produtor.fornecemMateriais ? t.entrada.materiaisCents * participantes : 0);

export interface ExplicacaoDoConvite {
  escolhido: { regras: { ok: boolean; texto: string }[]; sessao: boolean };
  descartados: { produtor: string; motivo: string }[];
  propostaModelo: Proposta;
}

// ---------- Detecção e convites ----------

const ordenarComPrioridadeDaSessao = (lista: AvaliacaoDoProdutor[]) =>
  [...lista].sort((a, b) => Number(Boolean(b.produtor.workspaceId)) - Number(Boolean(a.produtor.workspaceId)));

// Janelas já comprometidas do produtor por convites ativos ou propostas vivas (evita dupla reserva antes da publicação).
async function compromissosDosProdutores(banco: Banco, sessao: Sessao) {
  const convites = await banco
    .select({ produtor: producerInvitations.producerId, terms: producerInvitations.terms })
    .from(producerInvitations)
    .where(
      and(eq(producerInvitations.workspaceId, sessao.workspaceId), inArray(producerInvitations.status, [...ESTADOS_ATIVOS_DO_CONVITE])),
    );
  const propostas = await banco
    .select({ produtor: experienceProposals.producerId, terms: experienceProposals.terms })
    .from(experienceProposals)
    .where(
      and(
        eq(experienceProposals.workspaceId, sessao.workspaceId),
        notInArray(experienceProposals.status, [...ESTADOS_ENCERRADOS_DA_PROPOSTA, "publicada"]),
      ),
    );
  return new Set([...convites, ...propostas].map((c) => `${c.produtor}|${(c.terms as Termos).data}|${(c.terms as Termos).janelaInicio}`));
}

async function produtoresJaConvidados(banco: Banco, sessao: Sessao, chave: string) {
  const linhas = await banco
    .select({ id: producerInvitations.producerId })
    .from(producerInvitations)
    .where(and(eq(producerInvitations.workspaceId, sessao.workspaceId), eq(producerInvitations.opportunityKey, chave)));
  return new Set(linhas.map((l) => l.id));
}

// Uma oportunidade com proposta recusada pelo restaurante, ou com proposta ainda viva, não gera novos convites.
async function oportunidadeFechada(banco: Banco, sessao: Sessao, chave: string) {
  const [linha] = await banco
    .select({ status: experienceProposals.status })
    .from(experienceProposals)
    .where(
      and(
        eq(experienceProposals.workspaceId, sessao.workspaceId),
        eq(experienceProposals.opportunityKey, chave),
        notInArray(experienceProposals.status, ["recusada_pelo_produtor", "expirada"]),
      ),
    )
    .limit(1);
  return Boolean(linha);
}

export interface ResultadoDaDeteccao {
  convitesCriados: number;
  analisadas: number;
}

// Função determinística e idempotente. Dispara por eventos (interesse, perfil do produtor, resposta de convite)
// e pelo botão "Rodar radar de oportunidades". Não há processo em segundo plano.
export async function identificarOportunidades(
  banco: Banco,
  sessao: Sessao,
  agora: Date,
  opcoes: { restaurantes?: string[] } = {},
): Promise<ResultadoDaDeteccao> {
  await expirarPendencias(banco, sessao, agora);
  const meu = await produtorDaSessao(banco, sessao);
  const meusInteresses = await banco.select().from(interests).where(eq(interests.workspaceId, sessao.workspaceId));
  const atividadesDeInteresse = new Set(meusInteresses.map((i) => `${i.region}|${i.activity}`));
  const bairros = new Set([...meusInteresses.map((i) => i.region), ...(meu?.acceptsProposals === false ? [] : (meu?.regions ?? []))]);
  const todos = await banco.select({ slug: restaurants.slug, bairro: restaurants.neighborhood }).from(restaurants).orderBy(asc(restaurants.name));
  const alvo = todos.filter((r) => (opcoes.restaurantes ? opcoes.restaurantes.includes(r.slug) : bairros.has(r.bairro)));

  let criados = 0;
  let analisadas = 0;
  for (const casa of alvo) {
    if (criados >= MAX_CONVITES_POR_EXECUCAO) break;
    const painel = await carregarPainel(banco, sessao, casa.slug, agora);
    for (const op of painel.oportunidades) {
      if (criados >= MAX_CONVITES_POR_EXECUCAO) break;
      if (op.viabilidade === "em_cartaz" || op.viabilidade === "sem_espaco" || op.viabilidade === "sem_produtor") continue;
      // Só oportunidades ligadas ao que esta sessão pediu ou oferece.
      const doConsumidor = atividadesDeInteresse.has(`${painel.restaurante.neighborhood}|${op.demanda.atividade}`);
      const doProdutor = Boolean(
        meu && meu.acceptsProposals !== false && meu.activities.includes(op.demanda.atividade) && meu.regions.includes(painel.restaurante.neighborhood),
      );
      if (!doConsumidor && !doProdutor) continue;
      analisadas += 1;
      const chave = chaveDaOportunidade(painel.restaurante.slug, op.demanda.atividade);
      if (await oportunidadeFechada(banco, sessao, chave)) continue;
      const convidados = await produtoresJaConvidados(banco, sessao, chave);
      const comprometidos = await compromissosDosProdutores(banco, sessao);
      const janela = op.sugestao.janela;
      const ocupados = painel.janelaEm(op.sugestao.data, janela).produtoresOcupados;
      const vagasLivres = op.disponibilidade.livres;
      if (vagasLivres <= 0) continue;
      const candidatos = ordenarComPrioridadeDaSessao(op.produtores).filter(
        (a) =>
          a.situacao !== "rejeitado" &&
          !convidados.has(a.produtor.id) &&
          !ocupados.has(a.produtor.id) &&
          !comprometidos.has(`${a.produtor.id}|${op.sugestao.data}|${janela.inicio}`),
      );
      for (const candidato of candidatos) {
        const termos = termosDoConvite(painel.restaurante, op, candidato.produtor, vagasLivres);
        if (!termos) continue;
        const ok = await criarConvite(banco, sessao, chave, candidato, termos, op, agora, convidados.size);
        if (ok) criados += 1;
        break;
      }
    }
  }
  return { convitesCriados: criados, analisadas };
}

function termosDoConvite(
  restaurante: { slug: string; name: string; neighborhood: string },
  op: Oportunidade,
  produtor: Produtor,
  vagasLivres: number,
): Termos | null {
  const entrada = entradaSugerida(op.demanda, produtor, vagasLivres);
  const s = simular(entrada);
  if (!s || s.motivoInviavel) return null;
  const minimo = Math.max(s.minimoEconomico!, produtor.capacityMin ?? 0);
  if (minimo > entrada.capacidade) return null;
  const j = op.sugestao.janela;
  return {
    restauranteSlug: restaurante.slug,
    restaurante: restaurante.name,
    bairro: restaurante.neighborhood,
    atividade: op.demanda.atividade,
    categoria: op.demanda.categoria,
    data: op.sugestao.data,
    janelaInicio: j.inicio,
    janelaFim: j.fim,
    minimo,
    prazoHoras: PRAZO_PADRAO_EM_HORAS,
    entrada,
    produtor: {
      slug: produtor.slug,
      nome: produtor.name,
      fornecemMateriais: produtor.suppliesMaterials,
      infraestrutura: produtor.infrastructure ?? [],
    },
    demanda: { interesses: op.demanda.interesses, potencial: op.demanda.potencial, medianaCents: op.demanda.medianaCents },
    ociosidade: { ocupacaoHabitualPct: op.sugestao.ocupacao, vagasLivres },
  };
}

async function criarConvite(
  banco: Banco,
  sessao: Sessao,
  chave: string,
  candidato: AvaliacaoDoProdutor,
  termos: Termos,
  op: Oportunidade,
  agora: Date,
  posicao: number,
): Promise<boolean> {
  const [restaurante] = await banco.select({ id: restaurants.id, nome: restaurants.name, bairro: restaurants.neighborhood }).from(restaurants).where(eq(restaurants.slug, termos.restauranteSlug));
  if (!restaurante) return false;
  const explicacao: ExplicacaoDoConvite = {
    escolhido: { regras: candidato.regras, sessao: Boolean(candidato.produtor.workspaceId) },
    descartados: op.produtores
      .filter((a) => a.situacao === "rejeitado")
      .map((a) => ({ produtor: a.produtor.name, motivo: a.regras.find((r) => !r.ok)?.texto ?? "Regra não atendida" })),
    propostaModelo: gerarPropostaPorModelo({ name: restaurante.nome, neighborhood: restaurante.bairro }, op, candidato.produtor),
  };
  const criado = await banco.transaction(async (tx) => {
    await bloquearSessao(tx, sessao);
    const [novo] = await tx
      .insert(producerInvitations)
      .values({
        workspaceId: sessao.workspaceId,
        opportunityKey: chave,
        restaurantId: restaurante.id,
        producerId: candidato.produtor.id,
        rank: posicao + 1,
        terms: termos,
        explanation: explicacao,
        status: "enviado",
        createdAt: agora,
        expiresAt: new Date(agora.getTime() + VALIDADE_DO_CONVITE_EM_HORAS * 3_600_000),
      })
      .onConflictDoNothing()
      .returning({ id: producerInvitations.id });
    return novo?.id ?? null;
  });
  if (!criado) return false;
  if (candidato.produtor.workspaceId) {
    await criarNotificacao(banco, sessao, {
      publico: "produtor",
      tipo: "convite",
      chave: `convite:${criado}`,
      titulo: "Novo convite para uma oportunidade",
      texto: `${termos.restaurante} convida para ${termos.atividade.toLowerCase()} em ${termos.bairro}.`,
      link: `/produtor/convites/${criado}`,
      agora,
    });
  }
  return true;
}

// Convites sem resposta dentro da validade expiram (e o próximo produtor é consultado na execução seguinte).
// Devolve os restaurantes cujos convites acabaram de expirar (o próximo produtor deve ser consultado para eles).
export async function expirarPendencias(banco: Banco, sessao: Sessao, agora: Date): Promise<string[]> {
  const expirados = await banco
    .update(producerInvitations)
    .set({ status: "expirado", respondedAt: agora })
    .where(
      and(
        eq(producerInvitations.workspaceId, sessao.workspaceId),
        inArray(producerInvitations.status, ["enviado", "visto"]),
        lt(producerInvitations.expiresAt, agora),
      ),
    )
    .returning({ terms: producerInvitations.terms });
  // Proposta cuja data já passou deixa de ser publicável.
  await banco
    .update(experienceProposals)
    .set({ status: "expirada", updatedAt: agora })
    .where(
      and(
        eq(experienceProposals.workspaceId, sessao.workspaceId),
        inArray(experienceProposals.status, ["aguardando_restaurante", "reaprovacao_do_produtor", "aguardando_produtor", "bloqueada"]),
        sql`${experienceProposals.terms}->>'data' < ${dataLocal(agora)}`,
      ),
    );
  return [...new Set(expirados.map((e) => (e.terms as Termos).restauranteSlug))];
}

// Expira o que venceu e, se algum convite venceu, já procura o próximo produtor compatível para aquela oportunidade.
export async function expirarEReavaliar(banco: Banco, sessao: Sessao, agora: Date) {
  const casas = await expirarPendencias(banco, sessao, agora);
  if (casas.length) await identificarOportunidades(banco, sessao, agora, { restaurantes: casas });
}

// ---------- Resposta do produtor ----------

export type RespostaDoProdutor =
  | { acao: "interesse" }
  | { acao: "recusar" }
  | { acao: "ajuste"; campo: "cache" | "minimo"; valor: number; mensagem: string };

export type ResultadoDeResposta =
  | { ok: true; propostaId?: string }
  | { ok: false; erro: "nao_encontrado" | "ja_respondido" | "expirado" | "dados_invalidos" | "sem_permissao" };

export async function marcarConviteComoVisto(banco: Banco, sessao: Sessao, id: string, agora: Date) {
  await banco
    .update(producerInvitations)
    .set({ status: "visto", viewedAt: agora })
    .where(and(eq(producerInvitations.id, id), eq(producerInvitations.workspaceId, sessao.workspaceId), eq(producerInvitations.status, "enviado")));
}

// `como`: "produtor" = o dono do perfil da sessão; "simulacao" = restaurante simulando um produtor da base sintética.
export async function responderConvite(
  banco: Banco,
  sessao: Sessao,
  id: string,
  resposta: RespostaDoProdutor,
  como: "produtor" | "simulacao",
  agora: Date,
): Promise<ResultadoDeResposta> {
  const [convite] = await banco
    .select({ c: producerInvitations, p: producers })
    .from(producerInvitations)
    .innerJoin(producers, eq(producers.id, producerInvitations.producerId))
    .where(and(eq(producerInvitations.id, id), eq(producerInvitations.workspaceId, sessao.workspaceId)));
  if (!convite) return { ok: false, erro: "nao_encontrado" };
  const daSessao = convite.p.workspaceId === sessao.workspaceId;
  if ((como === "produtor" && !daSessao) || (como === "simulacao" && convite.p.workspaceId !== null))
    return { ok: false, erro: "sem_permissao" };
  if (!["enviado", "visto"].includes(convite.c.status)) return { ok: false, erro: "ja_respondido" };
  if (convite.c.expiresAt < agora) {
    await expirarEReavaliar(banco, sessao, agora);
    return { ok: false, erro: "expirado" };
  }
  const esperado = ["enviado", "visto"];
  const termos = convite.c.terms as Termos;

  if (resposta.acao === "recusar") {
    const [r] = await banco
      .update(producerInvitations)
      .set({ status: "recusado", respondedAt: agora, response: { acao: "recusar", como } })
      .where(and(eq(producerInvitations.id, id), inArray(producerInvitations.status, esperado)))
      .returning({ id: producerInvitations.id });
    if (!r) return { ok: false, erro: "ja_respondido" };
    await identificarOportunidades(banco, sessao, agora, { restaurantes: [termos.restauranteSlug] });
    return { ok: true };
  }

  if (resposta.acao === "ajuste") {
    const valorOk =
      Number.isInteger(resposta.valor) &&
      resposta.valor >= (resposta.campo === "cache" ? 0 : 1) &&
      resposta.valor <= (resposta.campo === "cache" ? 5_000_000 : termos.entrada.capacidade);
    if (!valorOk || resposta.mensagem.length > 300) return { ok: false, erro: "dados_invalidos" };
    const [r] = await banco
      .update(producerInvitations)
      .set({
        status: "ajuste_solicitado",
        respondedAt: agora,
        response: { acao: "ajuste", campo: resposta.campo, valor: resposta.valor, mensagem: resposta.mensagem.trim(), como },
      })
      .where(and(eq(producerInvitations.id, id), inArray(producerInvitations.status, esperado)))
      .returning({ id: producerInvitations.id });
    return r ? { ok: true } : { ok: false, erro: "ja_respondido" };
  }

  // Interesse: grava disponibilidade e termos aceitos e cria a proposta (única por convite e por oportunidade).
  const explicacao = convite.c.explanation as ExplicacaoDoConvite;
  const simulacao = simular(termos.entrada);
  if (!simulacao) return { ok: false, erro: "dados_invalidos" };
  const propostaId = await banco.transaction(async (tx) => {
    await bloquearSessao(tx, sessao);
    const [r] = await tx
      .update(producerInvitations)
      .set({ status: "interessado", respondedAt: agora, response: { acao: "interesse", como, termosAceitos: termos } })
      .where(and(eq(producerInvitations.id, id), inArray(producerInvitations.status, esperado)))
      .returning({ id: producerInvitations.id });
    if (!r) return null;
    const [nova] = await tx
      .insert(experienceProposals)
      .values({
        workspaceId: sessao.workspaceId,
        invitationId: id,
        opportunityKey: convite.c.opportunityKey,
        restaurantId: convite.c.restaurantId,
        producerId: convite.c.producerId,
        terms: termos,
        termsVersion: 1,
        financial: { entrada: termos.entrada, resultado: simulacao },
        content: explicacao.propostaModelo,
        status: "aguardando_restaurante",
        createdAt: agora,
        updatedAt: agora,
      })
      .onConflictDoNothing()
      .returning({ id: experienceProposals.id });
    return nova?.id ?? null;
  });
  if (!propostaId) return { ok: false, erro: "ja_respondido" };
  await criarNotificacao(banco, sessao, {
    publico: "restaurante",
    tipo: "proposta",
    chave: `proposta:${propostaId}:nova`,
    titulo: "Nova proposta recebida",
    texto: `${termos.produtor.nome} tem interesse em ${termos.atividade.toLowerCase()} em ${termos.restaurante}.`,
    link: `/parceiro/propostas/${propostaId}?casa=${termos.restauranteSlug}`,
    agora,
  });
  return { ok: true, propostaId };
}

// O restaurante decide o pedido de ajuste do produtor: aceitar atualiza os termos e devolve o convite ao produtor;
// recusar encerra este convite e o sistema consulta o próximo produtor compatível.
export async function decidirAjusteDoProdutor(
  banco: Banco,
  sessao: Sessao,
  id: string,
  aceitar: boolean,
  agora: Date,
): Promise<{ ok: true } | { ok: false; erro: "nao_encontrado" | "ja_respondido" | "dados_invalidos" }> {
  const [c] = await banco
    .select()
    .from(producerInvitations)
    .where(and(eq(producerInvitations.id, id), eq(producerInvitations.workspaceId, sessao.workspaceId)));
  if (!c) return { ok: false, erro: "nao_encontrado" };
  if (c.status !== "ajuste_solicitado") return { ok: false, erro: "ja_respondido" };
  const pedido = c.response as { campo: "cache" | "minimo"; valor: number } | null;
  const termos = c.terms as Termos;
  if (!aceitar || !pedido) {
    const [r] = await banco
      .update(producerInvitations)
      .set({ status: "recusado", respondedAt: agora })
      .where(and(eq(producerInvitations.id, id), eq(producerInvitations.status, "ajuste_solicitado")))
      .returning({ id: producerInvitations.id });
    if (!r) return { ok: false, erro: "ja_respondido" };
    await identificarOportunidades(banco, sessao, agora, { restaurantes: [termos.restauranteSlug] });
    return { ok: true };
  }
  const entrada = { ...termos.entrada, ...(pedido.campo === "cache" ? { cacheCents: pedido.valor } : {}) };
  const s = simular(entrada);
  if (!s || s.motivoInviavel) return { ok: false, erro: "dados_invalidos" };
  const minimo = Math.max(s.minimoEconomico!, pedido.campo === "minimo" ? pedido.valor : termos.minimo);
  if (minimo > entrada.capacidade) return { ok: false, erro: "dados_invalidos" };
  const novos: Termos = { ...termos, entrada, minimo };
  const [r] = await banco
    .update(producerInvitations)
    .set({ status: "enviado", terms: novos, response: null, respondedAt: null, expiresAt: new Date(agora.getTime() + VALIDADE_DO_CONVITE_EM_HORAS * 3_600_000) })
    .where(and(eq(producerInvitations.id, id), eq(producerInvitations.status, "ajuste_solicitado")))
    .returning({ id: producerInvitations.id });
  return r ? { ok: true } : { ok: false, erro: "ja_respondido" };
}

// ---------- Decisão do restaurante ----------

export type DecisaoDoRestaurante =
  | { acao: "aprovar" }
  | { acao: "recusar" }
  | { acao: "ajustar"; precoCents: number; minimo: number; capacidade: number };

export type ErroDeDecisao = "nao_encontrada" | "estado_invalido" | "dados_invalidos" | "inviavel";

// Termos que afetam o produtor: mudar qualquer um deles exige nova aprovação dele.
export const afetaOProdutor = (a: Termos, b: Termos) =>
  a.minimo !== b.minimo ||
  a.entrada.capacidade !== b.entrada.capacidade ||
  a.entrada.cacheCents !== b.entrada.cacheCents ||
  a.entrada.materiaisCents !== b.entrada.materiaisCents ||
  a.data !== b.data ||
  a.janelaInicio !== b.janelaInicio ||
  a.produtor.fornecemMateriais !== b.produtor.fornecemMateriais;

export async function decidirProposta(
  banco: Banco,
  sessao: Sessao,
  id: string,
  decisao: DecisaoDoRestaurante,
  agora: Date,
): Promise<{ ok: true; estado: string } | { ok: false; erro: ErroDeDecisao }> {
  return banco.transaction(async (tx) => {
    await bloquearSessao(tx, sessao);
    const [p] = await tx
      .select({ p: experienceProposals, produtor: producers })
      .from(experienceProposals)
      .innerJoin(producers, eq(producers.id, experienceProposals.producerId))
      .where(and(eq(experienceProposals.id, id), eq(experienceProposals.workspaceId, sessao.workspaceId)));
    if (!p) return { ok: false, erro: "nao_encontrada" } as const;
    if (p.p.status !== "aguardando_restaurante") return { ok: false, erro: "estado_invalido" } as const;
    const termos = p.p.terms as Termos;

    const mudar = async (status: string, extra: Partial<typeof experienceProposals.$inferInsert> = {}) => {
      const [r] = await tx
        .update(experienceProposals)
        .set({ status, updatedAt: agora, ...extra })
        .where(and(eq(experienceProposals.id, id), eq(experienceProposals.status, "aguardando_restaurante")))
        .returning({ id: experienceProposals.id });
      return r ? ({ ok: true, estado: status } as const) : ({ ok: false, erro: "estado_invalido" } as const);
    };

    if (decisao.acao === "recusar") {
      await tx.update(producerInvitations).set({ status: "substituido" }).where(eq(producerInvitations.id, p.p.invitationId));
      return mudar("recusada_pelo_restaurante");
    }
    if (decisao.acao === "aprovar") {
      const r = await mudar("aguardando_produtor");
      if (r.ok) await notificarProdutor(tx, sessao, p.p.id, termos, p.produtor.workspaceId !== null, "aprovada", agora);
      return r;
    }

    // Ajuste: preço, mínimo e capacidade. Valida de novo com o simulador e com os limites do produtor.
    const { precoCents, minimo, capacidade } = decisao;
    if (![precoCents, minimo, capacidade].every(Number.isInteger) || precoCents <= 0 || capacidade < 1) return { ok: false, erro: "dados_invalidos" } as const;
    if (capacidade > (p.produtor.capacityMax ?? capacidade) || capacidade > termos.ociosidade.vagasLivres) return { ok: false, erro: "inviavel" } as const;
    const entrada = { ...termos.entrada, precoCents, capacidade, participantes: Math.min(termos.entrada.participantes, capacidade) };
    const s = simular(entrada);
    if (!s || s.motivoInviavel || minimo < s.minimoEconomico! || minimo < (p.produtor.capacityMin ?? 0) || minimo > capacidade)
      return { ok: false, erro: "inviavel" } as const;
    const novos: Termos = { ...termos, entrada, minimo };
    const afeta = afetaOProdutor(termos, novos);
    // O texto citava números antigos: volta ao texto por regras (a IA só roda de novo por pedido explícito).
    const explicacao = (await tx.select({ e: producerInvitations.explanation }).from(producerInvitations).where(eq(producerInvitations.id, p.p.invitationId)))[0]?.e as ExplicacaoDoConvite | undefined;
    const alterado = precoCents !== termos.entrada.precoCents || afeta;
    const r = await mudar(afeta ? "reaprovacao_do_produtor" : "aguardando_produtor", {
      terms: novos,
      termsVersion: afeta ? p.p.termsVersion + 1 : p.p.termsVersion,
      financial: { entrada, resultado: s },
      ...(alterado && explicacao ? { content: explicacao.propostaModelo, aiProposalId: null } : {}),
    });
    if (r.ok) await notificarProdutor(tx, sessao, p.p.id, novos, p.produtor.workspaceId !== null, afeta ? "reaprovacao" : "aprovada", agora);
    return r;
  });
}

type Leitor = Pick<Banco, "insert">;
async function notificarProdutor(
  tx: Leitor,
  sessao: Sessao,
  propostaId: string,
  termos: Termos,
  produtorDaSessao: boolean,
  tipo: "aprovada" | "reaprovacao",
  agora: Date,
) {
  if (!produtorDaSessao) return;
  await criarNotificacao(tx, sessao, {
    publico: "produtor",
    tipo: "proposta",
    chave: `proposta:${propostaId}:${tipo}:${agora.getTime()}`,
    titulo: tipo === "aprovada" ? "Proposta aprovada pelo restaurante" : "O restaurante mudou os termos",
    texto:
      tipo === "aprovada"
        ? `${termos.restaurante} aprovou ${termos.atividade.toLowerCase()}. Falta a sua confirmação definitiva.`
        : `${termos.restaurante} alterou mínimo ou capacidade de ${termos.atividade.toLowerCase()}. Confirme os novos termos.`,
    link: `/produtor/aprovacao`,
    agora,
  });
}

// ---------- Confirmação do produtor e publicação ----------

export type ResultadoDaConfirmacao =
  | { ok: true; experienciaId: string }
  | { ok: false; erro: "nao_encontrada" | "estado_invalido" | "sem_permissao" | "termos_mudaram" | "recusado" }
  | { ok: false; erro: "condicoes"; falhas: string[] };

// Confirmação definitiva do produtor. Publica somente depois das duas aprovações e revalida tudo no servidor:
// agenda do produtor (sem choque), capacidade e vagas, condições financeiras e prazos (publicarExperiencia).
export async function confirmarDefinitivo(
  banco: Banco,
  sessao: Sessao,
  id: string,
  opcoes: { versaoVista: number; como: "produtor" | "simulacao"; recusar?: boolean },
  agora: Date,
): Promise<ResultadoDaConfirmacao> {
  const [linha] = await banco
    .select({ p: experienceProposals, produtor: producers })
    .from(experienceProposals)
    .innerJoin(producers, eq(producers.id, experienceProposals.producerId))
    .where(and(eq(experienceProposals.id, id), eq(experienceProposals.workspaceId, sessao.workspaceId)));
  if (!linha) return { ok: false, erro: "nao_encontrada" };
  const daSessao = linha.produtor.workspaceId === sessao.workspaceId;
  if ((opcoes.como === "produtor" && !daSessao) || (opcoes.como === "simulacao" && linha.produtor.workspaceId !== null))
    return { ok: false, erro: "sem_permissao" };
  const { p } = linha;
  if (opcoes.recusar) {
    const [r] = await banco
      .update(experienceProposals)
      .set({ status: "recusada_pelo_produtor", updatedAt: agora })
      .where(and(eq(experienceProposals.id, id), inArray(experienceProposals.status, ["aguardando_produtor", "reaprovacao_do_produtor", "bloqueada"])))
      .returning({ id: experienceProposals.id });
    if (!r) return { ok: false, erro: "estado_invalido" };
    await banco.update(producerInvitations).set({ status: "substituido" }).where(eq(producerInvitations.id, p.invitationId));
    return { ok: false, erro: "recusado" };
  }
  // Uma proposta que o restaurante mudou só vale com a nova confirmação do produtor (versão dos termos).
  if (!["aguardando_produtor", "reaprovacao_do_produtor", "bloqueada"].includes(p.status)) {
    return p.status === "publicada" && p.experienceId
      ? { ok: true, experienciaId: p.experienceId }
      : { ok: false, erro: "estado_invalido" };
  }
  if (opcoes.versaoVista !== p.termsVersion) return { ok: false, erro: "termos_mudaram" };
  // Em reaprovação ainda falta a aprovação comercial do restaurante com os termos novos? Não: o restaurante
  // já decidiu ao alterar; o produtor só precisa confirmar a versão atual.
  const termos = p.terms as Termos;
  const janela = janelaPorInicio(termos.janelaInicio);
  if (!janela) return { ok: false, erro: "estado_invalido" };
  const conteudo = p.content as Proposta;
  const pedido: PedidoDePublicacao = {
    restaurante: termos.restauranteSlug,
    produtor: termos.produtor.slug,
    atividade: termos.atividade,
    titulo: conteudo.titulo,
    descricao: conteudo.descricao,
    incluso: conteudo.incluso,
    data: termos.data,
    janela: termos.janelaInicio,
    entrada: termos.entrada,
    minimo: termos.minimo,
    prazoHoras: termos.prazoHoras,
    // A própria proposta é a chave de idempotência: confirmar duas vezes devolve a mesma experiência.
    chave: p.id,
    apoioIa: p.aiProposalId ?? undefined,
  };
  const r = await publicarExperiencia(banco, sessao, pedido, agora);
  if (!r.ok) {
    const falhas = r.erro === "condicoes" ? r.verificacoes.filter((v) => !v.ok).map((v) => v.texto) : ["Dados da proposta inválidos"];
    await banco
      .update(experienceProposals)
      .set({ status: "bloqueada", blockReason: falhas.join("; "), updatedAt: agora })
      .where(and(eq(experienceProposals.id, id), inArray(experienceProposals.status, ["aguardando_produtor", "reaprovacao_do_produtor", "bloqueada"])));
    return { ok: false, erro: "condicoes", falhas };
  }
  await banco
    .update(experienceProposals)
    .set({ status: "publicada", experienceId: r.id, blockReason: null, updatedAt: agora })
    .where(and(eq(experienceProposals.id, id), inArray(experienceProposals.status, ["aguardando_produtor", "reaprovacao_do_produtor", "bloqueada", "publicada"])));
  await banco.update(producerInvitations).set({ status: "interessado" }).where(eq(producerInvitations.id, p.invitationId));
  return { ok: true, experienciaId: r.id };
}

// ---------- Leitura ----------

export function descreverQuando(t: Pick<Termos, "data" | "janelaInicio" | "janelaFim">) {
  const j = JANELAS.find((x) => x.inicio === t.janelaInicio);
  const dia = DIAS_DA_SEMANA[diaDaSemana(t.data)]!;
  return { dia, periodo: j ? PERIODOS[j.periodo as Periodo].toLowerCase() : "", inicio: inicioDoHorario(t.data, t.janelaInicio) };
}

export const CASA_VALIDA = (slug: string) => /^[a-z0-9-]{3,60}$/i.test(slug);
