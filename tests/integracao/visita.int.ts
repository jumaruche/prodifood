import { randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { DIAS_JANELA, dataLocal, inicioDoHorario, somarDias } from "@/domain/horarios";
import { cancelarReserva, criarReserva, type PedidoDeReserva } from "@/domain/reservas";
import { criarSessao } from "@/domain/sessoes";
import {
  avaliarVisita,
  avancarCozinha,
  carregarVisita,
  concluirVisita,
  informarAtraso,
  pratosNaFaixa,
  registrarChegada,
  resolverEstorno,
} from "@/domain/visitas";

const agora = new Date();
// Datas de hoje até hoje + 13, calculadas do dia e não da janela de reservas: a janela perde o dia de hoje depois do
// último horário (20:30), o que antes encurtava esta lista e quebrava o teste à noite. Cada teste usa uma data
// (a partir de amanhã) e todas ficam dentro da janela de reservas em qualquer hora do dia.
const dias = Array.from({ length: DIAS_JANELA }, (_, i) => somarDias(dataLocal(agora), i));
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 12 });
const banco: Banco = drizzle(pool, { schema });
const criadas: string[] = [];
let proximoDia = 1;
let pratos: (typeof schema.menuItems.$inferSelect)[] = [];
let restaurante: typeof schema.restaurants.$inferSelect;

async function novaSessao() {
  const s = await criarSessao(banco, agora);
  criadas.push(s.workspaceId);
  return s;
}

// Cada teste usa um dia diferente e um horário de capacidade conhecida, só dentro da sessão de teste.
async function horario(workspaceId: string, hora = "19:30", livres = 10) {
  const data = dias[proximoDia++]!;
  await banco.insert(schema.restaurantSlots).values({
    workspaceId,
    restaurantId: restaurante.id,
    startsAt: inicioDoHorario(data, hora),
    capacity: 10,
    baseBooked: 10 - livres,
  });
  return { data, hora };
}

const disponiveis = () => pratos.filter((p) => p.available);

const pedido = (h: { data: string; hora: string }, visita: PedidoDeReserva["visita"], pessoas = 1): PedidoDeReserva => ({
  restaurante: restaurante.slug,
  data: h.data,
  hora: h.hora,
  pessoas,
  chave: randomUUID(),
  visita,
});

const comPratos = (itens: [number, number][], pagamento: "local" | "antecipado" = "local", transporte: "proprio" | "uberx" | "comfort" = "proprio") => ({
  pratos: itens.map(([i, quantidade]) => ({ prato: disponiveis()[i]!.id, quantidade })),
  pagamento,
  transporte,
});

async function reservar(s: Awaited<ReturnType<typeof novaSessao>>, p: PedidoDeReserva) {
  const r = await criarReserva(banco, s, p, agora);
  if (!r.ok) throw new Error(`reserva recusada: ${r.erro}`);
  return r.id;
}

async function mesa(slotData: { data: string; hora: string }, workspaceId: string) {
  const [slot] = await banco
    .select()
    .from(schema.restaurantSlots)
    .where(
      and(
        eq(schema.restaurantSlots.workspaceId, workspaceId),
        eq(schema.restaurantSlots.restaurantId, restaurante.id),
        eq(schema.restaurantSlots.startsAt, inicioDoHorario(slotData.data, slotData.hora)),
      ),
    );
  return slot!;
}

