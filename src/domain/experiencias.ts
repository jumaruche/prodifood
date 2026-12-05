// Experiências da sessão: catálogo, publicação, reservas, estados e cancelamento.
import { and, asc, desc, eq, isNotNull, isNull, lte, ne, or, sql } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import {
  experienceAllocations,
  experienceBookings,
  experiences,
  producers,
  restaurants,
  restaurantSlots,
  workspaces,
} from "@/db/schema";
import { MODELOS, modeloPorSlug, ocorrencia, type ModeloDeExperiencia } from "./catalogoExperiencias";
import {
  avaliarEvento,
  impedimentoDeReserva,
  prazoDeConfirmacao,
  type Evento,
  type ImpedimentoDeReserva,
  type SituacaoDoEvento,
} from "./eventos";
import { ehData, inicioDoHorario, MAX_PESSOAS, ocupacaoBase, type RegistroDeHorario } from "./horarios";
import {
  disponibilidadeNaJanela,
  horariosDeMesaNaJanela,
  janelaPorInicio,
  limitesDaJanela,
  sobrepoe,
  type Janela,
} from "./janelas";
import type { Produtor } from "./produtores";
import { ehUuid, horariosDoDia } from "./reservas";
import type { Sessao } from "./sessoes";
import type { EntradaSimulacao } from "./simulador";
import { verificarPublicacao, type PropostaParaPublicar, type Verificacao } from "./validacaoDePublicacao";
import { ATIVIDADES, categoriaDa } from "./vocabulario";

type Transacao = Parameters<Parameters<Banco["transaction"]>[0]>[0];
type Leitor = Pick<Banco, "select">;
type Registro = typeof experiences.$inferSelect;
type Restaurante = typeof restaurants.$inferSelect;

export interface Experiencia {
  // Identificador usado nas rotas: o id gravado ou o slug da experiência inicial.
  ref: string;
  id: string | null;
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
  participantes: number;
  livres: number;
  minimo: number;
  prazo: Date;
  prazoSimulado: boolean;
  situacao: SituacaoDoEvento;
  alerta: boolean;
  motivoDoCancelamento: string | null;
  imagem: string | null;
}

const comoEvento = (e: Registro): Evento => ({
  situacao: e.status,
  inicio: e.startsAt,
  prazo: e.deadlineAt,
  prazoSimulado: e.deadlineSimulatedAt !== null,
  minimo: e.minParticipants,
  participantes: e.baseParticipants + e.bookedSeats,
});

function daLinha(e: Registro, r: Restaurante, p: Produtor, agora: Date): Experiencia {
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
    participantes: evento.participantes,
    livres: e.capacity - evento.participantes,
    minimo: e.minParticipants,
    prazo: e.deadlineAt,
    prazoSimulado: evento.prazoSimulado,
    situacao: e.status,
    alerta: avaliarEvento(evento, agora).alerta,
    motivoDoCancelamento: e.cancelReason,
    imagem: e.photo,
  };
}

function doModelo(m: ModeloDeExperiencia, r: Restaurante, p: Produtor, agora: Date): Experiencia {
  const o = ocorrencia(m, agora);
  return {
    ref: m.slug,
    id: null,
    origem: "catalog",
    catalogo: m.slug,
    titulo: m.titulo,
    descricao: m.descricao,
    incluso: m.incluso,
    atividade: m.atividade,
    categoria: categoriaDa(m.atividade) ?? "",
    restauranteId: r.id,
    restauranteSlug: r.slug,
    restaurante: r.name,
    bairro: r.neighborhood,
    produtorId: p.id,
    produtor: p.name,
    fotoDoProdutor: p.photo,
    inicio: o.inicio,
    fim: o.fim,
    precoCents: m.precoCents,
    capacidade: m.capacidade,
    participantesBase: m.participantesBase,
    participantes: m.participantesBase,
    livres: m.capacidade - m.participantesBase,
    minimo: m.minimo,
    prazo: o.prazo,
    prazoSimulado: false,
    situacao: o.situacao,
    alerta: false,
    motivoDoCancelamento: null,
    imagem: m.imagem,
  };
}

// Gravadas na sessão (em qualquer estado) mais as experiências iniciais ainda não utilizadas.
async function lerTodas(leitor: Leitor, sessao: Sessao, agora: Date): Promise<Experiencia[]> {
  const linhas = await leitor
    .select({ e: experiences, r: restaurants, p: producers })
    .from(experiences)
    .innerJoin(restaurants, eq(restaurants.id, experiences.restaurantId))
    .innerJoin(producers, eq(producers.id, experiences.producerId))
    .where(eq(experiences.workspaceId, sessao.workspaceId))
    .orderBy(asc(experiences.startsAt));
  const gravadas = linhas.map(({ e, r, p }) => daLinha(e, r, p, agora));
  const todosRestaurantes = await leitor.select().from(restaurants);
  const todosProdutores = await leitor.select().from(producers);
  const virtuais = MODELOS.flatMap((m) => {
    const inicio = ocorrencia(m, agora).inicio.getTime();
    const jaGravada = gravadas.some(
      (g) =>
        g.catalogo === m.slug &&
        (g.inicio.getTime() === inicio || (g.inicio > agora && g.situacao !== "cancelled")),
    );
    const r = todosRestaurantes.find((x) => x.slug === m.restaurante);
    const p = todosProdutores.find((x) => x.slug === m.produtor);
    return jaGravada || !r || !p ? [] : [doModelo(m, r, p, agora)];
  });
  return [...gravadas, ...virtuais].sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}

