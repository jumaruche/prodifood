import { randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, describe, expect, it } from "vitest";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { MODELOS, ocorrencia } from "@/domain/catalogoExperiencias";
import { agregarDemanda } from "@/domain/demanda";
import {
  buscarExperiencia,
  cancelarReservaDeExperiencia,
  gerirExperiencia,
  listarExperiencias,
  listarParticipantes,
  listarReservasDeExperiencia,
  publicarExperiencia,
  reservarExperiencia,
  simularReserva,
  type PedidoDePublicacao,
} from "@/domain/experiencias";
import { dataLocal, inicioDoHorario, proximaData, somarDias } from "@/domain/horarios";
import { experienciaCompativel, listarInteresses, registrarInteresse, sinaisDaDemanda } from "@/domain/interesses";
import { criarReserva, horariosDoDia } from "@/domain/reservas";
import { buscarSessao, criarSessao, type Sessao } from "@/domain/sessoes";

const agora = new Date();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 12 });
const banco: Banco = drizzle(pool, { schema });
const criadas: string[] = [];

async function novaSessao() {
  const s = await criarSessao(banco, agora);
  criadas.push(s.workspaceId);
  const sessao = await buscarSessao(banco, s.token, agora);
  return sessao as Sessao;
}

afterAll(async () => {
  if (criadas.length) await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, criadas));
  await pool.end();
});

// Terça-feira a pelo menos 7 dias, janela das 15h, sem horários de mesa.
const terca = proximaData(2, agora, 7);
const publicacao = (extra: Partial<PedidoDePublicacao> = {}): PedidoDePublicacao => ({
  restaurante: "pitanga",
  produtor: "atelie-barro",
  atividade: "Cerâmica",
  titulo: "Café & Cerâmica",
  descricao: "Uma tarde para modelar sua primeira peça.",
  incluso: "Materiais do produtor e café da casa.",
  data: terca,
  janela: "15:00",
  entrada: {
    precoCents: 12000,
    participantes: 16,
    capacidade: 20,
    alimentacaoCents: 3500,
    materiaisCents: 2500,
    materiaisInclusos: false,
    cacheCents: 60000,
    outrosCents: 0,
    taxaBps: 1200,
  },
  minimo: 14,
  prazoHoras: 48,
  chave: randomUUID(),
  ...extra,
});

async function publicar(sessao: Sessao, extra: Partial<PedidoDePublicacao> = {}) {
  const r = await publicarExperiencia(banco, sessao, publicacao(extra), agora);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.id;
}

const experiencia = async (sessao: Sessao, ref: string) => (await buscarExperiencia(banco, sessao, ref, agora))!;
const reservar = (sessao: Sessao, ref: string, pessoas: number, chave = randomUUID(), data = terca) =>
  reservarExperiencia(banco, sessao, { ref, data, pessoas, chave }, agora);

// Fixa a ocupação das mesas da Casa Demo Pitanga (44 lugares) dentro da sessão de teste.
async function prepararMesas(sessao: Sessao, data: string, horas: string[], ocupadas: number) {
  const [r] = await banco.select().from(schema.restaurants).where(eq(schema.restaurants.slug, "pitanga"));
  await banco.insert(schema.restaurantSlots).values(
    horas.map((hora) => ({
      workspaceId: sessao.workspaceId,
      restaurantId: r!.id,
      startsAt: inicioDoHorario(data, hora),
      capacity: 44,
      baseBooked: ocupadas,
    })),
  );
}

const casa = async (slug: string) =>
  (await banco.select().from(schema.restaurants).where(eq(schema.restaurants.slug, slug)))[0]!;

// Lugares alocados nas mesas de um restaurante; as experiências iniciais alocam nos delas.
const alocadas = async (sessao: Sessao, data: string, slug = "pitanga") => {
  const { id } = await casa(slug);
  return (await horariosDoDia(banco, sessao, data))
    .filter((s) => s.restaurantId === id)
    .reduce((t, s) => t + s.allocatedSeats, 0);
};

// Invariantes do banco para a sessão: cada horário soma as alocações vigentes e não passa da capacidade.
async function conferirCapacidade(sessao: Sessao) {
  const horarios = await banco
    .select()
    .from(schema.restaurantSlots)
    .where(eq(schema.restaurantSlots.workspaceId, sessao.workspaceId));
  const alocacoes = await banco
    .select()
    .from(schema.experienceAllocations)
    .where(eq(schema.experienceAllocations.workspaceId, sessao.workspaceId));
  for (const h of horarios) {
    const vigentes = alocacoes.filter((a) => a.slotId === h.id && !a.releasedAt).reduce((t, a) => t + a.seats, 0);
    expect(h.allocatedSeats).toBe(vigentes);
    expect(h.baseBooked + h.reservedSeats + h.allocatedSeats).toBeLessThanOrEqual(h.capacity);
  }
}

