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

export const banners = [
  {
    imagem: doAcervo("gastronomia"),
    titulo: "Hoje merece algo diferente.",
    chamada: "Explorar restaurantes",
    destino: "/comer-fora/explorar",
  },
  {
    imagem: doAcervo("amigos-jantar"),
    titulo: "Mesa para reunir a turma.",
    chamada: "Ver opções em grupo",
    destino: "/comer-fora/explorar?ocasiao=em-grupo",
  },
  {
    imagem: doAcervo("sao-paulo"),
    titulo: "De viagem por São Paulo?",
    chamada: "Ver sugestões",
    destino: "/comer-fora/explorar?ocasiao=de-viagem",
  },
];
