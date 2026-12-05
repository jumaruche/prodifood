// Produtores e demanda de base 100% fictícios, para Descobrir e Crescer.
import { idEstavel } from "./catalogo.mjs";

const TODAS = ["Pinheiros", "Vila Madalena", "Vila Mariana", "Moema", "Itaim Bibi", "Santana"];
const SEMANA = [0, 1, 2, 3, 4, 5, 6];

// [slug, nome, atividades, regiões, dias (0 = domingo), períodos, capacidade,
//  fornece materiais, materiais por pessoa em reais, cachê em reais, imagem do acervo]
const base = [
  ["atelie-barro", "Ateliê Demo Barro", ["Cerâmica"], ["Pinheiros", "Vila Madalena"], [0, 2, 3, 4, 5, 6], ["manha", "tarde"], 24, true, 25, 600, "ceramista"],
  ["ceramista-terra", "Ceramista Demo Terra", ["Cerâmica"], ["Pinheiros", "Vila Madalena", "Santana"], [1, 2, 3, 4], ["tarde", "noite"], 18, false, 30, 450, null],
  ["torno-livre", "Oficina Demo Torno Livre", ["Cerâmica"], ["Vila Mariana"], [2, 3, 4, 5, 6], ["manha", "tarde"], 16, true, 20, 500, null],
  ["coletivo-argila", "Coletivo Demo Argila", ["Cerâmica"], ["Vila Madalena", "Vila Mariana"], [6], ["manha", "tarde"], 20, true, 22, 520, null],
  ["estudio-forma", "Estúdio Demo Forma", ["Cerâmica"], ["Vila Madalena", "Itaim Bibi"], [2, 4, 6], ["tarde"], 10, true, 25, 480, null],
  ["atelie-aquarela", "Ateliê Demo Aquarela", ["Pintura"], ["Pinheiros", "Vila Madalena", "Vila Mariana"], SEMANA, ["manha", "tarde"], 16, true, 20, 300, null],
  ["atelie-ponto", "Ateliê Demo Ponto", ["Crochê", "Bordado"], ["Pinheiros", "Vila Madalena", "Santana"], [1, 2, 3, 4, 5, 6], ["tarde"], 14, true, 15, 220, null],
  ["trio-sopro", "Trio Demo Sopro", ["Jazz", "Acústico"], ["Pinheiros", "Vila Madalena", "Moema"], [1, 2, 3, 4, 5, 6], ["noite"], 40, true, 0, 900, "musico"],
  ["quarteto-brisa", "Quarteto Demo Brisa", ["Jazz", "MPB"], ["Vila Mariana", "Itaim Bibi", "Santana"], [5, 6], ["noite"], 60, true, 0, 1200, null],
  ["duo-varanda", "Duo Demo Varanda", ["MPB", "Acústico"], TODAS, SEMANA, ["tarde", "noite"], 40, true, 0, 600, null],
  ["chef-farina", "Chef Demo Farina", ["Massas", "Pizzas"], ["Pinheiros", "Vila Madalena", "Vila Mariana"], [1, 2, 3, 4, 6], ["manha", "tarde", "noite"], 16, true, 18, 380, "chef"],
  ["confeitaria-nuvem", "Confeitaria Demo Nuvem", ["Doces", "Chocolates"], ["Pinheiros", "Vila Madalena", "Moema"], [0, 2, 3, 4, 5, 6], ["manha", "tarde"], 14, true, 22, 320, null],
  ["coletivo-adega", "Coletivo Demo Adega", ["Harmonizações", "Queijos"], ["Pinheiros", "Moema", "Itaim Bibi"], [1, 2, 3, 4, 5, 6], ["tarde", "noite"], 20, true, 35, 400, null],
  ["queijaria-serra", "Queijaria Demo Serra", ["Queijos"], ["Vila Mariana", "Santana"], [0, 6], ["manha", "tarde"], 18, true, 30, 350, null],
  ["torra-aurora", "Torra Demo Aurora", ["Cafés"], ["Pinheiros", "Vila Madalena", "Santana"], SEMANA, ["manha", "tarde"], 14, true, 12, 250, null],
  ["coletivo-memoria", "Coletivo Demo Memória", ["Gastronomia regional", "Tradições locais"], TODAS, [0, 2, 5, 6], ["manha", "tarde"], 24, true, 0, 350, null],
  ["clube-tabuleiro", "Clube Demo Tabuleiro", ["Jogos de tabuleiro", "Atividades coletivas"], TODAS, SEMANA, ["tarde", "noite"], 30, true, 0, 300, null],
];

