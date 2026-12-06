// Combinação de produtores por regras explícitas (GRO-03). Cada recusa informa a regra violada.
import { reais } from "./formatos";
import { simular } from "./simulador";
import { DIAS_DA_SEMANA, PERIODOS, type Periodo } from "./vocabulario";

export interface Produtor {
  id: string;
  slug: string;
  name: string;
  activities: string[];
  regions: string[];
  weekdays: number[];
  periods: string[];
  capacityMax: number;
  suppliesMaterials: boolean;
  materialCostCents: number;
  feeCents: number;
  photo: string | null;
  // Incremento 5: campos do produtor cadastrado na sessão (opcionais na base sintética).
  workspaceId?: string | null;
  description?: string | null;
  capacityMin?: number | null;
  durationMin?: number | null;
  infrastructure?: string[];
  acceptsProposals?: boolean;
}

export interface PedidoDeProdutor {
  atividade: string;
  regiao: string;
  diaSemana: number;
  periodo: Periodo;
  precoCents: number;
  alimentacaoCents: number;
  taxaBps: number;
}

export type SituacaoDoProdutor = "compativel" | "ressalva" | "rejeitado";
export type MotivoDeRejeicao = "regiao" | "disponibilidade" | "capacidade" | "contribuicao" | "indisponivel";

export interface AvaliacaoDoProdutor {
  produtor: Produtor;
  situacao: SituacaoDoProdutor;
  motivo: MotivoDeRejeicao | null;
  regras: { ok: boolean; texto: string }[];
  minimoEstimado: number | null;
}

export const atendeAgenda = (p: Produtor, diaSemana: number, periodo: Periodo) =>
  p.weekdays.includes(diaSemana) && p.periods.includes(periodo);

export function avaliarProdutor(p: Produtor, pedido: PedidoDeProdutor): AvaliacaoDoProdutor {
  const regiao = p.regions.includes(pedido.regiao);
  const agenda = atendeAgenda(p, pedido.diaSemana, pedido.periodo);
  const base = simular({
    precoCents: pedido.precoCents,
    participantes: p.capacityMax,
    capacidade: p.capacityMax,
    alimentacaoCents: pedido.alimentacaoCents,
    materiaisCents: p.materialCostCents,
    materiaisInclusos: false,
    cacheCents: p.feeCents,
    outrosCents: 0,
    taxaBps: pedido.taxaBps,
  });
  const minimo = base?.minimoEconomico ?? null;
  const contribui = minimo !== null;
  const comporta = minimo !== null && minimo <= p.capacityMax;
  const quando = `${DIAS_DA_SEMANA[pedido.diaSemana]}, ${PERIODOS[pedido.periodo].toLowerCase()}`;
  const recebe = p.acceptsProposals !== false;

  const regras = [
    { ok: true, texto: `Atividade: ${pedido.atividade.toLowerCase()}` },
    { ok: recebe, texto: recebe ? "Recebendo propostas" : "Não está recebendo propostas no momento" },
    { ok: regiao, texto: regiao ? `Atende ${pedido.regiao}` : `Atende somente ${p.regions.join(", ")}` },
    {
      ok: agenda,
      texto: agenda
        ? `Disponível: ${quando}`
        : `Não atende ${quando}. Agenda: ${p.weekdays.map((d) => DIAS_DA_SEMANA[d]).join(", ")}`,
    },
    {
      ok: comporta,
      texto: !contribui
        ? `Com o preço de ${reais(pedido.precoCents)}, cada participante não cobre os custos variáveis`
        : comporta
          ? `Atende até ${p.capacityMax} participantes (mínimo estimado: ${minimo})`
          : `Máximo de ${p.capacityMax}; com o cachê dele, o mínimo econômico seria ${minimo}`,
    },
    {
      ok: p.suppliesMaterials,
      texto: p.suppliesMaterials
        ? p.materialCostCents
          ? `Fornece os materiais: ${reais(p.materialCostCents)} por pessoa, pagos ao produtor`
          : "Fornece o necessário, sem custo de materiais à parte"
        : `Não fornece materiais: a casa compraria, cerca de ${reais(p.materialCostCents)} por pessoa`,
    },
  ];

  const motivo: MotivoDeRejeicao | null = !recebe
    ? "indisponivel"
    : !regiao
    ? "regiao"
    : !agenda
      ? "disponibilidade"
      : !contribui
        ? "contribuicao"
        : !comporta
          ? "capacidade"
          : null;
  return {
    produtor: p,
    situacao: motivo ? "rejeitado" : p.suppliesMaterials ? "compativel" : "ressalva",
    motivo,
    regras,
    minimoEstimado: minimo,
  };
}

const ORDEM: Record<SituacaoDoProdutor, number> = { compativel: 0, ressalva: 1, rejeitado: 2 };

// Considera apenas quem oferece a atividade. Compatíveis que fornecem materiais vêm primeiro.
export function combinarProdutores(produtores: Produtor[], pedido: PedidoDeProdutor) {
  return produtores
    .filter((p) => p.activities.includes(pedido.atividade))
    .map((p) => avaliarProdutor(p, pedido))
    .sort(
      (a, b) =>
        ORDEM[a.situacao] - ORDEM[b.situacao] ||
        (a.minimoEstimado ?? Infinity) - (b.minimoEstimado ?? Infinity) ||
        a.produtor.name.localeCompare(b.produtor.name),
    );
}
