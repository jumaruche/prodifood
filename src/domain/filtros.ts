import { aceitaReserva, janelaDeDatas, MAX_PESSOAS, type Horario } from "./horarios";

export const BAIRROS = ["Pinheiros", "Vila Madalena", "Vila Mariana", "Moema", "Itaim Bibi", "Santana"];
export const ORCAMENTOS = [50, 80, 130, 200];
// Sugestões de atalho. O valor informado pelo consumidor é preservado, sem arredondar para uma faixa.
export const ORCAMENTO_MINIMO = 20;
export const ORCAMENTO_MAXIMO = 1000;
export const ehOrcamento = (n: number) => Number.isInteger(n) && n >= ORCAMENTO_MINIMO && n <= ORCAMENTO_MAXIMO;
export const opcoesDeOrcamento = (atual?: number) =>
  atual && !ORCAMENTOS.includes(atual) ? [...ORCAMENTOS, atual].sort((a, b) => a - b) : ORCAMENTOS;
export const OCASIOES: Record<string, string> = {
  "almoco-rapido": "Almoço rápido",
  comemorar: "Comemorar",
  "de-viagem": "De viagem",
  "em-grupo": "Em grupo",
};

export interface Filtros {
  data: string;
  pessoas: number;
  bairro?: string;
  orcamento?: number;
  periodo?: "almoco" | "jantar";
  ocasiao?: string;
}

export type Parametros = Record<string, string | string[] | undefined>;

// Entrada da URL é tratada como não confiável: valores fora das listas são descartados.
export function lerFiltros(parametros: Parametros, agora: Date): Filtros {
  const um = (nome: string) => {
    const v = parametros[nome];
    return typeof v === "string" ? v : undefined;
  };
  const datas = janelaDeDatas(agora);
  const data = um("data");
  const pessoas = Number(um("pessoas"));
  const orcamento = Number(um("orcamento"));
  const bairro = um("bairro");
  const periodo = um("periodo");
  const ocasiao = um("ocasiao");
  return {
    data: data && datas.includes(data) ? data : datas[0]!,
    pessoas: Number.isInteger(pessoas) && pessoas >= 1 && pessoas <= MAX_PESSOAS ? pessoas : 2,
    bairro: bairro && BAIRROS.includes(bairro) ? bairro : undefined,
    orcamento: ehOrcamento(orcamento) ? orcamento : undefined,
    periodo: periodo === "almoco" || periodo === "jantar" ? periodo : undefined,
    ocasiao: ocasiao && Object.hasOwn(OCASIOES, ocasiao) ? ocasiao : undefined,
  };
}

export interface RestauranteFiltravel {
  neighborhood: string;
  pricePerPersonCents: number;
  tags: string[];
}

// Todos os filtros são obrigatórios: só aparece o que atende a cada um deles.
export function aplicarFiltros<R extends RestauranteFiltravel>(
  itens: { restaurante: R; horarios: Horario[] }[],
  filtros: Filtros,
  agora: Date,
) {
  return itens
    .filter(
      ({ restaurante: r }) =>
        (!filtros.bairro || r.neighborhood === filtros.bairro) &&
        (!filtros.orcamento || r.pricePerPersonCents <= filtros.orcamento * 100) &&
        (!filtros.ocasiao || r.tags.includes(filtros.ocasiao)),
    )
    .map(({ restaurante, horarios }) => ({
      restaurante,
      horarios: horarios.filter(
        (h) =>
          aceitaReserva(h, filtros.pessoas, agora) &&
          (!filtros.periodo || h.hora < "17:00" === (filtros.periodo === "almoco")),
      ),
    }))
    .filter((item) => item.horarios.length > 0);
}
