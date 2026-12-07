// Procura restaurantes pelo nome enquanto o consumidor digita na caixa de busca. Sem IA e sem chamada ao servidor.
export interface RestauranteBuscavel {
  slug: string;
  name: string;
  neighborhood: string;
}

const MAX_RESULTADOS = 5;
const MIN_LETRAS = 3;

export const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Casa quando o nome contém o texto inteiro ou todas as palavras (com 3 letras ou mais) do texto.
// Frases comuns de pedido ("algo criativo com uma amiga...") não casam com nenhum nome.
export function restaurantesDoTexto<T extends RestauranteBuscavel>(texto: string, lista: T[]): T[] {
  const q = normalizar(texto);
  if (q.length < MIN_LETRAS) return [];
  const palavras = q.split(" ").filter((p) => p.length >= MIN_LETRAS);
  return lista
    .filter((r) => {
      const nome = normalizar(r.name);
      return nome.includes(q) || (palavras.length > 0 && palavras.every((p) => nome.includes(p)));
    })
    .slice(0, MAX_RESULTADOS);
}
