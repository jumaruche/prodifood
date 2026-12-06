"use server";

// Ações do Incremento 2. Todos os valores são revalidados no domínio, com a sessão do cookie.
import { redirect } from "next/navigation";
import {
  cancelarReservaDeExperiencia,
  gerirExperiencia,
  publicarExperiencia,
  reservarExperiencia,
  simularReserva,
} from "@/domain/experiencias";
import { registrarInteresse } from "@/domain/interesses";
import { identificarOportunidades } from "@/domain/orquestracao";
import { ehUuid } from "@/domain/reservas";
import { comSessao } from "./sessao";

const texto = (dados: FormData, nome: string) => {
  const valor = dados.get(nome);
  return typeof valor === "string" ? valor : "";
};
const numero = (dados: FormData, nome: string) => {
  const v = texto(dados, nome);
  return v === "" ? Number.NaN : Number(v);
};
const REF = /^[a-z0-9-]{3,60}$/i;

export async function enviarInteresse(dados: FormData) {
  const pedido = {
    atividade: texto(dados, "atividade"),
    regiao: texto(dados, "regiao"),
    orcamento: numero(dados, "orcamento"),
    data: texto(dados, "data"),
    periodo: texto(dados, "periodo"),
    pessoas: numero(dados, "pessoas"),
    confirmado: texto(dados, "confirmado") === "sim",
  };
  const r = await comSessao(async (banco, sessao) => {
    const registrado = await registrarInteresse(banco, sessao, pedido, new Date());
    // Interesse novo é um evento: o sistema procura oportunidade, restaurante ocioso e produtor compatível.
    if (registrado.ok) await identificarOportunidades(banco, sessao, new Date()).catch(() => null);
    return registrado;
  });
  if (r.ok) redirect(`/comer-fora/interesses?aviso=${r.repetido ? "repetido" : "registrado"}`);
  const volta = new URLSearchParams({
    atividade: pedido.atividade,
    regiao: pedido.regiao,
    orcamento: texto(dados, "orcamento"),
    data: pedido.data,
    periodo: pedido.periodo,
    pessoas: texto(dados, "pessoas"),
    erro: r.erro,
  });
  redirect(`/comer-fora/interesses/novo?${volta}`);
}

export async function confirmarExperiencia(dados: FormData) {
  const ref = texto(dados, "ref");
  if (!REF.test(ref)) redirect("/comer-fora/experiencias");
  const pedido = { ref, data: texto(dados, "data"), pessoas: numero(dados, "pessoas"), chave: texto(dados, "chave") };
  const r = await comSessao((banco, sessao) => reservarExperiencia(banco, sessao, pedido, new Date()));
  if (r.ok) redirect(`/comer-fora/reservas/experiencia/${r.id}`);
  redirect(`/comer-fora/experiencias/${ref}?erro=${r.erro}`);
}

export async function desistirDaExperiencia(dados: FormData) {
  const id = texto(dados, "id");
  if (!ehUuid(id)) redirect("/comer-fora/reservas");
  const r = await comSessao((banco, sessao) => cancelarReservaDeExperiencia(banco, sessao, id, new Date()));
  redirect(`/comer-fora/reservas/experiencia/${id}?aviso=${r}`);
}

const casaDe = (dados: FormData) => {
  const casa = texto(dados, "casa");
  return REF.test(casa) ? casa : "pitanga";
};

export async function acaoDoRestaurante(dados: FormData) {
  const ref = texto(dados, "ref");
  const casa = casaDe(dados);
  const acao = texto(dados, "acao");
  if (!REF.test(ref)) redirect(`/parceiro/experiencias?casa=${casa}`);
  const data = texto(dados, "data");
  const destino = await comSessao(async (banco, sessao) => {
    if (acao === "simular_reserva") {
      const r = await simularReserva(banco, sessao, { ref, data, chave: texto(dados, "chave") }, new Date());
      if (r.ok) return { aviso: "simulada" };
      return { aviso: r.erro };
    }
    if (acao !== "cancelar" && acao !== "encerrar_prazo") return { aviso: "dados_invalidos" };
    const r = await gerirExperiencia(banco, sessao, { ref, data, acao }, new Date());
    return { aviso: r.aviso, id: r.id };
  });
  redirect(`/parceiro/experiencias/${destino.id ?? ref}?casa=${casa}&aviso=${destino.aviso}`);
}

export interface EstadoDaPublicacao {
  falhas: string[];
}

export async function aprovarPublicacao(_: EstadoDaPublicacao, dados: FormData): Promise<EstadoDaPublicacao> {
  const casa = casaDe(dados);
  const pedido = {
    restaurante: casa,
    produtor: texto(dados, "produtor"),
    atividade: texto(dados, "atividade"),
    titulo: texto(dados, "titulo"),
    descricao: texto(dados, "descricao"),
    incluso: texto(dados, "incluso"),
    data: texto(dados, "data"),
    janela: texto(dados, "janela"),
    entrada: {
      precoCents: numero(dados, "precoCents"),
      participantes: numero(dados, "participantes"),
      capacidade: numero(dados, "capacidade"),
      alimentacaoCents: numero(dados, "alimentacaoCents"),
      materiaisCents: numero(dados, "materiaisCents"),
      materiaisInclusos: texto(dados, "materiaisInclusos") === "sim",
      cacheCents: numero(dados, "cacheCents"),
      outrosCents: numero(dados, "outrosCents"),
      taxaBps: numero(dados, "taxaBps"),
    },
    minimo: numero(dados, "minimo"),
    prazoHoras: numero(dados, "prazoHoras"),
    chave: texto(dados, "chave"),
    apoioIa: texto(dados, "apoioIa") || undefined,
  };
  const r = await comSessao((banco, sessao) => publicarExperiencia(banco, sessao, pedido, new Date()));
  if (r.ok) redirect(`/parceiro/experiencias/${r.id}?casa=${casa}&aviso=publicada`);
  return {
    falhas:
      r.erro === "condicoes"
        ? r.verificacoes.filter((v) => !v.ok).map((v) => v.texto)
        : ["Não foi possível validar a proposta. Volte às oportunidades e gere-a novamente."],
  };
}