describe("interesse e demanda", () => {
  const interesse = {
    atividade: "Cerâmica",
    regiao: "Vila Madalena",
    orcamento: 130,
    data: terca,
    periodo: "tarde",
    pessoas: 2,
    confirmado: true,
  };

  it("persiste, não duplica e entra na demanda somente da própria sessão", async () => {
    const [a, b] = [await novaSessao(), await novaSessao()];
    const primeiro = await registrarInteresse(banco, a, interesse, agora);
    const [r1, r2] = await Promise.all([
      registrarInteresse(banco, a, interesse, agora),
      registrarInteresse(banco, a, interesse, agora),
    ]);
    expect(primeiro).toMatchObject({ ok: true, repetido: false });
    expect(r1).toMatchObject({ ok: true, repetido: true });
    expect(r2).toMatchObject({ ok: true, repetido: true });
    expect(await listarInteresses(banco, a)).toHaveLength(1);
    expect(await listarInteresses(banco, b)).toHaveLength(0);
    const deA = agregarDemanda(await sinaisDaDemanda(banco, a, agora), "Vila Madalena");
    const deB = agregarDemanda(await sinaisDaDemanda(banco, b, agora), "Vila Madalena");
    expect(deA.totais).toMatchObject({ base: 36, novos: 1, consumidores: 32 });
    expect(deB.totais).toMatchObject({ base: 36, novos: 0, consumidores: 31 });
  });

  it("não grava sem confirmação e exclui da demanda o interesse vencido", async () => {
    const s = await novaSessao();
    expect(await registrarInteresse(banco, s, { ...interesse, confirmado: false }, agora)).toMatchObject({ ok: false });
    expect(await listarInteresses(banco, s)).toHaveLength(0);
    await registrarInteresse(banco, s, interesse, agora);
    const depois = inicioDoHorario(somarDias(terca, 1), "12:00");
    expect((await sinaisDaDemanda(banco, s, depois)).filter((x) => x.daSessao)).toHaveLength(0);
    expect(await listarInteresses(banco, s)).toHaveLength(1);
  });
});

