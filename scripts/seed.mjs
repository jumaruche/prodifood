// Carga idempotente do catálogo. Só insere ou atualiza o catálogo; dados de sessões ficam intactos.
import { existsSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { pratos, restaurantes } from "./dados/catalogo.mjs";
import { produtores, sinais } from "./dados/crescer.mjs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL não configurada.");
  process.exit(2);
}

const colunasRestaurante = {
  id: "id",
  slug: "slug",
  name: "name",
  neighborhood: "neighborhood",
  city: "city",
  cuisine: "cuisine",
  description: "description",
  tags: "tags",
  amenities: "amenities",
  pricePerPersonCents: "price_per_person_cents",
  slotCapacity: "slot_capacity",
  kitchenLimit: "kitchen_limit",
  photo: "photo",
  synthetic: "synthetic",
};
const colunasPrato = {
  id: "id",
  restaurantId: "restaurant_id",
  position: "position",
  name: "name",
  priceCents: "price_cents",
  prepMinutes: "prep_minutes",
  available: "available",
  photo: "photo",
};

const colunasProdutor = {
  id: "id",
  slug: "slug",
  name: "name",
  activities: "activities",
  regions: "regions",
  weekdays: "weekdays",
  periods: "periods",
  capacityMax: "capacity_max",
  suppliesMaterials: "supplies_materials",
  materialCostCents: "material_cost_cents",
  feeCents: "fee_cents",
  photo: "photo",
  synthetic: "synthetic",
};
const colunasSinal = {
  id: "id",
  region: "region",
  activity: "activity",
  profileKey: "profile_key",
  people: "people",
  budgetCents: "budget_cents",
  weekday: "weekday",
  period: "period",
  synthetic: "synthetic",
};

async function gravar(cliente, tabela, colunas, linhas) {
  const nomes = Object.values(colunas);
  const lista = nomes.map((n) => `"${n}"`).join(", ");
  const marcas = nomes.map((_, i) => `$${i + 1}`).join(", ");
  const atualizar = nomes
    .filter((n) => n !== "id")
    .map((n) => `"${n}" = excluded."${n}"`)
    .join(", ");
  for (const linha of linhas) {
    await cliente.query(
      `insert into ${tabela} (${lista}) values (${marcas}) on conflict (id) do update set ${atualizar}`,
      Object.keys(colunas).map((chave) => linha[chave]),
    );
  }
}

const pool = new Pool({ connectionString });
const cliente = await pool.connect();
try {
  await cliente.query("begin");
  await gravar(cliente, "restaurants", colunasRestaurante, restaurantes);
  await gravar(cliente, "menu_items", colunasPrato, pratos);
  await gravar(cliente, "producers", colunasProdutor, produtores);
  await gravar(cliente, "demand_signals", colunasSinal, sinais);
  await cliente.query("commit");
  const { rows } = await cliente.query(
    `select (select count(*) from restaurants)::int as restaurantes, (select count(*) from menu_items)::int as pratos,
     (select count(*) from producers)::int as produtores, (select count(*) from demand_signals)::int as sinais`,
  );
  console.log("Catálogo carregado:", rows[0]);
} catch (erro) {
  await cliente.query("rollback");
  console.error("Falha no seed:", String(erro.message).replace(/postgres(ql)?:\/\/\S+/g, "<oculto>"));
  process.exitCode = 1;
} finally {
  cliente.release();
  await pool.end();
}
