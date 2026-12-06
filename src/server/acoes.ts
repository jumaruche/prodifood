"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { comBanco } from "@/db/cliente";
import { cancelarReserva, criarReserva, ehUuid, type PedidoDeReserva } from "@/domain/reservas";
import { buscarSessao, criarSessao } from "@/domain/sessoes";
import { lerPratos, PAGAMENTOS, TRANSPORTES, type Pagamento, type Transporte } from "@/domain/visita";
import { COOKIE, comSessao } from "./sessao";

const texto = (dados: FormData, nome: string) => {
  const valor = dados.get(nome);
  return typeof valor === "string" ? valor : "";
};

export async function entrar(dados: FormData) {
  const pedido = texto(dados, "destino");
  const destino = pedido === "/parceiro" ? "/parceiro" : pedido === "/produtor" ? "/produtor" : "/comer-fora";
  const potes = await cookies();
  const atual = potes.get(COOKIE)?.value;
  const nova = await comBanco(async (banco) => {
    if (atual && (await buscarSessao(banco, atual, new Date()))) return null;
    return criarSessao(banco, new Date());
  });
  if (nova) {
    potes.set(COOKIE, nova.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: nova.expiraEm,
    });
  }
  redirect(destino);
}

export async function reservar(dados: FormData) {
  const pedido: PedidoDeReserva = {
    restaurante: texto(dados, "restaurante"),
    data: texto(dados, "data"),
    hora: texto(dados, "hora"),
    pessoas: Number(texto(dados, "pessoas")),
    chave: texto(dados, "chave"),
  };
  const completa = texto(dados, "modo") === "completo";
  const pratos = dados.getAll("prato").filter((v): v is string => typeof v === "string");
  const pagamento = texto(dados, "pagamento");
  const transporte = texto(dados, "transporte");
  if (completa) {
    const lidos = lerPratos(pratos);
    if (lidos && PAGAMENTOS.includes(pagamento as Pagamento) && TRANSPORTES.includes(transporte as Transporte))
      pedido.visita = { pratos: lidos, pagamento: pagamento as Pagamento, transporte: transporte as Transporte };
  }
  // Pedido completo com dados fora do formato esperado não vira uma reserva só de mesa por engano.
  const resultado =
    completa && !pedido.visita
      ? ({ ok: false, erro: "dados_invalidos" } as const)
      : await comSessao((banco, sessao) => criarReserva(banco, sessao, pedido, new Date()));
  if (resultado.ok) redirect(`/comer-fora/reservas/${resultado.id}`);
  const volta = new URLSearchParams({
    restaurante: pedido.restaurante,
    data: pedido.data,
    hora: pedido.hora,
    pessoas: String(pedido.pessoas),
    erro: resultado.erro,
  });
  if (completa) {
    volta.set("modo", "completo");
    for (const prato of pratos) volta.append("prato", prato);
    volta.set("pagamento", pagamento);
    volta.set("transporte", transporte);
  }
  redirect(`/comer-fora/reservar?${volta}`);
}

export async function cancelar(dados: FormData) {
  const id = texto(dados, "id");
  if (!ehUuid(id)) redirect("/comer-fora/reservas");
  const resultado = await comSessao((banco, sessao) => cancelarReserva(banco, sessao, id, new Date()));
  redirect(`/comer-fora/reservas/${id}?aviso=${resultado}`);
}
