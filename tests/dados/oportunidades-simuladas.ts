// Apoio dos testes de demanda: aplica as regras reais do domínio (demanda, janelas, produtores, simulador)
// ao catálogo versionado, sem banco. Simula uma sessão nova: as 8 experiências do catálogo já gravadas,
// ocupando vagas e deixando suas atividades "em cartaz" nos restaurantes que as hospedam.
import { restaurantes } from "../../scripts/dados/catalogo.mjs";
import { produtores } from "../../scripts/dados/crescer.mjs";
import { MODELOS } from "@/domain/catalogoExperiencias";
import { agregarDemanda, type Sinal } from "@/domain/demanda";
import { inicioDoHorario, proximaData } from "@/domain/horarios";
import { disponibilidadeNaJanela, janelaPorInicio, type Janela } from "@/domain/janelas";
import { montarOportunidade, type EmCartaz } from "@/domain/propostas";

export interface LinhaDeSinal {
  region: string;
  activity: string;
  profileKey: string;
  people: number;
  budgetCents: number;
  weekday: number;
  period: string;
}

export interface ResultadoDaCombinacao {
  casa: string;
  bairro: string;
  atividade: string;
  interesses: number;
  potencial: number;
  medianaCents: number;
  viabilidade: string;
  diaSemana: number | null;
  janela: string | null;
  produtor: string | null;
  minimo: number | null;
  livres: number | null;
}

export const AGORA_DE_REFERENCIA = new Date("2026-12-07T15:00:00Z");

export function avaliarOportunidades(linhas: LinhaDeSinal[], agora = AGORA_DE_REFERENCIA): ResultadoDaCombinacao[] {
  const sinais: Sinal[] = linhas.map((s) => ({
    perfil: s.profileKey,
    regiao: s.region,
    atividade: s.activity,
    pessoas: s.people,
    orcamentoCents: s.budgetCents,
    diaSemana: s.weekday,
    periodo: s.period as Sinal["periodo"],
    daSessao: false,
  }));
  const ocorrencias = MODELOS.map((m) => {
    const data = proximaData(m.diaSemana, agora, 3);
    return { m, data, janela: janelaPorInicio(m.inicio)!, inicio: inicioDoHorario(data, m.inicio), fim: inicioDoHorario(data, m.fim) };
  });
  const saida: ResultadoDaCombinacao[] = [];
  for (const r of restaurantes) {
    const daCasa = ocorrencias.filter((o) => o.m.restaurante === r.slug);
    const alocacoes = daCasa.map((o) => ({ inicio: o.inicio, fim: o.fim, capacidade: o.m.capacidade }));
    const disponibilidade = (data: string, janela: Janela) => disponibilidadeNaJanela(r, data, janela, [], alocacoes);
    for (const d of agregarDemanda(sinais, r.neighborhood).atividades) {
      const emCartaz: EmCartaz[] = daCasa
        .filter((o) => o.m.atividade === d.atividade)
        .map((o) => ({ ref: o.m.slug, titulo: o.m.titulo, origem: "catalog", data: o.data, diaSemana: o.m.diaSemana, janela: o.janela }));
      const op = montarOportunidade(r, d, sinais, produtores, disponibilidade, agora, () => new Set(), emCartaz);
      saida.push({
        casa: r.slug,
        bairro: r.neighborhood,
        atividade: d.atividade,
        interesses: d.interesses,
        potencial: d.potencial,
        medianaCents: d.medianaCents,
        viabilidade: op?.viabilidade ?? "sem_oportunidade",
        diaSemana: op?.sugestao.diaSemana ?? null,
        janela: op?.sugestao.janela.inicio ?? null,
        produtor: op?.escolhido?.produtor.slug ?? null,
        minimo: op?.minimo ?? null,
        livres: op?.disponibilidade.livres ?? null,
      });
    }
  }
  return saida;
}

export const chaveDaCombinacao = (o: Pick<ResultadoDaCombinacao, "casa" | "atividade">) => `${o.casa}|${o.atividade}`;
