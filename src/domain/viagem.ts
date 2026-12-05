// Modo viagem (DIS-04): descoberta da gastronomia local sobre o catálogo existente. Sem GPS nem roteiro.
import { BAIRROS, ORCAMENTOS, type Parametros } from "./filtros";

export const INTERESSES_CULTURAIS: readonly string[] = ["Música ao vivo", "Degustação", "Cultura e gastronomia"];

export const TEMAS_DE_VIAGEM = {
  sabores: { nome: "Sabores tradicionais", imagem: "feijoada", cozinhas: ["Brasileira", "Brasileira contemporânea"] },
  cantinas: { nome: "Cantinas e clássicos", imagem: "cantina-rustica", cozinhas: ["Italiana"] },
  cafes: { nome: "Cafés e padarias", imagem: "terraco-luminoso", cozinhas: ["Cafeteria", "Sobremesas e café"] },
  // Tema sem cozinhas: lista experiências em vez de restaurantes.
  cultura: { nome: "Experiências culturais", imagem: "harmonizacao", cozinhas: [] },
} as const satisfies Record<string, { nome: string; imagem: string; cozinhas: readonly string[] }>;

export type TemaDeViagem = keyof typeof TEMAS_DE_VIAGEM;

export interface FiltrosDeViagem {
  tema: TemaDeViagem;
  bairro?: string;
  orcamento?: number;
  interesse?: string;
}

// Escolher um interesse leva às experiências culturais: restaurantes não têm essa classificação.
export function lerFiltrosDeViagem(p: Parametros): FiltrosDeViagem {
  const um = (nome: string) => {
    const v = p[nome];
    return typeof v === "string" ? v : "";
  };
  const interesse = INTERESSES_CULTURAIS.includes(um("interesse")) ? um("interesse") : undefined;
  const tema = um("tema");
  const bairro = um("bairro");
  const orcamento = Number(um("orcamento"));
  return {
    tema: interesse ? "cultura" : Object.hasOwn(TEMAS_DE_VIAGEM, tema) ? (tema as TemaDeViagem) : "sabores",
    bairro: BAIRROS.includes(bairro) ? bairro : undefined,
    orcamento: ORCAMENTOS.includes(orcamento) ? orcamento : undefined,
    interesse,
  };
}

const cabe = (f: FiltrosDeViagem, bairro: string, precoCents: number) =>
  (!f.bairro || bairro === f.bairro) && (!f.orcamento || precoCents <= f.orcamento * 100);

export function restaurantesDaViagem<R extends { cuisine: string; neighborhood: string; pricePerPersonCents: number }>(
  lista: R[],
  f: FiltrosDeViagem,
): R[] {
  const cozinhas: readonly string[] = TEMAS_DE_VIAGEM[f.tema].cozinhas;
  return lista.filter((r) => cozinhas.includes(r.cuisine) && cabe(f, r.neighborhood, r.pricePerPersonCents));
}

export function experienciasDaViagem<E extends { categoria: string; bairro: string; precoCents: number }>(
  lista: E[],
  f: FiltrosDeViagem,
): E[] {
  return lista.filter(
    (e) =>
      (f.interesse ? e.categoria === f.interesse : INTERESSES_CULTURAIS.includes(e.categoria)) &&
      cabe(f, e.bairro, e.precoCents),
  );
}