export async function listarExperiencias(banco: Banco, sessao: Sessao, agora: Date) {
  await processarPrazos(banco, sessao, agora);
  return lerTodas(banco, sessao, agora);
}

// O que o consumidor encontra: futuras e não canceladas.
export const noCatalogo = (e: Experiencia, agora: Date) => e.situacao !== "cancelled" && e.inicio > agora;

export async function buscarExperiencia(banco: Banco, sessao: Sessao, ref: string, agora: Date) {
  const todas = await listarExperiencias(banco, sessao, agora);
  const direta = todas.find((e) => e.ref === ref);
  if (direta) return direta;
  // Experiência inicial que já foi gravada: o slug leva à ocorrência atual.
  const doCatalogo = todas.filter((e) => e.catalogo === ref);
  return doCatalogo.find((e) => noCatalogo(e, agora)) ?? doCatalogo.at(-1) ?? null;
}

// --- Estados ---

async function bloquear(tx: Transacao, sessao: Sessao, id: string) {
  const [e] = await tx
    .select()
    .from(experiences)
    .where(and(eq(experiences.workspaceId, sessao.workspaceId), eq(experiences.id, id)))
    .for("update");
  return e;
}

// Cancela uma única vez: só quem muda o estado devolve as vagas e cancela as reservas.
async function encerrar(tx: Transacao, e: Registro, motivo: "prazo" | "restaurante", agora: Date) {
  const [mudou] = await tx
    .update(experiences)
    .set({ status: "cancelled", cancelledAt: agora, cancelReason: motivo, bookedSeats: 0 })
    .where(and(eq(experiences.id, e.id), ne(experiences.status, "cancelled")))
    .returning({ id: experiences.id });
  if (!mudou) return false;
  await tx
    .update(experienceBookings)
    .set({ status: "cancelled", cancelledAt: agora, cancelReason: "evento" })
    .where(and(eq(experienceBookings.experienceId, e.id), eq(experienceBookings.status, "active")));
  const liberadas = await tx
    .update(experienceAllocations)
    .set({ releasedAt: agora })
    .where(and(eq(experienceAllocations.experienceId, e.id), isNull(experienceAllocations.releasedAt)))
    .returning({ slotId: experienceAllocations.slotId, vagas: experienceAllocations.seats });
  for (const a of liberadas)
    await tx
      .update(restaurantSlots)
      .set({ allocatedSeats: sql`${restaurantSlots.allocatedSeats} - ${a.vagas}` })
      .where(eq(restaurantSlots.id, a.slotId));
  return true;
}

async function reavaliar(tx: Transacao, sessao: Sessao, id: string, agora: Date) {
  const e = (await bloquear(tx, sessao, id))!;
  const { situacao } = avaliarEvento(comoEvento(e), agora);
  if (situacao === e.status) return situacao;
  if (situacao === "cancelled") await encerrar(tx, e, "prazo", agora);
  else await tx.update(experiences).set({ status: situacao }).where(eq(experiences.id, e.id));
  return situacao;
}

// Sem processo de fundo: prazos vencidos são resolvidos quando a sessão consulta ou altera dados.
export async function processarPrazos(banco: Banco, sessao: Sessao, agora: Date) {
  const vencidas = await banco
    .select({ id: experiences.id })
    .from(experiences)
    .where(
      and(
        eq(experiences.workspaceId, sessao.workspaceId),
        eq(experiences.status, "pending"),
        or(lte(experiences.deadlineAt, agora), isNotNull(experiences.deadlineSimulatedAt)),
      ),
    );
  for (const { id } of vencidas) await banco.transaction((tx) => reavaliar(tx, sessao, id, agora));
}

