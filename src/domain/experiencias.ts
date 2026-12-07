// Experiências da sessão: consulta, reservas, gestão pelo restaurante e publicação.
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { aiProposals, experienceBookings, experiences, producers, restaurants } from "@/db/schema";
import {
  alocarNasMesas,
  bloquear,
  bloquearSessao,
  comoEvento,
  encerrar,
  reavaliar,
  SemEspaco,
  sincronizar,
  type Registro,
  type Transacao,
} from "./capacidade";
import { imagemDaExperiencia, modeloPorSlug } from "./catalogoExperiencias";
import {
  avaliarEvento,
  impedimentoDeReserva,
  prazoDeConfirmacao,
  type ImpedimentoDeReserva,
  type SituacaoDoEvento,
} from "./eventos";
import { ehData, inicioDoHorario, MAX_PESSOAS, type RegistroDeHorario } from "./horarios";
import { disponibilidadeNaJanela, janelaPorInicio, limitesDaJanela, sobrepoe, type Janela } from "./janelas";
import type { Produtor } from "./produtores";
import { notificarInteressesAtendidos } from "./notificacoes";
import { produtorVisivel } from "./produtorDaSessao";
import { ehUuid, horariosDoDia } from "./reservas";
import type { Sessao } from "./sessoes";
import type { EntradaSimulacao } from "./simulador";
import { verificarPublicacao, type PropostaParaPublicar, type Verificacao } from "./validacaoDePublicacao";
import { ATIVIDADES, categoriaDa } from "./vocabulario";

export { processarPrazos } from "./capacidade";

type Leitor = Pick<Banco, "select">;
type Restaurante = typeof restaurants.$inferSelect;

export interface Experiencia {
  // Identificador usado nas rotas. O slug de uma experiência inicial também é aceito na busca.
  ref: string;
  id: string;
  origem: "catalog" | "partner";
  catalogo: string | null;
  titulo: string;
  descricao: string;
  incluso: string;
  atividade: string;
  categoria: string;
  restauranteId: string;
  restauranteSlug: string;
  restaurante: string;
  bairro: string;
  produtorId: string;
  produtor: string;
  fotoDoProdutor: string | null;
  inicio: Date;
  fim: Date;
  precoCents: number;
  capacidade: number;
  participantesBase: number;
  // Lugares de reservas simuladas pelo restaurante: demonstração, não adesão.
  simulados: number;
  participantes: number;
  livres: number;
  minimo: number;
  prazo: Date;
  prazoSimulado: boolean;
  situacao: SituacaoDoEvento;
  alerta: boolean;
  motivoDoCancelamento: string | null;
  imagem: string | null;
  // Texto elaborado com apoio de IA e aprovado pelo restaurante; nulo quando foi escrito sem IA.
  apoioIa: { modelo: string; versao: string } | null;
}

// O registro da publicação guarda, junto da simulação, de qual versão da IA veio o texto (quando veio).
function apoioIaDe(simulacao: unknown): { modelo: string; versao: string } | null {
  const a = (simulacao as { apoioIa?: { modelo?: unknown; versao?: unknown } } | null)?.apoioIa;
  return a && typeof a.modelo === "string" && typeof a.versao === "string" ? { modelo: a.modelo, versao: a.versao } : null;
}

function daLinha(e: Registro, r: Restaurante, p: Produtor, simulados: number, agora: Date): Experiencia {
  const evento = comoEvento(e);
  return {
    ref: e.id,
    id: e.id,
    origem: e.origin,
    catalogo: e.catalogSlug,
    titulo: e.title,
    descricao: e.description,
    incluso: e.included,
    atividade: e.activity,
    categoria: categoriaDa(e.activity) ?? "",
    restauranteId: r.id,
    restauranteSlug: r.slug,
    restaurante: r.name,
    bairro: r.neighborhood,
    produtorId: p.id,
    produtor: p.name,
    fotoDoProdutor: p.photo,
    inicio: e.startsAt,
    fim: e.endsAt,
    precoCents: e.priceCents,
    capacidade: e.capacity,
    participantesBase: e.baseParticipants,
    simulados,
    participantes: evento.participantes,
    livres: e.capacity - evento.participantes,
    minimo: e.minParticipants,
    prazo: e.deadlineAt,
    prazoSimulado: evento.prazoSimulado,
    situacao: e.status,
    alerta: avaliarEvento(evento, agora).alerta,
    motivoDoCancelamento: e.cancelReason,
    imagem: imagemDaExperiencia(e.catalogSlug, e.photo),
    apoioIa: apoioIaDe(e.simulation),
  };
}

