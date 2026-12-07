// Banco isolado em memória (PGlite: Postgres compilado para WebAssembly), só para desenvolvimento e testes.
// Aplica as MESMAS migrations de drizzle/ pelo migrador do drizzle e carrega o catálogo e os 58 sinais originais
// com o mesmo mapeamento do scripts/seed.mjs. Nunca conecta ao banco compartilhado e não lê DATABASE_URL.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { pratos, restaurantes } from "../../scripts/dados/catalogo.mjs";
import { produtores, sinais } from "../../scripts/dados/crescer.mjs";

const PASTA_DE_MIGRATIONS = fileURLToPath(new URL("../../drizzle", import.meta.url));

const COLUNAS = {
  restaurants: { id: "id", slug: "slug", name: "name", neighborhood: "neighborhood", city: "city", cuisine: "cuisine", description: "description", tags: "tags", amenities: "amenities", pricePerPersonCents: "price_per_person_cents", slotCapacity: "slot_capacity", kitchenLimit: "kitchen_limit", photo: "photo", synthetic: "synthetic" },
  menu_items: { id: "id", restaurantId: "restaurant_id", position: "position", name: "name", priceCents: "price_cents", prepMinutes: "prep_minutes", available: "available", photo: "photo" },
  producers: { id: "id", slug: "slug", name: "name", activities: "activities", regions: "regions", weekdays: "weekdays", periods: "periods", capacityMax: "capacity_max", suppliesMaterials: "supplies_materials", materialCostCents: "material_cost_cents", feeCents: "fee_cents", photo: "photo", synthetic: "synthetic" },
  demand_signals: { id: "id", region: "region", activity: "activity", profileKey: "profile_key", people: "people", budgetCents: "budget_cents", weekday: "weekday", period: "period", synthetic: "synthetic" },
} as const;

type Linha = Record<string, unknown>;

async function carregar(banco: PGlite, tabela: keyof typeof COLUNAS, linhas: Linha[]) {
  const colunas = COLUNAS[tabela];
  const nomes = Object.values(colunas);
  const lista = nomes.map((n) => `"${n}"`).join(", ");
  const marcas = nomes.map((_, i) => `$${i + 1}`).join(", ");
  const atualizar = nomes.filter((n) => n !== "id").map((n) => `"${n}" = excluded."${n}"`).join(", ");
  for (const linha of linhas)
    await banco.query(
      `insert into ${tabela} (${lista}) values (${marcas}) on conflict (id) do update set ${atualizar}`,
      Object.keys(colunas).map((chave) => linha[chave]),
    );
}

export type BancoIsolado = PGlite;

/** Cria o banco vazio, aplica as migrations 0000..0006 e carrega catálogo + 58 sinais originais. */
export async function criarBancoIsolado(): Promise<BancoIsolado> {
  const banco = new PGlite();
  await banco.waitReady;
  await migrate(drizzle(banco), { migrationsFolder: PASTA_DE_MIGRATIONS });
  await carregar(banco, "restaurants", restaurantes);
  await carregar(banco, "menu_items", pratos);
  await carregar(banco, "producers", produtores);
  await carregar(banco, "demand_signals", sinais);
  return banco;
}

export async function contagens(banco: BancoIsolado) {
  const { rows } = await banco.query<Record<string, number>>(
    `select (select count(*) from restaurants)::int as restaurantes, (select count(*) from menu_items)::int as pratos,
     (select count(*) from producers)::int as produtores, (select count(*) from demand_signals)::int as sinais,
     (select count(*) from workspaces)::int as sessoes`,
  );
  return rows[0]!;
}
