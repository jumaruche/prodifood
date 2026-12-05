import { asc, eq } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { menuItems, restaurants } from "@/db/schema";
import { sincronizar } from "./capacidade";
import { montarHorarios } from "./horarios";
import { horariosDoDia } from "./reservas";
import type { Sessao } from "./sessoes";

export type Restaurante = typeof restaurants.$inferSelect;

export async function catalogoDoDia(banco: Banco, sessao: Sessao, data: string, agora: Date) {
  await sincronizar(banco, sessao, agora);
  const lista = await banco.select().from(restaurants).orderBy(asc(restaurants.name));
  const registros = await horariosDoDia(banco, sessao, data);
  return lista.map((restaurante) => ({
    restaurante,
    horarios: montarHorarios(
      restaurante,
      data,
      registros.filter((r) => r.restaurantId === restaurante.id),
    ),
  }));
}

export async function detalheDoRestaurante(banco: Banco, sessao: Sessao, slug: string, data: string, agora: Date) {
  const [restaurante] = await banco.select().from(restaurants).where(eq(restaurants.slug, slug));
  if (!restaurante) return null;
  await sincronizar(banco, sessao, agora);
  const registros = await horariosDoDia(banco, sessao, data);
  const cardapio = await banco
    .select()
    .from(menuItems)
    .where(eq(menuItems.restaurantId, restaurante.id))
    .orderBy(asc(menuItems.position));
  return {
    restaurante,
    cardapio,
    horarios: montarHorarios(
      restaurante,
      data,
      registros.filter((r) => r.restaurantId === restaurante.id),
    ),
  };
}