// Todas as experiências gravadas da sessão, em qualquer estado.
async function lerTodas(leitor: Leitor, sessao: Sessao, agora: Date): Promise<Experiencia[]> {
  const linhas = await leitor
    .select({ e: experiences, r: restaurants, p: producers })
    .from(experiences)
    .innerJoin(restaurants, eq(restaurants.id, experiences.restaurantId))
    .innerJoin(producers, eq(producers.id, experiences.producerId))
    .where(eq(experiences.workspaceId, sessao.workspaceId))
    .orderBy(asc(experiences.startsAt), asc(experiences.title));
  const simulacoes = await leitor
    .select({ experiencia: experienceBookings.experienceId, pessoas: experienceBookings.partySize })
    .from(experienceBookings)
    .where(
      and(
        eq(experienceBookings.workspaceId, sessao.workspaceId),
        eq(experienceBookings.origin, "simulation"),
        eq(experienceBookings.status, "active"),
      ),
    );
  return linhas.map(({ e, r, p }) =>
    daLinha(
      e,
      r,
      p,
      simulacoes.filter((x) => x.experiencia === e.id).reduce((t, x) => t + x.pessoas, 0),
      agora,
    ),
  );
}

export async function listarExperiencias(banco: Banco, sessao: Sessao, agora: Date) {
  await sincronizar(banco, sessao, agora);
  return lerTodas(banco, sessao, agora);
}

// O que o consumidor encontra: futuras e não canceladas.
export const noCatalogo = (e: Experiencia, agora: Date) => e.situacao !== "cancelled" && e.inicio > agora;

export async function buscarExperiencia(banco: Banco, sessao: Sessao, ref: string, agora: Date) {
  const todas = await listarExperiencias(banco, sessao, agora);
  const direta = todas.find((e) => e.ref === ref);
  if (direta) return direta;
  // Slug de experiência inicial: leva à ocorrência atual.
  const doCatalogo = todas.filter((e) => e.catalogo === ref);
  return doCatalogo.find((e) => noCatalogo(e, agora)) ?? doCatalogo.at(-1) ?? null;
}

// A tela envia o id; o slug de uma experiência inicial exige a mesma data que a pessoa viu.
async function localizar(
  tx: Transacao,
  sessao: Sessao,
  ref: string,
  data: string,
): Promise<{ id: string } | { erro: "dados_invalidos" | "data_mudou" }> {
  if (ehUuid(ref)) {
    const e = await bloquear(tx, sessao, ref);
    return e ? { id: e.id } : { erro: "dados_invalidos" };
  }
  const m = modeloPorSlug(ref);
  if (!m || !ehData(data)) return { erro: "dados_invalidos" };
  const [e] = await tx
    .select({ id: experiences.id })
    .from(experiences)
    .where(
      and(
        eq(experiences.workspaceId, sessao.workspaceId),
        eq(experiences.catalogSlug, m.slug),
        eq(experiences.startsAt, inicioDoHorario(data, m.inicio)),
      ),
    );
  return e ? { id: e.id } : { erro: "data_mudou" };
}

// --- Reservas ---

export interface PedidoDeReservaDeExperiencia {
  ref: string;
  data: string;
  pessoas: number;
  chave: string;
}

export type ErroDeReservaDeExperiencia = ImpedimentoDeReserva | "dados_invalidos" | "data_mudou";
export type ResultadoDeReservaDeExperiencia =
  | { ok: true; id: string }
  | { ok: false; erro: ErroDeReservaDeExperiencia };

class ChaveRepetida extends Error {}