describe("publicação", () => {
  it("publica o cenário aprovado, aparece no catálogo e torna o interesse compatível", async () => {
    const s = await novaSessao();
    const id = await publicar(s);
    const e = await experiencia(s, id);
    expect(e).toMatchObject({ situacao: "pending", precoCents: 12000, capacidade: 20, minimo: 14, livres: 20 });
    expect((await listarExperiencias(banco, s, agora)).some((x) => x.id === id)).toBe(true);
    expect(
      experienciaCompativel(
        { atividade: "Cerâmica", regiao: "Vila Madalena", orcamentoCents: 13000, pessoas: 2 },
        { ...e, regiao: e.bairro, data: terca },
      ),
    ).toBe(true);
    const outra = await novaSessao();
    expect((await listarExperiencias(banco, outra, agora)).some((x) => x.id === id)).toBe(false);
    expect(await buscarExperiencia(banco, outra, id, agora)).toBeNull();
  });

  it("recusa proposta inviável e não grava nada", async () => {
    const s = await novaSessao();
    const base = publicacao();
    const r = await publicarExperiencia(banco, s, { ...base, entrada: { ...base.entrada, precoCents: 6000 } }, agora);
    expect(r).toMatchObject({ ok: false, erro: "condicoes" });
    expect((await listarExperiencias(banco, s, agora)).filter((e) => e.origem === "partner")).toHaveLength(0);
  });

  it("é idempotente e impede o mesmo produtor em dois eventos no horário", async () => {
    const s = await novaSessao();
    const chave = randomUUID();
    const [a, b] = await Promise.all([
      publicarExperiencia(banco, s, publicacao({ chave }), agora),
      publicarExperiencia(banco, s, publicacao({ chave }), agora),
    ]);
    expect(a).toEqual(b);
    const conflito = await publicarExperiencia(banco, s, publicacao(), agora);
    expect(conflito).toMatchObject({ ok: false, erro: "condicoes" });
    expect((await listarExperiencias(banco, s, agora)).filter((e) => e.origem === "partner")).toHaveLength(1);
  });

  it("retira vagas das mesas cobertas e as devolve uma única vez no cancelamento", async () => {
    const s = await novaSessao();
    // Noite: cobre 19h00 e 19h30 da Casa Demo Pitanga.
    const data = proximaData(1, agora, 14);
    await prepararMesas(s, data, ["19:00", "19:30"], 10);
    const base = publicacao();
    const id = await publicar(s, {
      produtor: "trio-sopro",
      atividade: "Jazz",
      titulo: "Jazz à luz de velas",
      data,
      janela: "18:00",
      entrada: { ...base.entrada, capacidade: 6, participantes: 6, cacheCents: 10000, materiaisCents: 0 },
      minimo: 4,
    });
    expect(await alocadas(s, data)).toBe(12);
    const [x, y] = await Promise.all([
      gerirExperiencia(banco, s, { ref: id, data, acao: "cancelar" }, agora),
      gerirExperiencia(banco, s, { ref: id, data, acao: "cancelar" }, agora),
    ]);
    expect([x.aviso, y.aviso].sort()).toEqual(["cancelada", "ja_cancelada"]);
    expect(await alocadas(s, data)).toBe(0);
  });

  it("não publica sobre reservas de mesa que já ocupam a janela", async () => {
    const s = await novaSessao();
    const data = proximaData(1, agora, 8);
    await prepararMesas(s, data, ["19:30"], 42);
    const base = publicacao();
    const resultado = await publicarExperiencia(
      banco,
      s,
      publicacao({
        produtor: "trio-sopro",
        atividade: "Jazz",
        data,
        janela: "18:00",
        entrada: { ...base.entrada, capacidade: 6, participantes: 6, cacheCents: 10000, materiaisCents: 0 },
        minimo: 4,
      }),
      agora,
    );
    expect(resultado).toMatchObject({ ok: false, erro: "condicoes" });
    expect(await alocadas(s, data)).toBe(0);
  });
});

