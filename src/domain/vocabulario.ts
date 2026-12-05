// Vocabulário controlado de interesses e experiências. Sem texto livre: é o que permite
// agregar, deduplicar e combinar por regras (e, no Incremento 3, validar a saída da IA).
export const CATEGORIAS: Record<string, readonly string[]> = {
  "Arte e artesanato": ["Cerâmica", "Pintura", "Crochê", "Bordado"],
  "Música ao vivo": ["Jazz", "MPB", "Acústico"],
  "Oficinas culinárias": ["Massas", "Pizzas", "Doces"],
  Degustação: ["Cafés", "Chocolates", "Queijos", "Harmonizações"],
  "Cultura e gastronomia": ["Gastronomia regional", "Tradições locais"],
  "Jogos e socialização": ["Jogos de tabuleiro", "Atividades coletivas"],
};

export const ATIVIDADES: readonly string[] = Object.values(CATEGORIAS).flat();

export const categoriaDa = (atividade: string) =>
  Object.keys(CATEGORIAS).find((c) => CATEGORIAS[c]!.includes(atividade));

export const PERIODOS = { manha: "Manhã", tarde: "Tarde", noite: "Noite" } as const;
export type Periodo = keyof typeof PERIODOS;
export const ehPeriodo = (v: string): v is Periodo => Object.hasOwn(PERIODOS, v);

// Índices de Date.getUTCDay: 0 é domingo.
export const DIAS_DA_SEMANA = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
] as const;