async function reservaPorChave(leitor: Leitor, sessao: Sessao, chave: string) {
  const [r] = await leitor
    .select({ id: experienceBookings.id })
    .from(experienceBookings)
    .where(
      and(eq(experienceBookings.workspaceId, sessao.workspaceId), eq(experienceBookings.idempotencyKey, chave)),
    );
  return r;
}

async function ocupar(
  banco: Banco,
  sessao: Sessao,
  pedido: PedidoDeReservaDeExperiencia,
  quem: { origem: "consumer" } | { origem: "simulation" },
  agora: Date,
): Promise<ResultadoDeReservaDeExperiencia> {
  const simulada = quem.origem === "simulation";
  if (
    !ehUuid(pedido.chave) ||
    (!simulada && (!Number.isInteger(pedido.pessoas) || pedido.pessoas < 1 || pedido.pessoas > MAX_PESSOAS))
  )
    return { ok: false, erro: "dados_invalidos" };
  await sincronizar(banco, sessao, agora);
  try {
    return await banco.transaction(async (tx): Promise<ResultadoDeReservaDeExperiencia> => {
      const alvo = await localizar(tx, sessao, pedido.ref, pedido.data);
      if ("erro" in alvo) return { ok: false, erro: alvo.erro };
      await reavaliar(tx, sessao, alvo.id, agora); // bloqueia a linha e resolve prazo vencido
      const repetida = await reservaPorChave(tx, sessao, pedido.chave);
      if (repetida) return { ok: true, id: repetida.id };
      const e = (await bloquear(tx, sessao, alvo.id))!;

      let pessoas = pedido.pessoas;
      let rotulo = "Consumidor demo";
      if (simulada) {
        const anteriores = await tx
          .select({ id: experienceBookings.id })
          .from(experienceBookings)
          .where(and(eq(experienceBookings.experienceId, e.id), eq(experienceBookings.origin, "simulation")));
        const n = anteriores.length;
        const livres = e.capacity - e.baseParticipants - e.bookedSeats;
        pessoas = Math.max(1, Math.min(LOTES_SIMULADOS[n % LOTES_SIMULADOS.length]!, livres));
        rotulo = `Reserva simulada ${n + 1}`;
      }
      const evento = comoEvento(e);
      const impedimento = impedimentoDeReserva({ ...evento, capacidade: e.capacity }, pessoas, agora);
      if (impedimento) return { ok: false, erro: impedimento };

      const [vaga] = await tx
        .update(experiences)
        .set({ bookedSeats: sql`${experiences.bookedSeats} + ${pessoas}` })
        .where(
          and(
            eq(experiences.id, e.id),
            sql`${experiences.capacity} - ${experiences.baseParticipants} - ${experiences.bookedSeats} >= ${pessoas}`,
          ),
        )
        .returning({ id: experiences.id });
      if (!vaga) return { ok: false, erro: "sem_vagas" };
      const [nova] = await tx
        .insert(experienceBookings)
        .values({
          workspaceId: sessao.workspaceId,
          experienceId: e.id,
          consumerId: simulada ? null : sessao.consumerId,
          origin: quem.origem,
          label: rotulo,
          partySize: pessoas,
          priceSnapshotCents: e.priceCents,
          idempotencyKey: pedido.chave,
        })
        .onConflictDoNothing()
        .returning({ id: experienceBookings.id });
      if (!nova) throw new ChaveRepetida();
      await reavaliar(tx, sessao, e.id, agora);
      return { ok: true, id: nova.id };
    });
  } catch (erro) {
    if (!(erro instanceof ChaveRepetida)) throw erro;
    const existente = await reservaPorChave(banco, sessao, pedido.chave);
    if (!existente) throw erro;
    return { ok: true, id: existente.id };
  }
}

export const reservarExperiencia = (
  banco: Banco,
  sessao: Sessao,
  pedido: PedidoDeReservaDeExperiencia,
  agora: Date,
) => ocupar(banco, sessao, pedido, { origem: "consumer" }, agora);

// Ação de demonstração do restaurante, identificada como simulação e sob as mesmas regras.
export const LOTES_SIMULADOS = [4, 5, 3, 4, 2];
export const simularReserva = (
  banco: Banco,
  sessao: Sessao,
  pedido: Omit<PedidoDeReservaDeExperiencia, "pessoas">,
  agora: Date,
) => ocupar(banco, sessao, { ...pedido, pessoas: 0 }, { origem: "simulation" }, agora);

