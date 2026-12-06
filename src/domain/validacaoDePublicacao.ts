// Condições de publicação (GRO-06). A tela mostra a lista; o servidor a recalcula antes de gravar.
import {
  ANTECEDENCIA_MINIMA_EM_HORAS,
  prazoDeConfirmacao,
  prazoPermitePublicar,
  PRAZOS_EM_HORAS,
} from "./eventos";
import { dataLocal, ehData, inicioDoHorario, somarDias, diaDaSemana } from "./horarios";
import type { Janela } from "./janelas";
import { atendeAgenda, type Produtor } from "./produtores";
import { minimoAceito, simular, type EntradaSimulacao } from "./simulador";

export const DIAS_PARA_PUBLICAR = 60;

export interface PropostaParaPublicar {
  titulo: string;
  descricao: string;
  incluso: string;
  atividade: string;
  data: string;
  janela: Janela;
  entrada: EntradaSimulacao;
  minimo: number;
  prazoHoras: number;
}

export interface ContextoDePublicacao {
  regiao: string;
  produtor: Produtor;
  livresNaJanela: number;
  produtorOcupado: boolean;
}

export interface Verificacao {
  codigo:
    | "texto"
    | "data"
    | "preco"
    | "produtor"
    | "agenda"
    | "capacidade_produtor"
    | "capacidade_janela"
    | "viabilidade"
    | "minimo"
    | "prazo";
  ok: boolean;
  texto: string;
}

const tamanho = (v: string, min: number, max: number) => v.trim().length >= min && v.trim().length <= max;

export function verificarPublicacao(
  p: PropostaParaPublicar,
  c: ContextoDePublicacao,
  agora: Date,
): { ok: boolean; verificacoes: Verificacao[] } {
  const dataOk =
    ehData(p.data) &&
    inicioDoHorario(p.data, p.janela.inicio) > agora &&
    p.data <= somarDias(dataLocal(agora), DIAS_PARA_PUBLICAR);
  const s = simular(p.entrada);
  const capacidade = p.entrada.capacidade;
  const prazoOk =
    dataOk &&
    (PRAZOS_EM_HORAS as readonly number[]).includes(p.prazoHoras) &&
    prazoPermitePublicar(prazoDeConfirmacao(inicioDoHorario(p.data, p.janela.inicio), p.prazoHoras), agora);

  const verificacoes: Verificacao[] = [
    {
      codigo: "texto",
      ok: tamanho(p.titulo, 3, 80) && tamanho(p.descricao, 10, 300) && tamanho(p.incluso, 3, 300),
      texto: "Título, descrição e o que está incluso preenchidos",
    },
    { codigo: "data", ok: dataOk, texto: `Data futura, em até ${DIAS_PARA_PUBLICAR} dias` },
    { codigo: "preco", ok: p.entrada.precoCents > 0, texto: "Preço por participante maior que zero" },
    {
      codigo: "produtor",
      ok: c.produtor.activities.includes(p.atividade) && c.produtor.regions.includes(c.regiao),
      texto: "Produtor oferece a atividade e atende a região",
    },
    {
      codigo: "agenda",
      ok: dataOk && atendeAgenda(c.produtor, diaDaSemana(p.data), p.janela.periodo) && !c.produtorOcupado,
      texto: "Produtor disponível na data, sem outro evento no horário",
    },
    {
      codigo: "capacidade_produtor",
      ok: capacidade <= c.produtor.capacityMax,
      texto: `Capacidade dentro do limite do produtor (${c.produtor.capacityMax})`,
    },
    {
      codigo: "capacidade_janela",
      ok: capacidade <= c.livresNaJanela,
      texto: `Cabe nas ${c.livresNaJanela} vagas livres durante toda a duração, sem tirar reservas de mesa`,
    },
    {
      codigo: "viabilidade",
      ok: s !== null && s.motivoInviavel === null,
      texto: "Contribuição positiva e mínimo econômico dentro da capacidade",
    },
    {
      codigo: "minimo",
      ok: s !== null && minimoAceito(s, capacidade, p.minimo) && p.minimo >= (c.produtor.capacityMin ?? 0),
      texto: "Mínimo para confirmar entre o mínimo econômico (e o do produtor) e a capacidade",
    },
    {
      codigo: "prazo",
      ok: prazoOk,
      texto: `Prazo de confirmação a pelo menos ${ANTECEDENCIA_MINIMA_EM_HORAS} h de agora`,
    },
  ];
  return { ok: verificacoes.every((v) => v.ok), verificacoes };
}