// Grava a ocorrência de uma experiência inicial na primeira vez que ela é utilizada.
async function garantirGravada(
  tx: Transacao,
  sessao: Sessao,
  ref: string,
  data: string,
  agora: Date,
): Promise<{ id: string } | { erro: "dados_invalidos" | "data_mudou" }> {
  if (ehUuid(ref)) {
    const e = await bloquear(tx, sessao, ref);
    return e ? { id: e.id } : { erro: "dados_invalidos" };
  }
  const m = modeloPorSlug(ref);
  if (!m || !ehData(data)) return { erro: "dados_invalidos" };
  const inicio = inicioDoHorario(data, m.inicio);
  const daOcorrencia = and(
    eq(experiences.workspaceId, sessao.workspaceId),
    eq(experiences.catalogSlug, m.slug),
    eq(experiences.startsAt, inicio),
  );
  let [existente] = await tx.select({ id: experiences.id }).from(experiences).where(daOcorrencia);
  if (!existente) {
    const o = ocorrencia(m, agora);
    if (o.data !== data) return { erro: "data_mudou" };
    const [r] = await tx.select().from(restaurants).where(eq(restaurants.slug, m.restaurante));
    const [p] = await tx.select().from(producers).where(eq(producers.slug, m.produtor));
    if (!r || !p) return { erro: "dados_invalidos" };
    await tx
      .insert(experiences)
      .values({
        workspaceId: sessao.workspaceId,
        restaurantId: r.id,
        producerId: p.id,
        origin: "catalog",
        catalogSlug: m.slug,
        title: m.titulo,
        description: m.descricao,
        included: m.incluso,
        activity: m.atividade,
        startsAt: o.inicio,
        endsAt: o.fim,
        priceCents: m.precoCents,
        capacity: m.capacidade,
        minParticipants: m.minimo,
        baseParticipants: m.participantesBase,
        deadlineAt: o.prazo,
        status: o.situacao,
        photo: m.imagem,
      })
      .onConflictDoNothing();
    [existente] = await tx.select({ id: experiences.id }).from(experiences).where(daOcorrencia);
  }
  return { id: existente!.id };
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
  try {
    return await banco.transaction(async (tx): Promise<ResultadoDeReservaDeExperiencia> => {
      const alvo = await garantirGravada(tx, sessao, pedido.ref, pedido.data, agora);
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
  return banco.transaction(async (tx): Promise<ResultadoDeGestao> => {
    const alvo = await garantirGravada(tx, sessao, pedido.ref, pedido.data, agora);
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
    ativas
      .filter((e) => e.restauranteId === restaurante.id)
      .map((e) => ({ inicio: e.inicio, fim: e.fim, capacidade: e.capacidade, alocadaNasMesas: e.origem === "partner" })),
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
}

export type ResultadoDePublicacao =
  | { ok: true; id: string }
  | { ok: false; erro: "dados_invalidos" }
  | { ok: false; erro: "condicoes"; verificacoes: Verificacao[] };

class SemEspaco extends Error {}

export async function publicarExperiencia(
  banco: Banco,
  sessao: Sessao,
  pedido: PedidoDePublicacao,
  agora: Date,
): Promise<ResultadoDePublicacao> {
  const janela = janelaPorInicio(pedido.janela);
  if (!janela || !ehUuid(pedido.chave) || !ehData(pedido.data) || !ATIVIDADES.includes(pedido.atividade))
    return { ok: false, erro: "dados_invalidos" };
  try {
    return await banco.transaction(async (tx): Promise<ResultadoDePublicacao> => {
      // Uma publicação por vez em cada sessão: duas não podem usar as mesmas vagas.
      await tx.select({ id: workspaces.id }).from(workspaces).where(eq(workspaces.id, sessao.workspaceId)).for("update");
      const [repetida] = await tx
        .select({ id: experiences.id })
        .from(experiences)
        .where(and(eq(experiences.workspaceId, sessao.workspaceId), eq(experiences.idempotencyKey, pedido.chave)));
      if (repetida) return { ok: true, id: repetida.id };

      const [r] = await tx.select().from(restaurants).where(eq(restaurants.slug, pedido.restaurante));
      const [p] = await tx.select().from(producers).where(eq(producers.slug, pedido.produtor));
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
          simulation: entrada,
          idempotencyKey: pedido.chave,
        })
        .returning({ id: experiences.id });

      for (const hora of horariosDeMesaNaJanela(janela)) {
        const comeco = inicioDoHorario(pedido.data, hora);
        const s = restaurantSlots;
        await tx
          .insert(s)
          .values({
            workspaceId: sessao.workspaceId,
            restaurantId: r.id,
            startsAt: comeco,
            capacity: r.slotCapacity,
            baseBooked: ocupacaoBase(r.slug, pedido.data, hora, r.slotCapacity),
          })
          .onConflictDoNothing();
        const [vaga] = await tx
          .update(s)
          .set({ allocatedSeats: sql`${s.allocatedSeats} + ${entrada.capacidade}` })
          .where(
            and(
              eq(s.workspaceId, sessao.workspaceId),
              eq(s.restaurantId, r.id),
              eq(s.startsAt, comeco),
              sql`${s.capacity} - ${s.baseBooked} - ${s.reservedSeats} - ${s.allocatedSeats} >= ${entrada.capacidade}`,
            ),
          )
          .returning({ id: s.id });
        // Uma reserva de mesa pode ter entrado agora: desfaz a publicação inteira.
        if (!vaga) throw new SemEspaco();
        await tx
          .insert(experienceAllocations)
          .values({ workspaceId: sessao.workspaceId, experienceId: nova!.id, slotId: vaga.id, seats: entrada.capacidade });
      }
      return { ok: true, id: nova!.id };
    });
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
  Pintura: "ceramica-pintura",
  Jazz: "jazz",
  Massas: "aula-culinaria",
  Pizzas: "pizza-artesanal",
  Harmonizações: "harmonizacao",
  Queijos: "vinhos-queijos",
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