export type ResultadoDeCancelamentoDeExperiencia =
  | "cancelada"
  | "ja_cancelada"
  | "nao_permitido"
  | "nao_encontrada";

export async function cancelarReservaDeExperiencia(
  banco: Banco,
  sessao: Sessao,
  id: string,
  agora: Date,
): Promise<ResultadoDeCancelamentoDeExperiencia> {
  if (!ehUuid(id)) return "nao_encontrada";
  return banco.transaction(async (tx): Promise<ResultadoDeCancelamentoDeExperiencia> => {
    const daSessao = and(
      eq(experienceBookings.id, id),
      eq(experienceBookings.workspaceId, sessao.workspaceId),
      eq(experienceBookings.origin, "consumer"),
    );
    const [reserva] = await tx
      .select({ experiencia: experienceBookings.experienceId })
      .from(experienceBookings)
      .where(daSessao);
    if (!reserva) return "nao_encontrada";
    await reavaliar(tx, sessao, reserva.experiencia, agora);
    const e = (await bloquear(tx, sessao, reserva.experiencia))!;
    const [atual] = await tx.select({ status: experienceBookings.status }).from(experienceBookings).where(daSessao);
    if (atual!.status === "cancelled") return "ja_cancelada";
    if (e.startsAt <= agora) return "nao_permitido";
    const [mudou] = await tx
      .update(experienceBookings)
      .set({ status: "cancelled", cancelledAt: agora, cancelReason: "consumidor" })
      .where(and(daSessao, eq(experienceBookings.status, "active")))
      .returning({ pessoas: experienceBookings.partySize });
    if (!mudou) return "ja_cancelada";
    await tx
      .update(experiences)
      .set({ bookedSeats: sql`${experiences.bookedSeats} - ${mudou.pessoas}` })
      .where(eq(experiences.id, e.id));
    await reavaliar(tx, sessao, e.id, agora);
    return "cancelada";
  });
}

// --- Gestão pelo restaurante ---

export type AcaoDoRestaurante = "cancelar" | "encerrar_prazo";
export type ResultadoDeGestao =
  | { id: string; aviso: "cancelada" | "ja_cancelada" | "nao_permitido" | "prazo_confirmada" | "prazo_cancelada" }
  | { id: null; aviso: "nao_encontrada" | "data_mudou" };

export async function gerirExperiencia(
  banco: Banco,
  sessao: Sessao,
  pedido: { ref: string; data: string; acao: AcaoDoRestaurante },
  agora: Date,
): Promise<ResultadoDeGestao> {
  await sincronizar(banco, sessao, agora);
  return banco.transaction(async (tx): Promise<ResultadoDeGestao> => {
    const alvo = await localizar(tx, sessao, pedido.ref, pedido.data);
    if ("erro" in alvo) return { id: null, aviso: alvo.erro === "data_mudou" ? "data_mudou" : "nao_encontrada" };
    await reavaliar(tx, sessao, alvo.id, agora);
    const e = (await bloquear(tx, sessao, alvo.id))!;
    if (e.status === "cancelled") return { id: e.id, aviso: "ja_cancelada" };
    if (e.startsAt <= agora) return { id: e.id, aviso: "nao_permitido" };
    if (pedido.acao === "cancelar") {
      await encerrar(tx, e, "restaurante", agora);
      return { id: e.id, aviso: "cancelada" };
    }
    // O prazo registrado é preservado; apenas se marca que a demonstração o encerrou.
    await tx
      .update(experiences)
      .set({ deadlineSimulatedAt: agora })
      .where(and(eq(experiences.id, e.id), isNull(experiences.deadlineSimulatedAt)));
    const situacao = await reavaliar(tx, sessao, e.id, agora);
    return { id: e.id, aviso: situacao === "cancelled" ? "prazo_cancelada" : "prazo_confirmada" };
  });
}

// --- Publicação ---