export const produtores = base.map(
  ([slug, name, activities, regions, weekdays, periods, capacityMax, suppliesMaterials, material, fee, photo]) => ({
    id: idEstavel(`produtor:${slug}`),
    slug,
    name,
    activities,
    regions,
    weekdays,
    periods,
    capacityMax,
    suppliesMaterials,
    materialCostCents: material * 100,
    feeCents: fee * 100,
    photo,
    synthetic: true,
  }),
);

// [atividade, [pessoas, orçamento em reais, dia, período] por interesse]
const demanda = {
  "Vila Madalena": [
    ["Cerâmica", [[2, 80, 2, "tarde"], [2, 100, 2, "tarde"], [2, 100, 2, "tarde"], [2, 110, 2, "tarde"], [2, 120, 2, "tarde"], [2, 120, 2, "tarde"], [2, 120, 2, "tarde"], [2, 130, 6, "manha"], [2, 130, 6, "manha"], [1, 150, 4, "tarde"], [1, 150, 4, "tarde"], [1, 200, 3, "noite"]]],
    ["Jazz", [[2, 100, 1, "noite"], [2, 110, 1, "noite"], [2, 120, 1, "noite"], [2, 130, 1, "noite"], [2, 130, 1, "noite"], [2, 130, 1, "noite"], [2, 150, 5, "noite"], [2, 160, 5, "noite"], [2, 200, 6, "noite"]]],
    ["Massas", [[2, 90, 3, "noite"], [2, 100, 3, "noite"], [2, 110, 3, "noite"], [2, 110, 3, "noite"], [2, 130, 6, "tarde"], [1, 150, 4, "noite"]]],
    ["Cafés", [[2, 60, 6, "manha"], [2, 80, 6, "manha"], [2, 80, 2, "manha"], [1, 100, 1, "tarde"]]],
    ["Jogos de tabuleiro", [[3, 60, 5, "tarde"], [3, 70, 5, "tarde"], [2, 80, 4, "noite"]]],
    ["Gastronomia regional", [[2, 90, 0, "manha"], [2, 110, 4, "tarde"]]],
  ],
  Pinheiros: [
    ["Queijos", [[2, 100, 2, "tarde"], [2, 110, 2, "tarde"], [2, 130, 2, "tarde"], [2, 130, 2, "tarde"], [2, 130, 2, "tarde"], [2, 140, 4, "noite"], [1, 150, 6, "tarde"], [1, 200, 3, "noite"]]],
    ["MPB", [[3, 80, 4, "noite"], [2, 90, 4, "noite"], [2, 100, 4, "noite"], [2, 130, 5, "noite"], [2, 150, 6, "noite"]]],
    ["Jogos de tabuleiro", [[3, 50, 1, "noite"], [3, 70, 1, "noite"], [3, 70, 1, "noite"], [3, 80, 3, "noite"]]],
    ["Pizzas", [[2, 100, 6, "manha"], [2, 110, 6, "manha"], [2, 130, 2, "noite"]]],
    ["Bordado", [[2, 70, 3, "tarde"], [1, 90, 6, "tarde"]]],
  ],
};

// Pessoas fictícias distintas por região: algumas registraram mais de um interesse.
const PERFIS = { "Vila Madalena": 31, Pinheiros: 19 };

export const sinais = Object.entries(demanda).flatMap(([region, atividades]) =>
  atividades
    .flatMap(([activity, lista]) => lista.map((valores) => [activity, ...valores]))
    .map(([activity, people, budget, weekday, period], i) => ({
      id: idEstavel(`sinal:${region}:${i}`),
      region,
      activity,
      profileKey: `${region}:${i % PERFIS[region]}`,
      people,
      budgetCents: budget * 100,
      weekday,
      period,
      synthetic: true,
    })),
);
