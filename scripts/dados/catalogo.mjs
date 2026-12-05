// Catálogo 100% fictício e determinístico. Nenhum estabelecimento real.
import { createHash } from "node:crypto";

export function idEstavel(texto) {
  const h = createHash("sha1").update(`comer-fora:${texto}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

// [nome, preço em reais, minutos de preparo, disponível, foto opcional]
const cardapios = {
  brasileira: [
    ["Prato do dia", 42, 25, true, "prato"],
    ["Salada completa", 34, 15, true, "salada"],
    ["Risoto da casa", 56, 20, true, "risotinho"],
    ["Pães e pastas", 22, 8, true],
    ["Pudim de leite", 18, 5, true],
    ["Peixe da estação", 68, 30, false],
  ],
  italiana: [
    ["Massa fresca ao sugo", 46, 18, true],
    ["Lasanha de berinjela", 52, 25, true],
    ["Bruschetta", 24, 10, true],
    ["Risoto de cogumelos", 58, 22, true],
    ["Tiramisù da casa", 26, 5, true],
    ["Nhoque do chef", 49, 20, false],
  ],
  japonesa: [
    ["Combinado do dia", 72, 20, true],
    ["Lámen de legumes", 48, 18, true],
    ["Guioza", 28, 12, true],
    ["Temaki clássico", 32, 10, true],
    ["Sorvete de gergelim", 18, 3, true],
    ["Tempurá misto", 44, 16, true],
  ],
  vegetariana: [
    ["Bowl de grãos", 38, 12, true],
    ["Curry de grão-de-bico", 44, 18, true],
    ["Hambúrguer de cogumelo", 42, 16, true],
    ["Sopa do dia", 28, 8, true],
    ["Torta de banana", 18, 4, true],
    ["Wrap verde", 32, 10, false],
  ],
  cafe: [
    ["Café da manhã completo", 39, 15, true],
    ["Pão na chapa com ovos", 22, 10, true],
    ["Croissant recheado", 24, 8, true],
    ["Panqueca com frutas", 29, 14, true],
    ["Café filtrado", 10, 5, true],
    ["Iogurte com granola", 19, 4, true],
  ],
};

// [slug, nome, bairro, cozinha, cardápio, preço médio, capacidade, limite da cozinha, foto, ocasiões]
const base = [
  ["aroeira", "Restaurante Demo Aroeira", "Pinheiros", "Brasileira contemporânea", "brasileira", 55, 40, 20, "risoto", ["comemorar", "almoco-rapido"]],
  ["jatoba", "Cantina Demo Jatobá", "Pinheiros", "Italiana", "italiana", 75, 36, 18, "massa", ["comemorar", "em-grupo"]],
  ["ipe", "Café Demo Ipê", "Pinheiros", "Cafeteria", "cafe", 40, 24, 16, "cafe", ["almoco-rapido", "de-viagem"]],
  ["cambuci", "Bistrô Demo Cambuci", "Vila Madalena", "Vegetariana", "vegetariana", 48, 28, 16, "bowl", ["almoco-rapido"]],
  ["pitanga", "Casa Demo Pitanga", "Vila Madalena", "Brasileira", "brasileira", 78, 44, 22, "salmao", ["comemorar", "em-grupo", "de-viagem"]],
  ["jequitiba", "Izakaya Demo Jequitibá", "Vila Madalena", "Japonesa", "japonesa", 120, 30, 15, "salmao", ["comemorar"]],
  ["manaca", "Trattoria Demo Manacá", "Vila Mariana", "Italiana", "italiana", 68, 32, 16, "massa", ["em-grupo"]],
  ["araca", "Cozinha Demo Araçá", "Vila Mariana", "Brasileira", "brasileira", 45, 40, 24, "risoto", ["almoco-rapido", "em-grupo"]],
  ["caju", "Verde Demo Caju", "Moema", "Vegetariana", "vegetariana", 52, 26, 14, "bowl", ["almoco-rapido"]],
  ["sapucaia", "Mesa Demo Sapucaia", "Moema", "Contemporânea", "italiana", 180, 24, 12, "salmao", ["comemorar", "de-viagem"]],
  ["embauba", "Sushi Demo Embaúba", "Itaim Bibi", "Japonesa", "japonesa", 150, 28, 14, "salmao", ["comemorar", "de-viagem"]],
  ["guabiroba", "Balcão Demo Guabiroba", "Itaim Bibi", "Brasileira", "brasileira", 62, 34, 20, "risoto", ["almoco-rapido", "em-grupo"]],
  ["cedro", "Padaria Demo Cedro", "Santana", "Cafeteria", "cafe", 35, 30, 20, "cafe", ["de-viagem", "almoco-rapido"]],
  ["jucara", "Cantina Demo Juçara", "Santana", "Italiana", "italiana", 58, 48, 24, "massa", ["em-grupo", "comemorar"]],
  ["buriti", "Doceria Demo Buriti", "Pinheiros", "Sobremesas e café", "cafe", 38, 20, 12, "sobremesa", ["comemorar", "de-viagem"]],
];

export const restaurantes = base.map(
  ([slug, nome, bairro, cozinha, tipo, preco, capacidade, limite, foto, ocasioes]) => ({
    id: idEstavel(`restaurante:${slug}`),
    slug,
    name: nome,
    neighborhood: bairro,
    city: "São Paulo",
    cuisine: cozinha,
    description: `Estabelecimento fictício de cozinha ${cozinha.toLowerCase()} em ${bairro}, criado para esta demonstração.`,
    tags: ocasioes,
    amenities: ["Mesa interna", ...(capacidade >= 36 ? ["Mesas para grupos"] : [])],
    pricePerPersonCents: preco * 100,
    slotCapacity: capacidade,
    kitchenLimit: limite,
    photo: foto,
    synthetic: true,
    cardapio: cardapios[tipo],
  }),
);

export const pratos = restaurantes.flatMap((r) =>
  r.cardapio.map(([nome, preco, preparo, disponivel, foto], posicao) => ({
    id: idEstavel(`prato:${r.slug}:${posicao}`),
    restaurantId: r.id,
    position: posicao,
    name: nome,
    priceCents: preco * 100,
    prepMinutes: preparo,
    available: disponivel,
    photo: r.slug === "aroeira" ? (foto ?? null) : null,
  })),
);