// Disponibilidade e produtores ocupados em uma janela, a partir de dados já carregados.
export function ocupacaoDaJanela(
  todas: Experiencia[],
  registros: (RegistroDeHorario & { restaurantId: string })[],
  restaurante: Pick<Restaurante, "id" | "slug" | "slotCapacity">,
  data: string,
  janela: Janela,
) {
  const ativas = todas.filter((e) => e.situacao !== "cancelled");
  const disponibilidade = disponibilidadeNaJanela(
    restaurante,
    data,
    janela,
    registros.filter((r) => r.restaurantId === restaurante.id),
    ativas.filter((e) => e.restauranteId === restaurante.id),
  );
  const limites = limitesDaJanela(data, janela);
  const produtoresOcupados = new Set(ativas.filter((e) => sobrepoe(e, limites)).map((e) => e.produtorId));
  return { disponibilidade, produtoresOcupados };
}

export interface PedidoDePublicacao extends Omit<PropostaParaPublicar, "janela"> {
  restaurante: string;
  produtor: string;
  janela: string;
  chave: string;
  // Identificador da proposta de IA usada como base; o servidor confere que pertence à sessão.
  apoioIa?: string;
}

export type ResultadoDePublicacao =
  | { ok: true; id: string }
  | { ok: false; erro: "dados_invalidos" }
  | { ok: false; erro: "condicoes"; verificacoes: Verificacao[] };

export async function publicarExperiencia(
  banco: Banco,
  sessao: Sessao,
  pedido: PedidoDePublicacao,
  agora: Date,
): Promise<ResultadoDePublicacao> {
  const janela = janelaPorInicio(pedido.janela);
  if (!janela || !ehUuid(pedido.chave) || !ehData(pedido.data) || !ATIVIDADES.includes(pedido.atividade))
    return { ok: false, erro: "dados_invalidos" };
  await sincronizar(banco, sessao, agora);
  try {
    const publicada = await banco.transaction(async (tx): Promise<ResultadoDePublicacao> => {
      // Uma publicação por vez em cada sessão: duas não podem usar as mesmas vagas.
      await bloquearSessao(tx, sessao);
      const [repetida] = await tx
        .select({ id: experiences.id })
        .from(experiences)
        .where(and(eq(experiences.workspaceId, sessao.workspaceId), eq(experiences.idempotencyKey, pedido.chave)));
      if (repetida) return { ok: true, id: repetida.id };

      const [r] = await tx.select().from(restaurants).where(eq(restaurants.slug, pedido.restaurante));
      const [p] = await tx
        .select()
        .from(producers)
        .where(and(eq(producers.slug, pedido.produtor), produtorVisivel(sessao)));
      if (!r || !p) return { ok: false, erro: "dados_invalidos" };

      const { disponibilidade, produtoresOcupados } = ocupacaoDaJanela(
        await lerTodas(tx, sessao, agora),
        await horariosDoDia(tx, sessao, pedido.data),
        r,
        pedido.data,
        janela,
      );
      const resultado = verificarPublicacao(
        { ...pedido, janela },
        {
          regiao: r.neighborhood,
          produtor: p,
          livresNaJanela: disponibilidade.livres,
          produtorOcupado: produtoresOcupados.has(p.id),
        },
        agora,
      );
      if (!resultado.ok) return { ok: false, erro: "condicoes", verificacoes: resultado.verificacoes };

      const { inicio, fim } = limitesDaJanela(pedido.data, janela);
      const entrada: EntradaSimulacao = pedido.entrada;
      let apoioIa: { modelo: string; versao: string } | null = null;
      if (pedido.apoioIa && ehUuid(pedido.apoioIa)) {
        const [guardada] = await tx
          .select({ model: aiProposals.model, promptVersion: aiProposals.promptVersion })
          .from(aiProposals)
          .where(and(eq(aiProposals.id, pedido.apoioIa), eq(aiProposals.workspaceId, sessao.workspaceId)));
        if (guardada) apoioIa = { modelo: guardada.model, versao: guardada.promptVersion };
      }
      const [nova] = await tx
        .insert(experiences)
        .values({
          workspaceId: sessao.workspaceId,
          restaurantId: r.id,
          producerId: p.id,
          origin: "partner",
          title: pedido.titulo.trim(),
          description: pedido.descricao.trim(),
          included: pedido.incluso.trim(),
          activity: pedido.atividade,
          startsAt: inicio,
          endsAt: fim,
          priceCents: entrada.precoCents,
          capacity: entrada.capacidade,
          minParticipants: pedido.minimo,
          deadlineAt: prazoDeConfirmacao(inicio, pedido.prazoHoras),
          status: "pending",
          photo: IMAGEM_DA_ATIVIDADE[pedido.atividade] ?? null,
          simulation: apoioIa ? { ...entrada, apoioIa } : entrada,
          idempotencyKey: pedido.chave,
        })
        .returning({ id: experiences.id });

      // Uma reserva de mesa pode ter entrado agora: nesse caso a publicação inteira é desfeita.
      await alocarNasMesas(tx, sessao, {
        experienciaId: nova!.id,
        restaurante: r,
        data: pedido.data,
        janela,
        vagas: entrada.capacidade,
      });
      return { ok: true, id: nova!.id };
    });
    // Interesses desta sessão que a nova experiência atende viram notificação (sem duplicatas); falha aqui não desfaz a publicação.
    if (publicada.ok) await notificarInteressesAtendidos(banco, sessao, publicada.id, agora).catch(() => 0);
    return publicada;
  } catch (erro) {
    if (!(erro instanceof SemEspaco)) throw erro;
    return {
      ok: false,
      erro: "condicoes",
      verificacoes: [{ codigo: "capacidade_janela", ok: false, texto: "As vagas da janela acabaram de mudar" }],
    };
  }
}

