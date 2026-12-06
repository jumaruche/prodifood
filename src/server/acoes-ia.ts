"use server";

import { redirect } from "next/navigation";
import { BAIRROS, ehOrcamento } from "@/domain/filtros";
import { ehData, MAX_PESSOAS } from "@/domain/horarios";
import { carregarPainel } from "@/domain/painel";
import { interpretarPedido, type ResultadoDaBusca } from "@/ia/buscar";
import type { FiltrosExplicitos } from "@/ia/criterios";
import { prepararProposta } from "@/ia/contextoDaProposta";
import { gerarPropostaComIA } from "@/ia/proposta";
import { comSessao } from "./sessao";

export type EstadoDaBusca = ResultadoDaBusca | null;

const texto = (dados: FormData, nome: string) => {
  const v = dados.get(nome);
  return typeof v === "string" ? v : "";
};

// A chamada só acontece aqui, por envio explícito do formulário. Recarregar a página nunca chega aqui.
export async function interpretarBusca(_anterior: EstadoDaBusca, dados: FormData): Promise<EstadoDaBusca> {
  const explicitos: FiltrosExplicitos = {};
  const bairro = texto(dados, "bairro");
  if (BAIRROS.includes(bairro)) explicitos.bairro = bairro;
  const orcamento = Number(texto(dados, "orcamento"));
  if (ehOrcamento(orcamento)) explicitos.orcamento = orcamento;
  const pessoas = Number(texto(dados, "pessoas"));
  if (Number.isInteger(pessoas) && pessoas >= 1 && pessoas <= MAX_PESSOAS && texto(dados, "pessoas") !== "")
    explicitos.pessoas = pessoas;
  const data = texto(dados, "data");
  if (ehData(data)) explicitos.data = data;

  return comSessao((banco, sessao) =>
    interpretarPedido({ banco, workspaceId: sessao.workspaceId }, texto(dados, "pedido"), explicitos),
  );
}

// Geração de proposta pela IA 2. Só ocorre por envio explícito; a página da proposta apenas lê o resultado guardado.
export async function gerarPropostaIA(dados: FormData) {
  const casa = texto(dados, "casa");
  const quando = texto(dados, "quando");
  const [data = "", inicio = ""] = quando.split("|");
  const q = { atividade: texto(dados, "atividade"), produtor: texto(dados, "produtor") };
  const volta = (ia: string) => `/parceiro/proposta?${new URLSearchParams({ casa, ...q, quando, ia })}`;
  const resultado = await comSessao(async (banco, sessao) => {
    const painel = await carregarPainel(banco, sessao, casa, new Date());
    const preparada = prepararProposta(painel, { ...q, data, inicio });
    if (!preparada) return "dados_invalidos";
    const r = await gerarPropostaComIA({ banco, workspaceId: sessao.workspaceId }, preparada.entrada, preparada.chave);
    return r.tipo === "gerada" ? "gerada" : r.motivo;
  });
  redirect(volta(resultado));
}
