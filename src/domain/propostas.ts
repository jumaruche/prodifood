// Oportunidades e propostas geradas por regras e modelo de texto. NÃO é IA generativa:
// o Incremento 3 poderá produzir o mesmo formato de Proposta, com origem "ia".
import type { DemandaDaAtividade, Sinal } from "./demanda";
import { dataLocal, diaDaSemana, inicioDoHorario, proximaData, somarDias } from "./horarios";
import { ehOciosa, JANELAS, ocupacaoHabitual, type Disponibilidade, type Janela } from "./janelas";
import { combinarProdutores, type AvaliacaoDoProdutor, type Produtor } from "./produtores";
import { simular, type EntradaSimulacao } from "./simulador";
import { DIAS_DA_SEMANA, PERIODOS, type Periodo } from "./vocabulario";

export const TAXA_HIPOTETICA_BPS = 1200;
export const CAPACIDADE_SUGERIDA = 20;
// Antecedência mínima da data sugerida, para haver tempo de formar o grupo.
export const DIAS_ATE_A_SUGESTAO = 7;
// Semanas examinadas até achar uma data com vagas e produtor livre.
export const SEMANAS_PARA_SUGERIR = 4;

const ALIMENTACAO_CENTS: Record<string, number> = {
  "Arte e artesanato": 3500,
  "Música ao vivo": 4000,
  "Oficinas culinárias": 3000,
  Degustação: 2500,
  "Cultura e gastronomia": 3000,
  "Jogos e socialização": 2000,
};
export const alimentacaoSugerida = (categoria: string) => ALIMENTACAO_CENTS[categoria] ?? 3000;

const HORA_TIPICA: Record<string, string> = { "Música ao vivo": "20:00", Degustação: "15:00" };

export interface SugestaoDeJanela {
  diaSemana: number;
  data: string;
  janela: Janela;
  ocupacao: number;
  interessesNaJanela: number;
}

// Experiência futura e ativa do próprio restaurante com a mesma atividade.
export interface EmCartaz {
  ref: string;
  titulo: string;
  origem: "catalog" | "partner";
  data: string;
  diaSemana: number;
  janela: Janela;
}

export function emCartazDa(
  experiencias: { ref: string; titulo: string; origem: "catalog" | "partner"; atividade: string; inicio: Date; situacao: string }[],
  atividade: string,
  agora: Date,
): EmCartaz[] {
  return experiencias
    .filter((e) => e.atividade === atividade && e.situacao !== "cancelled" && e.inicio > agora)
    .flatMap((e) => {
      const data = dataLocal(e.inicio);
      const janela = JANELAS.find((j) => inicioDoHorario(data, j.inicio).getTime() === e.inicio.getTime());
      return janela
        ? [{ ref: e.ref, titulo: e.titulo, origem: e.origem, data, diaSemana: diaDaSemana(data), janela }]
        : [];
    });
}

// O mesmo dia da semana e período já têm oferta: não é uma oportunidade nova.
export const jaOfertado = (emCartaz: EmCartaz[], diaSemana: number, periodo: Periodo) =>
  emCartaz.some((c) => c.diaSemana === diaSemana && c.janela.periodo === periodo);

// Entre as janelas ociosas, escolhe a que mais coincide com o que foi pedido.
export function sugerirJanela(
  slug: string,
  categoria: string,
  sinais: Pick<Sinal, "diaSemana" | "periodo">[],
  agora: Date,
  excluir: (diaSemana: number, periodo: Periodo) => boolean = () => false,
): SugestaoDeJanela | null {
  const candidatas = [0, 1, 2, 3, 4, 5, 6].flatMap((diaSemana) =>
    JANELAS.map((janela) => ({
      diaSemana,
      janela,
      ocupacao: ocupacaoHabitual(slug, diaSemana, janela.inicio),
      interessesNaJanela: sinais.filter((s) => s.diaSemana === diaSemana && s.periodo === janela.periodo)
        .length,
      mesmoPeriodo: sinais.filter((s) => s.periodo === janela.periodo).length,
      tipica: janela.inicio === (HORA_TIPICA[categoria] ?? "18:00") ? 1 : 0,
    })),
  );
  const melhor = candidatas
    .filter((c) => ehOciosa(c.ocupacao) && !excluir(c.diaSemana, c.janela.periodo))
    .sort(
      (a, b) =>
        b.interessesNaJanela - a.interessesNaJanela ||
        b.mesmoPeriodo - a.mesmoPeriodo ||
        b.tipica - a.tipica ||
        a.ocupacao - b.ocupacao,
    )[0];
  if (!melhor) return null;
  return {
    diaSemana: melhor.diaSemana,
    data: proximaData(melhor.diaSemana, agora, DIAS_ATE_A_SUGESTAO),
    janela: melhor.janela,
    ocupacao: melhor.ocupacao,
    interessesNaJanela: melhor.interessesNaJanela,
  };
}

