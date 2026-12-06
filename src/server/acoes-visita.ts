"use server";

import { redirect } from "next/navigation";
import { ehUuid } from "@/domain/reservas";
import {
  avaliarVisita,
  avancarCozinha,
  concluirVisita,
  informarAtraso,
  registrarChegada,
  resolverEstorno,
  type PassoDaCozinha,
} from "@/domain/visitas";
import { comSessao } from "./sessao";

const texto = (dados: FormData, nome: string) => {
  const valor = dados.get(nome);
  return typeof valor === "string" ? valor : "";
};

const idDaReserva = (dados: FormData) => {
  const id = texto(dados, "id");
  if (!ehUuid(id)) redirect("/comer-fora/reservas");
  return id;
};

// --- Consumidor ---

export async function avisarAtraso(dados: FormData) {
  const id = idDaReserva(dados);
  const resultado = await comSessao((banco, sessao) => informarAtraso(banco, sessao, id, Number(texto(dados, "atraso"))));
  redirect(`/comer-fora/reservas/${id}?aviso=${resultado === "ok" ? "atraso" : "atraso_recusado"}`);
}

export async function avaliar(dados: FormData) {
  const id = idDaReserva(dados);
  const resultado = await comSessao((banco, sessao) => avaliarVisita(banco, sessao, id, Number(texto(dados, "nota"))));
  redirect(`/comer-fora/reservas/${id}?aviso=${resultado === "ok" ? "avaliada" : "avaliacao_recusada"}`);
}

// --- Restaurante ---

const PASSOS = ["iniciar", "pronto", "entregue"] as const satisfies readonly PassoDaCozinha[];

function voltarParaCozinha(dados: FormData, aviso: string): never {
  const casa = texto(dados, "casa");
  const parametros = new URLSearchParams({ aviso });
  if (casa) parametros.set("casa", casa);
  redirect(`/parceiro/cozinha?${parametros}`);
}

export async function passoDaCozinha(dados: FormData) {
  const id = idDaReserva(dados);
  const passo = PASSOS.find((p) => p === texto(dados, "passo"));
  if (!passo) voltarParaCozinha(dados, "recusado");
  const resultado = await comSessao((banco, sessao) => avancarCozinha(banco, sessao, id, passo, new Date()));
  voltarParaCozinha(dados, resultado === "ok" ? passo : "recusado");
}

export async function chegada(dados: FormData) {
  const id = idDaReserva(dados);
  const resultado = await comSessao((banco, sessao) => registrarChegada(banco, sessao, id, new Date()));
  voltarParaCozinha(dados, resultado === "ok" ? "chegada" : "recusado");
}

export async function concluir(dados: FormData) {
  const id = idDaReserva(dados);
  const resultado = await comSessao((banco, sessao) => concluirVisita(banco, sessao, id, new Date()));
  voltarParaCozinha(dados, resultado === "ok" ? "concluida" : "recusado");
}

export async function decidirEstorno(dados: FormData) {
  const id = idDaReserva(dados);
  const decisao = texto(dados, "decisao") === "aprovar" ? "aprovar" : "recusar";
  const resultado = await comSessao((banco, sessao) => resolverEstorno(banco, sessao, id, decisao));
  voltarParaCozinha(dados, resultado === "ok" ? (decisao === "aprovar" ? "estorno_aprovado" : "estorno_recusado") : "recusado");
}
