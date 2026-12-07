// Demanda sintética ampliada: 128 sinais que se somam aos 58 de crescer.mjs (total 186).
// Nada aqui altera ou substitui os sinais originais. Todos os dados são fictícios.
//
// Identificadores estáveis: idEstavel("sinal-ampliado:<região>:<atividade>:<posição no par>"), em um espaço
// de nomes próprio ("sinal:" é o dos originais). Gravar duas vezes não duplica; reverter remove só estes ids.
//
// Preservação (ver docs/29): Vila Madalena não recebe nenhum sinal novo (teste de integração fixa 36 sinais e
// 31 consumidores), e três pares ficam vazios porque testes e jornadas dependem disso.
import { idEstavel } from "./catalogo.mjs";
import { sinais as originais } from "./crescer.mjs";

export const REGIOES_CONGELADAS = ["Vila Madalena"];
// Cerâmica em Pinheiros: jornada prioritária (depende de um único interesse da sessão).
// Cerâmica em Moema e Jazz em Pinheiros: os testes "produtor de outra região ou atividade não é convidado".
export const PARES_VAZIOS = [
  ["Pinheiros", "Cerâmica"],
  ["Moema", "Cerâmica"],
  ["Pinheiros", "Jazz"],
];

const PESSOAS = [2, 2, 3, 2, 1, 2, 4, 2, 3, 2];

// [região, atividade, dia (0 = domingo), período, orçamentos em reais, [[orçamento, dia, período]] extras]
const PARES = [
  // Pinheiros (16)
  ["Pinheiros", "Harmonizações", 3, "noite", [130, 140, 150, 150, 160]],
  ["Pinheiros", "Cafés", 6, "manha", [70, 80, 80, 90]],
  ["Pinheiros", "Doces", 2, "tarde", [90, 100, 110]],
  ["Pinheiros", "Pintura", 0, "manha", [90, 100, 100, 120]],
  // Vila Mariana (36)
  ["Vila Mariana", "Cerâmica", 5, "tarde", [110, 120, 120, 130, 140], [[130, 2, "manha"]]],
  ["Vila Mariana", "Jazz", 6, "noite", [120, 130, 130, 140, 150]],
  ["Vila Mariana", "Pintura", 3, "tarde", [80, 90, 100]],
  ["Vila Mariana", "Queijos", 6, "manha", [100, 110, 110], [[120, 0, "manha"], [130, 0, "manha"]]],
  ["Vila Mariana", "Massas", 4, "noite", [100, 110, 110, 130]],
  ["Vila Mariana", "Tradições locais", 2, "manha", [80, 90, 100, 100]],
  ["Vila Mariana", "Jogos de tabuleiro", 4, "noite", [50, 60, 60]],
  ["Vila Mariana", "Pizzas", 4, "noite", [100, 110, 120, 120]],
  ["Vila Mariana", "Harmonizações", 4, "noite", [130, 150]],
  // Moema (28)
  ["Moema", "Acústico", 3, "noite", [110, 120, 130, 150, 170]],
  ["Moema", "Harmonizações", 4, "noite", [150, 160, 180, 200, 220]],
  ["Moema", "Chocolates", 5, "tarde", [100, 110, 120, 130]],
  ["Moema", "Doces", 3, "manha", [60, 70, 70]],
  ["Moema", "Atividades coletivas", 1, "noite", [50, 60, 70, 70]],
  ["Moema", "Gastronomia regional", 6, "manha", [90, 100, 110]],
  ["Moema", "Jazz", 4, "noite", [130, 140, 150, 160]],
  // Itaim Bibi (22)
  ["Itaim Bibi", "Cerâmica", 4, "tarde", [120, 130, 140, 150]],
  ["Itaim Bibi", "Queijos", 3, "tarde", [110, 120, 130, 140]],
  ["Itaim Bibi", "MPB", 3, "noite", [100, 110, 120, 130]],
  ["Itaim Bibi", "Harmonizações", 5, "noite", [140, 150, 170, 180]],
  ["Itaim Bibi", "Tradições locais", 5, "tarde", [90, 100]],
  ["Itaim Bibi", "Pintura", 2, "manha", [100]],
  ["Itaim Bibi", "Jazz", 5, "noite", [140, 160, 180]],
  // Santana (26)
  ["Santana", "Bordado", 3, "tarde", [80, 90, 100]],
  ["Santana", "Jazz", 6, "noite", [120, 130, 140]],
  ["Santana", "Crochê", 3, "tarde", [60, 70, 70, 80]],
  ["Santana", "Atividades coletivas", 5, "noite", [50, 60]],
  ["Santana", "Cerâmica", 3, "tarde", [110, 120, 120, 130]],
  ["Santana", "Cafés", 6, "manha", [70, 80, 80, 90]],
  ["Santana", "Queijos", 6, "tarde", [100, 110, 120]],
  ["Santana", "Jogos de tabuleiro", 1, "noite", [50, 60, 60]],
];

// Itens na ordem da lista: sem chave de perfil ainda (depende do total por região).
const itens = PARES.flatMap(([region, activity, weekday, period, orcamentos, extras = []]) =>
  [...orcamentos.map((b) => [b, weekday, period]), ...extras].map(([budget, dia, per], i) => ({
    region,
    activity,
    posicao: i,
    people: PESSOAS[i % PESSOAS.length],
    budgetCents: budget * 100,
    weekday: dia,
    period: per,
  })),
);

// Pessoas fictícias distintas, em número menor que o de interesses: algumas registraram mais de um.
// Prefixo "B" separa estas chaves das dos originais (que são numéricas).
const porRegiao = new Map();
for (const item of itens) porRegiao.set(item.region, (porRegiao.get(item.region) ?? 0) + 1);
const contador = new Map();

export const sinaisAmpliados = itens.map(({ posicao, ...item }) => {
  const k = contador.get(item.region) ?? 0;
  contador.set(item.region, k + 1);
  const perfis = Math.max(1, Math.round(porRegiao.get(item.region) * 0.8));
  return {
    id: idEstavel(`sinal-ampliado:${item.region}:${item.activity}:${posicao}`),
    region: item.region,
    activity: item.activity,
    profileKey: `${item.region}:B${k % perfis}`,
    people: item.people,
    budgetCents: item.budgetCents,
    weekday: item.weekday,
    period: item.period,
    synthetic: true,
  };
});

// Pares região+atividade que já tinham demanda nos 58 originais: continuam sem nenhum sinal novo.
export const PARES_ORIGINAIS = [...new Set(originais.map((s) => `${s.region}|${s.activity}`))].map((p) => p.split("|"));