// Imagem ilustrativa apenas quando o acervo tem o mesmo assunto; as demais ficam sem foto.
export const IMAGEM_DA_ATIVIDADE: Record<string, string> = {
  Cerâmica: "ceramica-cafe",
  Pintura: "pintura",
  Crochê: "croche-cafe",
  Bordado: "croche-cafe",
  Jazz: "jazz",
  Massas: "aula-culinaria",
  Pizzas: "pizza-artesanal",
  Harmonizações: "harmonizacao",
  Queijos: "vinhos-queijos",
  Cafés: "degustacao-de-cafes",
  "Jogos de tabuleiro": "mesa-de-jogos",
  "Atividades coletivas": "mesa-de-jogos",
  "Gastronomia regional": "sao-paulo",
};

// --- Consultas ---

export function listarReservasDeExperiencia(banco: Banco, sessao: Sessao, id?: string) {
  return banco
    .select({
      id: experienceBookings.id,
      status: experienceBookings.status,
      motivo: experienceBookings.cancelReason,
      motivoDoEvento: experiences.cancelReason,
      pessoas: experienceBookings.partySize,
      precoCents: experienceBookings.priceSnapshotCents,
      experienciaId: experiences.id,
      titulo: experiences.title,
      situacao: experiences.status,
      inicio: experiences.startsAt,
      fim: experiences.endsAt,
      prazo: experiences.deadlineAt,
      minimo: experiences.minParticipants,
      participantes: sql<number>`${experiences.baseParticipants} + ${experiences.bookedSeats}`,
      imagem: experiences.photo,
      catalogo: experiences.catalogSlug,
      restaurante: restaurants.name,
      bairro: restaurants.neighborhood,
    })
    .from(experienceBookings)
    .innerJoin(experiences, eq(experiences.id, experienceBookings.experienceId))
    .innerJoin(restaurants, eq(restaurants.id, experiences.restaurantId))
    .where(
      and(
        eq(experienceBookings.workspaceId, sessao.workspaceId),
        eq(experienceBookings.origin, "consumer"),
        id ? eq(experienceBookings.id, id) : undefined,
      ),
    )
    .orderBy(desc(experienceBookings.createdAt));
}

export function listarParticipantes(banco: Banco, sessao: Sessao, experienciaId: string) {
  return banco
    .select()
    .from(experienceBookings)
    .where(
      and(
        eq(experienceBookings.workspaceId, sessao.workspaceId),
        eq(experienceBookings.experienceId, experienciaId),
      ),
    )
    .orderBy(asc(experienceBookings.createdAt));
}