describe("reservas de experiência", () => {
  it("atualiza vagas, confirma no mínimo e volta a pendente com o cancelamento", async () => {
    const s = await novaSessao();
    const id = await publicar(s);
    const minha = await reservar(s, id, 2);
    expect(minha.ok).toBe(true);
    expect(await experiencia(s, id)).toMatchObject({ participantes: 2, livres: 18, situacao: "pending" });
    for (let i = 0; i < 3; i++)
      await simularReserva(banco, s, { ref: id, data: terca, chave: randomUUID() }, agora);
    expect(await experiencia(s, id)).toMatchObject({ participantes: 14, situacao: "confirmed" });
    expect((await listarParticipantes(banco, s, id)).map((p) => p.origin)).toEqual([
      "consumer",
      "simulation",
      "simulation",
      "simulation",
    ]);
    const idDaReserva = (minha as { id: string }).id;
    const [x, y] = await Promise.all([
      cancelarReservaDeExperiencia(banco, s, idDaReserva, agora),
      cancelarReservaDeExperiencia(banco, s, idDaReserva, agora),
    ]);
    expect([x, y].sort()).toEqual(["cancelada", "ja_cancelada"]);
    expect(await experiencia(s, id)).toMatchObject({ participantes: 12, livres: 8, situacao: "pending" });
  });

  it("não ultrapassa a capacidade sob concorrência nem duplica envios repetidos", async () => {
    const s = await novaSessao();
    const id = await publicar(s);
    const chave = randomUUID();
    const repetidas = await Promise.all([reservar(s, id, 4, chave), reservar(s, id, 4, chave)]);
    expect(repetidas[0]).toEqual(repetidas[1]);
    expect((await experiencia(s, id)).participantes).toBe(4);
    const disputa = await Promise.all([reservar(s, id, 8), reservar(s, id, 8), reservar(s, id, 8)]);
    expect(disputa.filter((r) => r.ok)).toHaveLength(2);
    expect(disputa.find((r) => !r.ok)).toEqual({ ok: false, erro: "sem_vagas" });
    expect(await experiencia(s, id)).toMatchObject({ participantes: 20, livres: 0 });
  });

  it("cancela o evento pendente no fim do prazo e as reservas junto", async () => {
    const s = await novaSessao();
    const id = await publicar(s);
    await reservar(s, id, 2);
    const original = (await experiencia(s, id)).prazo;
    const r = await gerirExperiencia(banco, s, { ref: id, data: terca, acao: "encerrar_prazo" }, agora);
    expect(r.aviso).toBe("prazo_cancelada");
    const e = await experiencia(s, id);
    expect(e).toMatchObject({ situacao: "cancelled", motivoDoCancelamento: "prazo", participantes: 0 });
    expect(e.prazo).toEqual(original);
    expect((await listarReservasDeExperiencia(banco, s))[0]).toMatchObject({ status: "cancelled", motivo: "evento" });
    expect(await reservar(s, id, 1)).toEqual({ ok: false, erro: "evento_cancelado" });
  });

  it("resolve prazo vencido de verdade e mantém o confirmado aberto até o início", async () => {
    const s = await novaSessao();
    const pendente = await publicar(s);
    const depoisDoPrazo = new Date((await experiencia(s, pendente)).prazo.getTime() + 60_000);
    expect((await buscarExperiencia(banco, s, pendente, depoisDoPrazo))!.situacao).toBe("cancelled");

    const confirmado = await publicar(s, { data: somarDias(terca, 7) });
    for (let i = 0; i < 4; i++)
      await simularReserva(banco, s, { ref: confirmado, data: terca, chave: randomUUID() }, agora);
    const prazo = (await experiencia(s, confirmado)).prazo;
    const tarde = await reservarExperiencia(
      banco,
      s,
      { ref: confirmado, data: somarDias(terca, 7), pessoas: 2, chave: randomUUID() },
      new Date(prazo.getTime() + 60_000),
    );
    expect(tarde.ok).toBe(true);
  });

  it("reserva a experiência inicial na data registrada e recusa outra data", async () => {
    const [s, outra] = [await novaSessao(), await novaSessao()];
    const jazz = MODELOS.find((m) => m.slug === "jazz-a-luz-de-velas")!;
    const data = ocorrencia(jazz, agora).data;
    expect(await reservar(s, jazz.slug, 2, randomUUID(), somarDias(data, 7))).toEqual({ ok: false, erro: "data_mudou" });
    const r = await reservar(s, jazz.slug, 2, randomUUID(), data);
    expect(r.ok).toBe(true);
    const gravada = await experiencia(s, jazz.slug);
    expect(gravada).toMatchObject({ participantes: 14, livres: 4, simulados: 0 });
    // Dias depois, a ocorrência reservada conserva a data original.
    const diasDepois = new Date(agora.getTime() + 3 * 86_400_000);
    const lista = await listarExperiencias(banco, s, diasDepois);
    const persistida = lista.find((e) => e.id === gravada.id)!;
    expect(dataLocal(persistida.inicio)).toBe(data);
    expect((await experiencia(outra, jazz.slug)).participantes).toBe(12);
    const reservaId = (r as { id: string }).id;
    expect(await cancelarReservaDeExperiencia(banco, outra, reservaId, agora)).toBe("nao_encontrada");
  });

  it("mantém a reserva de mesa funcionando e descontando a alocação", async () => {
    const s = await novaSessao();
    const data = proximaData(1, agora, 7);
    await prepararMesas(s, data, ["19:00", "19:30"], 30);
    const base = publicacao();
    await publicar(s, {
      produtor: "trio-sopro",
      atividade: "Jazz",
      data,
      janela: "18:00",
      entrada: { ...base.entrada, capacidade: 10, participantes: 10, cacheCents: 10000, materiaisCents: 0 },
      minimo: 4,
    });
    // 44 lugares, 30 ocupados e 10 alocados: restam 4.
    const mesa = (pessoas: number) =>
      criarReserva(banco, s, { restaurante: "pitanga", data, hora: "19:00", pessoas, chave: randomUUID() }, agora);
    expect(await mesa(5)).toEqual({ ok: false, erro: "sem_vagas" });
    expect((await mesa(4)).ok).toBe(true);
    expect(await listarReservasDeExperiencia(banco, s)).toHaveLength(0);
  });
});

