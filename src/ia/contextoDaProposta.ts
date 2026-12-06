// Monta, no servidor, os fatos que a IA 2 pode usar. Tudo vem de registros e cálculos do sistema:
// nada do que o navegador enviou entra além de identificadores que são revalidados aqui.
import { createHash } from "node:crypto";
import { hora } from "@/domain/formatos";
import { diaDaSemana, ehData } from "@/domain/horarios";
import { janelaPorInicio, ocupacaoHabitual, type Janela } from "@/domain/janelas";
import type { carregarPainel } from "@/domain/painel";
import { combinarProdutores, type Produtor } from "@/domain/produtores";
import { alimentacaoSugerida, entradaSugerida, TAXA_HIPOTETICA_BPS } from "@/domain/propostas";
import { simular } from "@/domain/simulador";
import { DIAS_DA_SEMANA, PERIODOS } from "@/domain/vocabulario";
import type { EntradaDaProposta } from "./proposta";

type Painel = Awaited<ReturnType<typeof carregarPainel>>;

export interface PropostaPreparada {
  entrada: EntradaDaProposta;
  chave: string;
  produtor: Produtor;
  data: string;
  janela: Janela;
}

export function prepararProposta(
  p: Painel,
  q: { atividade: string; produtor: string; data: string; inicio: string },
): PropostaPreparada | null {
  const r = p.restaurante;
  const demanda = p.demanda.atividades.find((d) => d.atividade === q.atividade);
  const produtor = p.produtores.find((x) => x.slug === q.produtor);
  const janela = janelaPorInicio(q.inicio);
  if (!demanda || !produtor || !janela || !ehData(q.data)) return null;

  const dia = diaDaSemana(q.data);
  const pedido = {
    atividade: demanda.atividade,
    regiao: r.neighborhood,
    diaSemana: dia,
    periodo: janela.periodo,
    precoCents: demanda.medianaCents,
    alimentacaoCents: alimentacaoSugerida(demanda.categoria),
    taxaBps: TAXA_HIPOTETICA_BPS,
  };
  const avaliacoes = combinarProdutores(p.produtores, pedido);
  const { disponibilidade } = p.janelaEm(q.data, janela);
  const sinais = p.sinais.filter((s) => s.regiao === r.neighborhood && s.atividade === demanda.atividade);
  const sugerida = entradaSugerida(demanda, produtor, disponibilidade.livres);
  const sim = simular(sugerida);
  const reais = (cents: number) => cents / 100;

  const descartados = avaliacoes
    .filter((a) => a.situacao === "rejeitado" && a.produtor.id !== produtor.id)
    .map((a, i) => ({
      id: `d${i + 1}`,
      produtor: a.produtor.name,
      regraViolada: a.regras.find((x) => !x.ok)?.texto ?? "Regra de compatibilidade não atendida",
    }));

  const entrada: EntradaDaProposta = {
    casa: {
      nome: r.name,
      regiao: r.neighborhood,
      ocupacaoHabitualPct: ocupacaoHabitual(r.slug, dia, janela.inicio),
      vagasLivresNaData: disponibilidade.livres,
    },
    demanda: {
      atividade: demanda.atividade,
      categoria: demanda.categoria,
      interesses: demanda.interesses,
      consumidoresUnicos: demanda.consumidores,
      participantesPotenciais: demanda.potencial,
      orcamentoMedianoReais: reais(demanda.medianaCents),
      pedemNesteDiaEPeriodo: sinais.filter((s) => s.diaSemana === dia && s.periodo === janela.periodo).length,
    },
    horario: {
      diaDaSemana: DIAS_DA_SEMANA[dia]!,
      periodo: PERIODOS[janela.periodo].toLowerCase(),
      data: q.data,
      janela: `${hora(janela.inicio)} às ${hora(janela.fim)}`,
    },
    produtor: { nome: produtor.name, forneceMateriais: produtor.suppliesMaterials, atividades: produtor.activities },
    estimativa: {
      precoSugeridoReais: reais(sugerida.precoCents),
      participantesEstimados: sugerida.participantes,
      capacidade: sugerida.capacidade,
      minimoEconomico: sim?.minimoEconomico ?? null,
      contribuicaoEstimadaReais: reais(sim?.contribuicaoCents ?? 0),
    },
    descartados,
    restricoes: [
      "Demanda e ocupação são sintéticas, criadas para a demonstração.",
      "Interesse registrado não garante compra.",
      "Preço, cachê e taxa são hipóteses editáveis pelo restaurante.",
    ],
  };
  const chave = createHash("sha256")
    .update([r.slug, demanda.atividade, produtor.slug, q.data, janela.inicio].join("|"))
    .digest("hex")
    .slice(0, 32);
  return { entrada, chave, produtor, data: q.data, janela };
}