// Valores hipotéticos iniciais, todos editáveis pelo parceiro.
export function entradaSugerida(
  demanda: Pick<DemandaDaAtividade, "categoria" | "medianaCents">,
  produtor: Produtor,
  livres: number,
): EntradaSimulacao {
  const capacidade = Math.max(1, Math.min(CAPACIDADE_SUGERIDA, produtor.capacityMax, livres));
  return {
    precoCents: demanda.medianaCents || 10_000,
    participantes: Math.round(capacidade * 0.8),
    capacidade,
    alimentacaoCents: alimentacaoSugerida(demanda.categoria),
    materiaisCents: produtor.materialCostCents,
    materiaisInclusos: false,
    cacheCents: produtor.feeCents,
    outrosCents: 0,
    taxaBps: TAXA_HIPOTETICA_BPS,
  };
}

export type Viabilidade =
  | "viavel"
  | "apertada"
  | "inviavel"
  | "sem_produtor"
  | "produtor_ocupado"
  | "sem_espaco"
  | "em_cartaz";

export interface Oportunidade {
  demanda: DemandaDaAtividade;
  sugestao: SugestaoDeJanela;
  disponibilidade: Disponibilidade;
  produtores: AvaliacaoDoProdutor[];
  escolhido: AvaliacaoDoProdutor | null;
  viabilidade: Viabilidade;
  minimo: number | null;
  // Ofertas ativas da mesma atividade e interesses cujo horário ainda não tem oferta.
  emCartaz: EmCartaz[];
  semOferta: number;
}

export function montarOportunidade(
  restaurante: { slug: string; neighborhood: string },
  demanda: DemandaDaAtividade,
  sinais: Sinal[],
  produtores: Produtor[],
  disponibilidade: (data: string, janela: Janela) => Disponibilidade,
  agora: Date,
  // Produtores que já têm evento no horário: continuam na comparação, mas não são escolhidos.
  ocupados: (data: string, janela: Janela) => ReadonlySet<string> = () => new Set(),
  emCartaz: EmCartaz[] = [],
): Oportunidade | null {
  const doTema = sinais.filter((s) => s.regiao === restaurante.neighborhood && s.atividade === demanda.atividade);
  const excluir = (diaSemana: number, periodo: Periodo) => jaOfertado(emCartaz, diaSemana, periodo);
  const restantes = doTema.filter((s) => !excluir(s.diaSemana, s.periodo));
  const sugestao = sugerirJanela(restaurante.slug, demanda.categoria, restantes, agora, excluir);
  const atual = emCartaz[0];
  // Com a atividade em cartaz, só há nova oportunidade se alguém pede outro horário ocioso.
  if (atual && (!sugestao || sugestao.interessesNaJanela === 0))
    return {
      demanda,
      sugestao: {
        diaSemana: atual.diaSemana,
        data: atual.data,
        janela: atual.janela,
        ocupacao: ocupacaoHabitual(restaurante.slug, atual.diaSemana, atual.janela.inicio),
        interessesNaJanela: doTema.filter((s) => s.diaSemana === atual.diaSemana && s.periodo === atual.janela.periodo)
          .length,
      },
      disponibilidade: disponibilidade(atual.data, atual.janela),
      produtores: [],
      escolhido: null,
      viabilidade: "em_cartaz",
      minimo: null,
      emCartaz,
      semOferta: restantes.length,
    };
  if (!sugestao) return null;
  const avaliacoes = combinarProdutores(produtores, {
    atividade: demanda.atividade,
    regiao: restaurante.neighborhood,
    diaSemana: sugestao.diaSemana,
    periodo: sugestao.janela.periodo,
    precoCents: demanda.medianaCents,
    alimentacaoCents: alimentacaoSugerida(demanda.categoria),
    taxaBps: TAXA_HIPOTETICA_BPS,
  });
  const compativeis = avaliacoes.filter((a) => a.situacao !== "rejeitado");
  const naData = (data: string) => {
    const noHorario = ocupados(data, sugestao.janela);
    return {
      data,
      vagas: disponibilidade(data, sugestao.janela),
      escolhido: compativeis.find((a) => !noHorario.has(a.produtor.id)) ?? null,
    };
  };
  // Primeira semana com vagas e produtor livre; sem nenhuma, mostra a data original e o motivo.
  const datas = Array.from({ length: SEMANAS_PARA_SUGERIR }, (_, i) => naData(somarDias(sugestao.data, 7 * i)));
  const { data, vagas, escolhido } = datas.find((d) => d.escolhido && d.vagas.livres > 0) ?? datas[0]!;
  let viabilidade: Viabilidade = compativeis.length > 0 ? "produtor_ocupado" : "sem_produtor";
  let minimo: number | null = null;
  if (escolhido) {
    const entrada = entradaSugerida(demanda, escolhido.produtor, vagas.livres);
    const s = simular(entrada)!;
    minimo = s.minimoEconomico;
    if (vagas.livres === 0) viabilidade = "sem_espaco";
    else if (s.motivoInviavel) viabilidade = "inviavel";
    else viabilidade = minimo! > entrada.participantes ? "apertada" : "viavel";
  }
  return {
    demanda,
    sugestao: { ...sugestao, data },
    disponibilidade: vagas,
    produtores: avaliacoes,
    escolhido,
    viabilidade,
    minimo,
    emCartaz,
    semOferta: restantes.length,
  };
}