describe("experiências iniciais e capacidade compartilhada", () => {
  const jazz = MODELOS.find((m) => m.slug === "jazz-a-luz-de-velas")!;
  const data = ocorrencia(jazz, agora).data;
  const iniciais = async (s: Sessao) =>
    (await listarExperiencias(banco, s, agora)).filter((e) => e.origem === "catalog");
  const mesaNoJatoba = (s: Sessao, pessoas: number, hora = "20:00") =>
    criarReserva(banco, s, { restaurante: "jatoba", data, hora, pessoas, chave: randomUUID() }, agora);

  // Fixa a ocupação sintética do jantar do Jatobá (36 lugares) antes do primeiro acesso.
  async function prepararJatoba(s: Sessao, ocupadas: Record<string, number>) {
    const { id } = await casa("jatoba");
    await banco.insert(schema.restaurantSlots).values(
      Object.entries(ocupadas).map(([hora, n]) => ({
        workspaceId: s.workspaceId,
        restaurantId: id,
        startsAt: inicioDoHorario(data, hora),
        capacity: 36,
        baseBooked: n,
      })),
    );
  }

  it("registra as oito uma única vez, mesmo com acessos simultâneos, e aloca as mesas", async () => {
    const s = await novaSessao();
    await Promise.all([iniciais(s), iniciais(s), iniciais(s)]);
    const lista = await iniciais(s);
    expect(lista).toHaveLength(8);
    expect(new Set(lista.map((e) => e.catalogo)).size).toBe(8);
    expect(await alocadas(s, data, "jatoba")).toBe(36); // 18 lugares em 20h00 e em 20h30
    await conferirCapacidade(s);
  });

  it("não deixa a reserva de mesa usar os lugares da experiência, nem sob concorrência", async () => {
    const s = await novaSessao();
    await prepararJatoba(s, { "20:00": 0, "20:30": 0 });
    const disputa = await Promise.all(Array.from({ length: 4 }, () => mesaNoJatoba(s, 8)));
    // 36 lugares menos 18 da experiência: cabem duas mesas de 8.
    expect(disputa.filter((r) => r.ok)).toHaveLength(2);
    expect(disputa.filter((r) => !r.ok && r.erro === "sem_vagas")).toHaveLength(2);
    expect((await mesaNoJatoba(s, 2)).ok).toBe(true);
    expect(await mesaNoJatoba(s, 1)).toEqual({ ok: false, erro: "sem_vagas" });
    await conferirCapacidade(s);
  });

  it("reduz a capacidade quando as mesas já ocupam parte do horário", async () => {
    const s = await novaSessao();
    await prepararJatoba(s, { "20:00": 22 });
    const e = await experiencia(s, jazz.slug);
    expect(dataLocal(e.inicio)).toBe(data);
    expect(e).toMatchObject({ capacidade: 14, livres: 2 });
    expect(await mesaNoJatoba(s, 1)).toEqual({ ok: false, erro: "sem_vagas" });
    await conferirCapacidade(s);
  });

  it("passa à semana seguinte sem tocar o horário que não comporta o grupo", async () => {
    const s = await novaSessao();
    await prepararJatoba(s, { "20:00": 30 });
    const e = await experiencia(s, jazz.slug);
    expect(dataLocal(e.inicio)).toBe(somarDias(data, 7));
    expect(await alocadas(s, data, "jatoba")).toBe(0);
    expect(await alocadas(s, somarDias(data, 7), "jatoba")).toBe(36);
    expect((await mesaNoJatoba(s, 6)).ok).toBe(true);
    await conferirCapacidade(s);
  });

  it("recusa publicar com o produtor ocupado pela experiência inicial", async () => {
    const s = await novaSessao();
    const base = publicacao();
    const r = await publicarExperiencia(
      banco,
      s,
      publicacao({
        produtor: "trio-sopro",
        atividade: "Jazz",
        data,
        janela: "20:00",
        entrada: { ...base.entrada, capacidade: 6, participantes: 6, cacheCents: 10000, materiaisCents: 0 },
        minimo: 4,
      }),
      agora,
    );
    expect(r).toMatchObject({ ok: false, erro: "condicoes" });
    expect((r as { verificacoes: { codigo: string; ok: boolean }[] }).verificacoes.find((v) => v.codigo === "agenda")!.ok).toBe(false);
    expect(await alocadas(s, data)).toBe(0);
  });

  it("devolve as mesas no cancelamento e não recria a data cancelada", async () => {
    const s = await novaSessao();
    const e = await experiencia(s, jazz.slug);
    await gerirExperiencia(banco, s, { ref: e.id, data, acao: "cancelar" }, agora);
    const depois = (await iniciais(s)).filter((x) => x.catalogo === jazz.slug);
    expect(depois).toHaveLength(1);
    expect(depois[0]!.situacao).toBe("cancelled");
    expect(await alocadas(s, data, "jatoba")).toBe(0);
    await conferirCapacidade(s);
  });
});
