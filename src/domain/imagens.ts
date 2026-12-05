// Associação determinística entre registros do catálogo e o acervo ilustrativo gerado por IA.
// O banco não é alterado: a imagem é escolhida na exibição, a partir do manifesto.
import manifesto from "@/dados/manifesto-imagens.json";

const pratos: Record<string, string | null> = manifesto.mapa_pratos;
const restaurantes: Record<string, string | null> = manifesto.mapa_restaurantes_sugerido;

export interface Imagem {
  src: string;
  largura: number;
  altura: number;
}

export function doAcervo(id: string): Imagem {
  const item = manifesto.assets.find((a) => a.id === id);
  if (!item) throw new Error(`Imagem ausente no manifesto: ${id}`);
  return { src: item.arquivo, largura: item.largura, altura: item.altura };
}

// Para registros que guardam o id do acervo: sem id ou sem arquivo, a tela mostra um espaço neutro.
export const imagemDoAcervo = (id: string | null) =>
  manifesto.assets.find((a) => a.id === id)?.arquivo ?? null;

const anterior = (foto: string) => `/fotos/${foto}.webp`;

// Sem correspondência no manifesto, o restaurante conserva a foto que já tinha.
export const fotoDoRestaurante = (r: { slug: string; photo: string }) =>
  restaurantes[r.slug] ?? anterior(r.photo);

// Correspondência somente por nome exato. Sem ela, a tela mostra um espaço neutro.
export const fotoDoPrato = (p: { name: string }) =>
  Object.hasOwn(pratos, p.name) ? pratos[p.name]! : null;

export const imagemDaOcasiao: Record<string, string> = {
  "almoco-rapido": doAcervo("prato-do-dia").src,
  comemorar: doAcervo("comemorar").src,
  "de-viagem": doAcervo("viajando").src,
  "em-grupo": doAcervo("mesa-compartilhada").src,
};

export const destaquesDoInicio = {
  principal: {
    imagem: doAcervo("amigos-jantar"),
    titulo: "Hoje merece algo diferente.",
    destino: "/comer-fora/experiencias",
  },
  viagem: {
    imagem: doAcervo("sao-paulo"),
    titulo: "Descubra os sabores de São Paulo",
    destino: "/comer-fora/viagem",
  },
};
