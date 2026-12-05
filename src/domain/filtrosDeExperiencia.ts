// Busca de experiências: filtros obrigatórios e determinísticos sobre o catálogo (DIS-02/05).
import { BAIRROS, ORCAMENTOS, type Parametros } from "./filtros";
import { dataLocal, ehData, horaLocal, MAX_PESSOAS } from "./horarios";
import { ATIVIDADES, CATEGORIAS, ehPeriodo, type Periodo } from "./vocabulario";

export interface FiltrosDeExperiencia {
  // Nome de uma categoria ou de uma atividade.
  tema?: string;
  bairro?: string;
  orcamento?: number;
  data?: string;
  periodo?: Periodo;
  pessoas: number;
}

export function lerFiltrosDeExperiencia(p: Parametros): FiltrosDeExperiencia {
  const um = (nome: string) => {
    const v = p[nome];
    return typeof v === "string" ? v : "";
  };
  const tema = um("tema");
  const bairro = um("bairro");
  const orcamento = Number(um("orcamento"));
  const data = um("data");
  const periodo = um("periodo");
  const pessoas = Number(um("pessoas"));
  return {
    tema: ATIVIDADES.includes(tema) || Object.hasOwn(CATEGORIAS, tema) ? tema : undefined,
    bairro: BAIRROS.includes(bairro) ? bairro : undefined,
    orcamento: ORCAMENTOS.includes(orcamento) ? orcamento : undefined,
    data: ehData(data) ? data : undefined,
    periodo: ehPeriodo(periodo) ? periodo : undefined,
    pessoas: Number.isInteger(pessoas) && pessoas >= 1 && pessoas <= MAX_PESSOAS ? pessoas : 2,
  };
}

export function periodoDoInicio(inicio: Date): Periodo {
  const h = horaLocal(inicio);
  return h < "12:00" ? "manha" : h < "18:00" ? "tarde" : "noite";
}

export interface ExperienciaFiltravel {
  atividade: string;
  categoria: string;
  bairro: string;
  precoCents: number;
  inicio: Date;
  livres: number;
}

export function filtrarExperiencias<E extends ExperienciaFiltravel>(lista: E[], f: FiltrosDeExperiencia): E[] {
  return lista.filter(
    (e) =>
      (!f.tema || e.atividade === f.tema || e.categoria === f.tema) &&
      (!f.bairro || e.bairro === f.bairro) &&
      (!f.orcamento || e.precoCents <= f.orcamento * 100) &&
      (!f.data || dataLocal(e.inicio) === f.data) &&
      (!f.periodo || periodoDoInicio(e.inicio) === f.periodo) &&
      e.livres >= f.pessoas,
  );
}
