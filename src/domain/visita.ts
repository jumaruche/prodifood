// Regras determinísticas da visita: transporte simulado, chegada prevista e início sugerido do preparo.
// Nenhum valor aqui vem de API externa; duração e custo são hipóteses fictícias e reproduzíveis.

export const ATRASOS = [0, 10, 20, 30] as const;
export const MAX_ATRASO = 30;
export const MAX_POR_PRATO = 8;

export const PAGAMENTOS = ["local", "antecipado"] as const;
export type Pagamento = (typeof PAGAMENTOS)[number];

export const TRANSPORTES = ["proprio", "uberx", "comfort"] as const;
export type Transporte = (typeof TRANSPORTES)[number];

export const NOME_DO_TRANSPORTE: Record<"uberx" | "comfort", string> = { uberx: "UberX", comfort: "Comfort" };

function semente(texto: string): number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export interface EstimativaDeTransporte {
  minutos: number;
  custoCents: number;
}

// Origem e destino são demonstrativos; nada é pedido ao consumidor. Duração entre 12 e 35 minutos.
export function estimarTransporte(slug: string, categoria: "uberx" | "comfort"): EstimativaDeTransporte {
  const minutos = 12 + (semente(`transporte|${slug}`) % 24);
  const uberx = Math.round((900 + minutos * 85) / 10) * 10;
  return { minutos, custoCents: categoria === "uberx" ? uberx : Math.round((uberx * 1.3) / 10) * 10 };
}

export interface ItemDePrato {
  quantidade: number;
  precoCents: number;
  preparoMin: number;
}

export const totalDosPratos = (itens: ItemDePrato[]) =>
  itens.reduce((soma, i) => soma + i.quantidade * i.precoCents, 0);

export const quantidadeDePratos = (itens: ItemDePrato[]) => itens.reduce((soma, i) => soma + i.quantidade, 0);

export interface Planejamento {
  /** Horário reservado, preservado mesmo com atraso. */
  horarioReservado: Date;
  /** Reservado menos a duração do transporte; nulo quando a pessoa vai por conta própria. */
  saidaSugerida: Date | null;
  /** Horário reservado mais o atraso informado. */
  chegadaPrevista: Date;
  /** Chegada prevista menos o maior tempo de preparo; nulo sem pedido antecipado. */
  inicioSugerido: Date | null;
  /** Planejamento original: horário reservado menos o maior preparo. Nunca muda. */
  inicioOriginal: Date | null;
  /** Planejamento atualizado pelo atraso informado até agora: chegada prevista menos o maior preparo. */
  inicioAtualizado: Date | null;
  /** Planejamento que valia quando o restaurante confirmou o início. Depois disso, atrasos não o alteram. */
  inicioConfirmado: Date | null;
  /** O que está em vigor: o confirmado, se já houve confirmação; senão, o atualizado. */
  inicioVigente: Date | null;
}

const minutos = (n: number) => n * 60_000;

// O cálculo assume pratos em paralelo e não considera quantidade nem fila: não garante comida pronta.
export function planejar(entrada: {
  horarioReservado: Date;
  atrasoMin: number;
  transporteMin: number | null;
  itens: ItemDePrato[];
  /** Planejamento vigente gravado na confirmação do início do preparo, quando já ocorreu. */
  inicioConfirmado?: Date | null;
}): Planejamento {
  const { horarioReservado, atrasoMin, transporteMin, itens } = entrada;
  const inicioConfirmado = itens.length > 0 ? (entrada.inicioConfirmado ?? null) : null;
  const chegadaPrevista = new Date(horarioReservado.getTime() + minutos(atrasoMin));
  const maiorPreparo = itens.reduce((maior, i) => Math.max(maior, i.preparoMin), 0);
  const inicioAtualizado = itens.length > 0 ? new Date(chegadaPrevista.getTime() - minutos(maiorPreparo)) : null;
  return {
    horarioReservado,
    // A saída é a sugestão original, calculada sobre o horário reservado. O atraso não reagenda o transporte.
    saidaSugerida: transporteMin ? new Date(horarioReservado.getTime() - minutos(transporteMin)) : null,
    chegadaPrevista,
    inicioSugerido: inicioAtualizado,
    inicioOriginal: itens.length > 0 ? new Date(horarioReservado.getTime() - minutos(maiorPreparo)) : null,
    inicioAtualizado,
    inicioConfirmado,
    inicioVigente: inicioConfirmado ?? inicioAtualizado,
  };
}

export interface PratoPedido {
  prato: string;
  quantidade: number;
}

// Lê "idDoPrato:quantidade" vindo do formulário. Entradas inválidas invalidam o pedido inteiro.
export function lerPratos(valores: string[]): PratoPedido[] | null {
  const vistos = new Set<string>();
  const lista: PratoPedido[] = [];
  for (const v of valores) {
    const [prato, texto, resto] = v.split(":");
    const quantidade = Number(texto);
    if (!prato || resto !== undefined || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAX_POR_PRATO)
      return null;
    if (vistos.has(prato)) return null;
    vistos.add(prato);
    lista.push({ prato, quantidade });
  }
  return lista;
}

export type EstadoDoPreparo = "waiting" | "preparing" | "ready" | "delivered" | "cancelled";
export const ETAPAS_DO_PREPARO: { estado: Exclude<EstadoDoPreparo, "cancelled">; nome: string }[] = [
  { estado: "waiting", nome: "Aguardando" },
  { estado: "preparing", nome: "Preparando" },
  { estado: "ready", nome: "Pronto" },
  { estado: "delivered", nome: "Entregue" },
];

export type EstadoDoPagamento = "on_site" | "paid" | "refunded" | "refund_review" | "refund_denied";
export const NOME_DO_PAGAMENTO: Record<EstadoDoPagamento, string> = {
  on_site: "No restaurante",
  paid: "Pago · simulação",
  refunded: "Estorno simulado",
  refund_review: "Estorno em avaliação",
  refund_denied: "Estorno recusado · pagamento mantido",
};