export interface Proposta {
  origem: "modelo" | "ia";
  titulo: string;
  descricao: string;
  incluso: string;
  justificativa: string;
  limitacoes: string[];
  rejeitados: { produtor: string; motivo: string }[];
}

const TITULOS: Record<string, string> = {
  Cerâmica: "Café & Cerâmica",
  Pintura: "Café & Pintura",
  Crochê: "Café & Crochê",
  Bordado: "Café & Bordado",
  Jazz: "Jazz à luz de velas",
  MPB: "MPB à mesa",
  Acústico: "Noite acústica",
  Massas: "Oficina de massas artesanais",
  Pizzas: "Oficina de pizza",
  Doces: "Oficina de doces",
  Cafés: "Do grão à xícara",
  Chocolates: "Degustação de chocolates",
  Queijos: "Queijos da casa",
  Harmonizações: "Entre taças e sabores",
  "Gastronomia regional": "Sabores de São Paulo",
  "Tradições locais": "Tradições à mesa",
  "Jogos de tabuleiro": "Noite de tabuleiro",
  "Atividades coletivas": "Mesa coletiva",
};

const DESCRICOES: Record<string, string> = {
  "Arte e artesanato": "para aprender e criar com as mãos, com café e quitutes na mesa",
  "Música ao vivo": "de música ao vivo na mesa da casa",
  "Oficinas culinárias": "de cozinha em grupo, para preparar e provar",
  Degustação: "de degustação guiada para conhecer sabores",
  "Cultura e gastronomia": "de histórias e pratos que contam a cidade",
  "Jogos e socialização": "para jogar e conhecer gente, sozinho ou em grupo",
};

const MOMENTO = { manha: "Uma manhã", tarde: "Uma tarde", noite: "Uma noite" };

export function gerarPropostaPorModelo(
  restaurante: { name: string; neighborhood: string },
  op: Pick<Oportunidade, "demanda" | "sugestao" | "produtores">,
  produtor: Produtor,
): Proposta {
  const { demanda, sugestao } = op;
  const periodo = PERIODOS[sugestao.janela.periodo].toLowerCase();
  const dia = DIAS_DA_SEMANA[sugestao.diaSemana];
  return {
    origem: "modelo",
    titulo: TITULOS[demanda.atividade] ?? `${demanda.atividade} na ${restaurante.name}`,
    descricao: `${MOMENTO[sugestao.janela.periodo]} ${DESCRICOES[demanda.categoria] ?? "de convivência à mesa"}.`,
    incluso: produtor.suppliesMaterials
      ? `Condução e materiais por ${produtor.name}. Alimentação servida pela casa.`
      : `Condução por ${produtor.name}. Materiais e alimentação por conta da casa.`,
    justificativa:
      `${demanda.interesses} ${demanda.interesses === 1 ? "interesse" : "interesses"} em ${restaurante.neighborhood} (${demanda.potencial} ${demanda.potencial === 1 ? "participante potencial" : "participantes potenciais"}); ` +
      `${sugestao.interessesNaJanela} ${sugestao.interessesNaJanela === 1 ? "pede" : "pedem"} ${dia}, ${periodo}. A janela costuma ter ${sugestao.ocupacao}% de ocupação. ` +
      (produtor.suppliesMaterials ? "O produtor fornece os materiais." : "A casa precisa providenciar os materiais."),
    limitacoes: [
      "Base de demanda e ocupação sintéticas.",
      "Interesse registrado não garante compra.",
      "A estimativa não considera canibalização de vagas que seriam vendidas de qualquer forma.",
    ],
    rejeitados: op.produtores
      .filter((a) => a.situacao === "rejeitado")
      .map((a) => ({ produtor: a.produtor.name, motivo: a.regras.find((r) => !r.ok)!.texto })),
  };
}
