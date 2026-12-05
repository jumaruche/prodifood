import { randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { inicioDoHorario, janelaDeDatas } from "@/domain/horarios";
import { cancelarReserva, criarReserva, listarReservas } from "@/domain/reservas";
import { buscarSessao, criarSessao } from "@/domain/sessoes";

const agora = new Date();
const data = janelaDeDatas(agora)[5]!;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 12 });
const banco: Banco = drizzle(pool, { schema });
const criadas: string[] = [];

async function novaSessao() {
  const s = await criarSessao(banco, agora);
  criadas.push(s.workspaceId);
  return s;
}

// Fixa um horário com capacidade conhecida, somente dentro da sessão de teste.
async function prepararHorario(workspaceId: string, hora: string, livres: number) {
  const [r] = await banco
    .select()
    .from(schema.restaurants)
    .where(eq(schema.restaurants.slug, "aroeira"));
  const [slot] = await banco
    .insert(schema.restaurantSlots)
    .values({
      workspaceId,
      restaurantId: r!.id,
      startsAt: inicioDoHorario(data, hora),
      capacity: 10,
      baseBooked: 10 - livres,
    })
    .returning();
  return slot!;
}

async function reservados(slotId: string) {
  const [s] = await banco
    .select({ n: schema.restaurantSlots.reservedSeats })
    .from(schema.restaurantSlots)
    .where(eq(schema.restaurantSlots.id, slotId));
  return s!.n;
}

const pedido = (hora: string, pessoas = 2, chave = randomUUID()) => ({
  restaurante: "aroeira",
  data,
  hora,
  pessoas,
  chave,
});

describe("reservas no banco real", () => {
  let a: Awaited<ReturnType<typeof novaSessao>>;
  let b: Awaited<ReturnType<typeof novaSessao>>;

  beforeAll(async () => {
    a = await novaSessao();
    b = await novaSessao();
  });

  afterAll(async () => {
    if (criadas.length)
      await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, criadas));
    await pool.end();
  });

  it("encontra a sessão pelo token e ignora token desconhecido ou expirado", async () => {
    expect(await buscarSessao(banco, a.token, agora)).toEqual({
      workspaceId: a.workspaceId,
      consumerId: a.consumerId,
    });
    expect(await buscarSessao(banco, "token-inexistente", agora)).toBeNull();
    expect(await buscarSessao(banco, a.token, new Date(a.expiraEm.getTime() + 1000))).toBeNull();
  });

  it("não ultrapassa a capacidade com pedidos simultâneos", async () => {
    const slot = await prepararHorario(a.workspaceId, "12:00", 6);
    const resultados = await Promise.all(
      Array.from({ length: 8 }, () => criarReserva(banco, a, pedido("12:00"), agora)),
    );
    expect(resultados.filter((r) => r.ok)).toHaveLength(3);
    expect(resultados.filter((r) => !r.ok && r.erro === "sem_vagas")).toHaveLength(5);
    expect(await reservados(slot.id)).toBe(6);
  });

  it("cria uma única reserva quando o mesmo envio se repete", async () => {
    const slot = await prepararHorario(a.workspaceId, "12:30", 10);
    const repetido = pedido("12:30");
    const resultados = await Promise.all(
      Array.from({ length: 5 }, () => criarReserva(banco, a, repetido, agora)),
    );
    expect(new Set(resultados.map((r) => (r.ok ? r.id : r.erro))).size).toBe(1);
    expect(resultados[0]?.ok).toBe(true);
    expect(await reservados(slot.id)).toBe(2);
  });

  it("reconhece o envio repetido mesmo depois de esgotar as vagas", async () => {
    await prepararHorario(a.workspaceId, "13:00", 2);
    const unico = pedido("13:00");
    const [primeiro, segundo] = await Promise.all([
      criarReserva(banco, a, unico, agora),
      criarReserva(banco, a, unico, agora),
    ]);
    expect(primeiro).toEqual(segundo);
    expect(primeiro.ok).toBe(true);
  });

  it("devolve a vaga uma única vez ao cancelar", async () => {
    const slot = await prepararHorario(a.workspaceId, "13:30", 10);
    const criada = await criarReserva(banco, a, pedido("13:30", 4), agora);
    if (!criada.ok) throw new Error(criada.erro);
    const respostas = await Promise.all(
      Array.from({ length: 4 }, () => cancelarReserva(banco, a, criada.id, agora)),
    );
    expect(respostas.filter((r) => r === "cancelada")).toHaveLength(1);
    expect(respostas.filter((r) => r === "ja_cancelada")).toHaveLength(3);
    expect(await reservados(slot.id)).toBe(0);
  });

  it("não cancela depois do início", async () => {
    await prepararHorario(a.workspaceId, "19:00", 10);
    const criada = await criarReserva(banco, a, pedido("19:00"), agora);
    if (!criada.ok) throw new Error(criada.erro);
    const depois = new Date(inicioDoHorario(data, "19:00").getTime() + 1000);
    expect(await cancelarReserva(banco, a, criada.id, depois)).toBe("nao_permitido");
  });

  it("isola uma sessão da outra", async () => {
    const slot = await prepararHorario(a.workspaceId, "19:30", 10);
    const criada = await criarReserva(banco, a, pedido("19:30"), agora);
    if (!criada.ok) throw new Error(criada.erro);

    expect(await listarReservas(banco, b)).toHaveLength(0);
    expect(await listarReservas(banco, b, criada.id)).toHaveLength(0);
    expect(await cancelarReserva(banco, b, criada.id, agora)).toBe("nao_encontrada");
    expect(await reservados(slot.id)).toBe(2);

    // A mesma disponibilidade na outra sessão não é consumida.
    await criarReserva(banco, b, pedido("19:30", 8), agora);
    expect(await reservados(slot.id)).toBe(2);

    // O próprio banco recusa ligar uma reserva ao horário de outra sessão.
    await expect(
      banco.insert(schema.reservations).values({
        workspaceId: b.workspaceId,
        consumerId: b.consumerId,
        slotId: slot.id,
        partySize: 1,
        status: "confirmed",
        priceSnapshotCents: 1,
        idempotencyKey: randomUUID(),
      }),
    ).rejects.toThrow();
    const intrusas = await banco
      .select()
      .from(schema.reservations)
      .where(
        and(
          eq(schema.reservations.workspaceId, b.workspaceId),
          eq(schema.reservations.slotId, slot.id),
        ),
      );
    expect(intrusas).toHaveLength(0);
  });
});