describe("reserva inteligente no banco real", () => {
  let a: Awaited<ReturnType<typeof novaSessao>>;
  let b: Awaited<ReturnType<typeof novaSessao>>;

  beforeAll(async () => {
    a = await novaSessao();
    b = await novaSessao();
    [restaurante] = await banco.select().from(schema.restaurants).where(eq(schema.restaurants.slug, "aroeira"));
    pratos = await banco
      .select()
      .from(schema.menuItems)
      .where(eq(schema.menuItems.restaurantId, restaurante!.id))
      .orderBy(schema.menuItems.position);
  });

  afterAll(async () => {
    if (criadas.length) await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, criadas));
    await pool.end();
  });

  it("grava o pedido com preço e preparo copiados do cardápio, no servidor", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 2], [1, 1]], "antecipado", "uberx")));
    const v = (await carregarVisita(banco, a, id))!;
    expect(v.plano.paymentState).toBe("paid");
    expect(v.plano.transportMode).toBe("scheduled");
    expect(v.plano.transportCategory).toBe("uberx");
    expect(v.plano.transportMinutes).toBeGreaterThanOrEqual(12);
    expect(v.plano.prepState).toBe("waiting");
    expect(v.itens).toHaveLength(2);
    for (const i of v.itens) {
      const prato = pratos.find((p) => p.id === i.menuItemId)!;
      expect(i.priceCents).toBe(prato.priceCents);
      expect(i.prepMinutes).toBe(prato.prepMinutes);
      expect(i.name).toBe(prato.name);
    }
  });

  it("reserva só de mesa não cria planejamento", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, undefined));
    expect(await carregarVisita(banco, a, id)).toBeNull();
  });

  it("recusa prato indisponível, prato de outra casa, pagamento antecipado sem pedido; nada fica ocupado", async () => {
    const h = await horario(a.workspaceId);
    const indisponivel = pratos.find((p) => !p.available);
    expect(indisponivel).toBeDefined();
    const r1 = await criarReserva(banco, a, pedido(h, { pratos: [{ prato: indisponivel!.id, quantidade: 1 }], pagamento: "local", transporte: "proprio" }), agora);
    expect(r1).toEqual({ ok: false, erro: "prato_indisponivel" });

    const [outro] = await banco.select().from(schema.menuItems).where(inArray(schema.menuItems.restaurantId, (await banco.select({ id: schema.restaurants.id }).from(schema.restaurants).where(eq(schema.restaurants.slug, "jatoba"))).map((r) => r.id))).limit(1);
    const r2 = await criarReserva(banco, a, pedido(h, { pratos: [{ prato: outro!.id, quantidade: 1 }], pagamento: "local", transporte: "proprio" }), agora);
    expect(r2).toEqual({ ok: false, erro: "dados_invalidos" });

    const r3 = await criarReserva(banco, a, pedido(h, { pratos: [], pagamento: "antecipado", transporte: "proprio" }), agora);
    expect(r3).toEqual({ ok: false, erro: "dados_invalidos" });

    expect((await mesa(h, a.workspaceId)).reservedSeats).toBe(0);
    const reservas = await banco.select().from(schema.reservations).where(eq(schema.reservations.slotId, (await mesa(h, a.workspaceId)).id));
    expect(reservas).toHaveLength(0);
  });

  it("envio repetido com a mesma chave não duplica reserva, planejamento nem pratos", async () => {
    const h = await horario(a.workspaceId);
    const p = pedido(h, comPratos([[0, 1]]));
    const [x, y] = await Promise.all([criarReserva(banco, a, p, agora), criarReserva(banco, a, p, agora)]);
    expect(x.ok && y.ok && x.id === y.id).toBe(true);
    const id = (x as { id: string }).id;
    expect((await carregarVisita(banco, a, id))!.itens).toHaveLength(1);
    expect((await mesa(h, a.workspaceId)).reservedSeats).toBe(1);
  });

  it("não ultrapassa a capacidade da cozinha na faixa horária, nem sob concorrência", async () => {
    const h = await horario(a.workspaceId, "20:00", 10);
    const limite = restaurante.kitchenLimit; // 20 pratos
    const porPedido = 8;
    const tentativas = await Promise.all(
      Array.from({ length: 4 }, () => criarReserva(banco, a, pedido(h, comPratos([[0, porPedido]])), agora)),
    );
    const aceitas = tentativas.filter((t) => t.ok).length;
    expect(aceitas).toBe(Math.floor(limite / porPedido));
    expect(tentativas.filter((t) => !t.ok && t.erro === "cozinha_lotada")).toHaveLength(4 - aceitas);
    const slot = await mesa(h, a.workspaceId);
    expect(await pratosNaFaixa(banco, slot.id)).toBeLessThanOrEqual(limite);
    // A mesa recusada também devolveu o lugar.
    expect(slot.reservedSeats).toBe(aceitas);
  });

  it("o atraso desloca a chegada e vira alerta depois do início do preparo", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 1]])));
    expect(await informarAtraso(banco, a, id, 15)).toBe("nao_permitido"); // só 0, 10, 20 ou 30
    expect(await informarAtraso(banco, a, id, 20)).toBe("ok");
    let plano = (await carregarVisita(banco, a, id))!.plano;
    expect([plano.delayMinutes, plano.delayAfterStart]).toEqual([20, false]);

    expect(await avancarCozinha(banco, a, id, "pronto", agora)).toBe("nao_permitido"); // não pula etapas
    expect(await avancarCozinha(banco, a, id, "iniciar", agora)).toBe("ok");
    expect(await avancarCozinha(banco, a, id, "iniciar", agora)).toBe("nao_permitido"); // vale uma vez

    expect(await informarAtraso(banco, a, id, 30)).toBe("ok");
    plano = (await carregarVisita(banco, a, id))!.plano;
    expect([plano.delayMinutes, plano.delayAfterStart, plano.prepState]).toEqual([30, true, "preparing"]);
    expect(await informarAtraso(banco, a, id, 0)).toBe("ok");
    expect((await carregarVisita(banco, a, id))!.plano.delayAfterStart).toBe(false);
  });

  it("atrasos sucessivos: o planejamento vigente na confirmação é gravado e não muda com atrasos posteriores", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 1], [1, 1]])));
    const slot = await mesa(h, a.workspaceId);
    const maiorPreparo = Math.max(disponiveis()[0]!.prepMinutes, disponiveis()[1]!.prepMinutes);
    const inicioCom = (atraso: number) => new Date(slot.startsAt.getTime() + (atraso - maiorPreparo) * 60_000);
    const lido = async () => (await carregarVisita(banco, a, id))!.plano;

    expect((await lido()).prepPlannedStartAt).toBeNull();
    expect(await informarAtraso(banco, a, id, 10)).toBe("ok");
    expect(await informarAtraso(banco, a, id, 20)).toBe("ok"); // vale o último antes da confirmação
    const confirmacao = new Date(agora.getTime() + 5000);
    expect(await avancarCozinha(banco, a, id, "iniciar", confirmacao)).toBe("ok");

    let plano = await lido();
    expect(plano.prepPlannedStartAt?.getTime()).toBe(inicioCom(20).getTime());
    expect(plano.prepStartedAt?.getTime()).toBe(confirmacao.getTime()); // registro efetivo da ação, distinto do planejado
    expect(plano.prepStartedAt?.getTime()).not.toBe(plano.prepPlannedStartAt?.getTime());

    expect(await informarAtraso(banco, a, id, 30)).toBe("ok");
    plano = await lido();
    expect([plano.delayMinutes, plano.delayAfterStart]).toEqual([30, true]);
    expect(plano.prepPlannedStartAt?.getTime()).toBe(inicioCom(20).getTime()); // não volta ao original nem acompanha o novo atraso

    expect(await informarAtraso(banco, a, id, 10)).toBe("ok");
    expect(await informarAtraso(banco, a, id, 0)).toBe("ok");
    plano = await lido();
    expect(plano.prepPlannedStartAt?.getTime()).toBe(inicioCom(20).getTime());
    expect(await avancarCozinha(banco, a, id, "iniciar", new Date(confirmacao.getTime() + 9000))).toBe("nao_permitido");
    expect((await lido()).prepPlannedStartAt?.getTime()).toBe(inicioCom(20).getTime());
  });

  it("cancelar antes do preparo estorna e devolve mesa e capacidade da cozinha uma única vez", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 3]], "antecipado", "comfort")));
    const slot = await mesa(h, a.workspaceId);
    expect(await pratosNaFaixa(banco, slot.id)).toBe(3);
    expect(await cancelarReserva(banco, a, id, agora)).toBe("cancelada");
    expect(await cancelarReserva(banco, a, id, agora)).toBe("ja_cancelada");
    const plano = (await carregarVisita(banco, a, id))!.plano;
    expect([plano.paymentState, plano.prepState]).toEqual(["refunded", "cancelled"]);
    expect(await pratosNaFaixa(banco, slot.id)).toBe(0);
    expect((await mesa(h, a.workspaceId)).reservedSeats).toBe(0);
    expect(await avancarCozinha(banco, a, id, "iniciar", agora)).toBe("nao_permitido");
  });

  it("cancelar depois do início deixa o estorno em avaliação, e o restaurante decide uma vez", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[1, 1]], "antecipado")));
    expect(await avancarCozinha(banco, a, id, "iniciar", agora)).toBe("ok");
    expect(await cancelarReserva(banco, a, id, agora)).toBe("cancelada");
    expect((await carregarVisita(banco, a, id))!.plano.paymentState).toBe("refund_review");
    expect(await resolverEstorno(banco, a, id, "recusar")).toBe("ok");
    expect(await resolverEstorno(banco, a, id, "aprovar")).toBe("nao_permitido");
    expect((await carregarVisita(banco, a, id))!.plano.paymentState).toBe("refund_denied");
  });

  it("pagamento no local não gera estorno", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 1]], "local")));
    await cancelarReserva(banco, a, id, agora);
    expect((await carregarVisita(banco, a, id))!.plano.paymentState).toBe("on_site");
  });

  it("chegada, entrega, conclusão e nota seguem a ordem e valem uma vez", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 1]])));
    expect(await concluirVisita(banco, a, id, agora)).toBe("nao_permitido"); // sem chegada
    expect(await registrarChegada(banco, a, id, agora)).toBe("ok");
    expect(await registrarChegada(banco, a, id, agora)).toBe("nao_permitido");
    expect(await concluirVisita(banco, a, id, agora)).toBe("nao_permitido"); // pedido ainda não entregue
    expect(await avaliarVisita(banco, a, id, 5)).toBe("nao_permitido"); // só depois da conclusão
    for (const passo of ["iniciar", "pronto", "entregue"] as const) expect(await avancarCozinha(banco, a, id, passo, agora)).toBe("ok");
    expect(await informarAtraso(banco, a, id, 10)).toBe("nao_permitido"); // já chegou
    expect(await concluirVisita(banco, a, id, agora)).toBe("ok");
    const [reserva] = await banco.select().from(schema.reservations).where(eq(schema.reservations.id, id));
    expect(reserva!.status).toBe("completed");
    expect(await avaliarVisita(banco, a, id, 6)).toBe("nao_permitido");
    expect(await avaliarVisita(banco, a, id, 4)).toBe("ok");
    expect(await avaliarVisita(banco, a, id, 5)).toBe("nao_permitido");
    expect((await carregarVisita(banco, a, id))!.plano.rating).toBe(4);
  });

  it("visita sem pedido pode ser concluída depois da chegada", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, { pratos: [], pagamento: "local", transporte: "proprio" }));
    expect(await avancarCozinha(banco, a, id, "iniciar", agora)).toBe("nao_permitido"); // nada a preparar
    await registrarChegada(banco, a, id, agora);
    expect(await concluirVisita(banco, a, id, agora)).toBe("ok");
  });

  it("outra sessão não enxerga nem altera a visita", async () => {
    const h = await horario(a.workspaceId);
    const id = await reservar(a, pedido(h, comPratos([[0, 1]])));
    expect(await carregarVisita(banco, b, id)).toBeNull();
    expect(await informarAtraso(banco, b, id, 10)).toBe("nao_permitido");
    expect(await avancarCozinha(banco, b, id, "iniciar", agora)).toBe("nao_permitido");
    expect(await registrarChegada(banco, b, id, agora)).toBe("nao_permitido");
    expect((await carregarVisita(banco, a, id))!.plano.prepState).toBe("waiting");
  });
});
