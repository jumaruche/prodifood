"use server";

// Ações do Incremento 5. Todo valor é revalidado no domínio com a sessão do cookie; a tela só envia identificadores.
import { redirect } from "next/navigation";
import {
  confirmarDefinitivo,
  decidirAjusteDoProdutor,
  decidirProposta,
  identificarOportunidades,
  marcarConviteComoVisto,
  responderConvite,
} from "@/domain/orquestracao";
import { marcarComoLida, marcarTodasComoLidas } from "@/domain/notificacoes";
import { salvarPerfil } from "@/domain/produtorDaSessao";
import { carregarProdutorDeExemplo } from "@/domain/produtorDeExemplo";
import { rodarRadar, salvarRadar } from "@/domain/radar";
import { ehUuid } from "@/domain/reservas";
import { gerarTextoDaProposta } from "@/ia/propostaDoConvite";
import { comSessao } from "./sessao";

const texto = (dados: FormData, nome: string) => {
  const v = dados.get(nome);
  return typeof v === "string" ? v : "";
};
const lista = (dados: FormData, nome: string) => dados.getAll(nome).filter((v): v is string => typeof v === "string");
const inteiro = (dados: FormData, nome: string) => {
  const v = texto(dados, nome).trim();
  return v === "" ? Number.NaN : Number(v);
};
const centavos = (dados: FormData, nome: string) => {
  const v = texto(dados, nome).trim().replace(",", ".");
  return v === "" ? Number.NaN : Math.round(Number(v) * 100);
};
const CASA = /^[a-z0-9-]{3,60}$/i;
const casaDe = (dados: FormData) => (CASA.test(texto(dados, "casa")) ? texto(dados, "casa") : "pitanga");

// ---------- Produtor ----------

export async function salvarPerfilDoProdutor(dados: FormData) {
  const entrada = {
    nome: texto(dados, "nome"),
    descricao: texto(dados, "descricao"),
    atividades: lista(dados, "atividade"),
    regioes: lista(dados, "regiao"),
    diasDaSemana: lista(dados, "dia").map(Number),
    periodos: lista(dados, "periodo"),
    duracaoMin: inteiro(dados, "duracao"),
    minimo: inteiro(dados, "minimo"),
    maximo: inteiro(dados, "maximo"),
    cacheCents: centavos(dados, "cache"),
    custoVariavelCents: centavos(dados, "custo"),
    fornecemMateriais: true,
    infraestrutura: texto(dados, "infraestrutura").split(/[\n,]/),
    recebePropostas: texto(dados, "recebe") === "sim",
  };
  const r = await comSessao(async (banco, sessao) => {
    const salvo = await salvarPerfil(banco, sessao, entrada, new Date());
    if (!salvo.ok) return salvo;
    // Perfil salvo é um evento: procura oportunidades compatíveis (convites só vão a quem está recebendo propostas).
    await identificarOportunidades(banco, sessao, new Date()).catch(() => null);
    return salvo;
  });
  redirect(r.ok ? "/produtor/perfil?aviso=salvo" : `/produtor/perfil?erro=${r.erro}`);
}

// Demonstração: cria um produtor fictício na sessão e leva alguns convites até cada etapa, pelas regras normais.
export async function carregarExemplo() {
  const r = await comSessao((banco, sessao) => carregarProdutorDeExemplo(banco, sessao, new Date()));
  redirect(r.ok ? "/produtor?exemplo=1" : r.erro === "ja_tem_perfil" ? "/produtor" : "/produtor?exemplo=erro");
}

export async function abrirConvite(dados: FormData) {
  const id = texto(dados, "id");
  if (ehUuid(id)) await comSessao((banco, sessao) => marcarConviteComoVisto(banco, sessao, id, new Date()));
  redirect(`/produtor/convites/${id}`);
}

export async function responderAoConvite(dados: FormData) {
  const id = texto(dados, "id");
  if (!ehUuid(id)) redirect("/produtor/convites");
  const acao = texto(dados, "acao");
  const agora = new Date();
  const aviso = await comSessao(async (banco, sessao) => {
    if (acao === "interesse") {
      const r = await responderConvite(banco, sessao, id, { acao: "interesse" }, "produtor", agora);
      if (!r.ok) return r.erro;
      // Só agora, com produtor interessado, a IA escreve o texto da proposta. Falha cai no texto por regras.
      if (r.propostaId) await gerarTextoDaProposta(banco, sessao, r.propostaId, new Date()).catch(() => null);
      return "interesse";
    }
    if (acao === "recusar") {
      const r = await responderConvite(banco, sessao, id, { acao: "recusar" }, "produtor", agora);
      return r.ok ? "recusado" : r.erro;
    }
    if (acao === "ajuste") {
      const campo = texto(dados, "campo") === "minimo" ? "minimo" : "cache";
      const valor = campo === "cache" ? centavos(dados, "valor") : inteiro(dados, "valor");
      const r = await responderConvite(banco, sessao, id, { acao: "ajuste", campo, valor, mensagem: texto(dados, "mensagem") }, "produtor", agora);
      return r.ok ? "ajuste" : r.erro;
    }
    return "dados_invalidos";
  });
  redirect(`/produtor/convites/${id}?aviso=${aviso}`);
}

export async function confirmarComoProdutor(dados: FormData) {
  const id = texto(dados, "id");
  if (!ehUuid(id)) redirect("/produtor/aprovacao");
  const recusar = texto(dados, "acao") === "recusar";
  const aviso = await comSessao(async (banco, sessao) => {
    const r = await confirmarDefinitivo(banco, sessao, id, { versaoVista: inteiro(dados, "versao"), como: "produtor", recusar }, new Date());
    return r.ok ? "publicada" : r.erro === "condicoes" ? `bloqueada` : r.erro;
  });
  redirect(`/produtor/aprovacao?aviso=${aviso}`);
}

export async function rodarDeteccao(dados: FormData) {
  const volta = texto(dados, "volta") === "produtor" ? "/produtor" : `/parceiro/propostas?casa=${casaDe(dados)}`;
  const r = await comSessao((banco, sessao) => identificarOportunidades(banco, sessao, new Date()));
  const sep = volta.includes("?") ? "&" : "?";
  redirect(`${volta}${sep}radar=${r.convitesCriados}`);
}

// ---------- Restaurante ----------

export async function decidirAjusteDoConvite(dados: FormData) {
  const id = texto(dados, "id");
  if (!ehUuid(id)) redirect(`/parceiro/propostas?casa=${casaDe(dados)}`);
  const r = await comSessao((banco, sessao) => decidirAjusteDoProdutor(banco, sessao, id, texto(dados, "acao") === "aceitar", new Date()));
  redirect(`/parceiro/propostas?casa=${casaDe(dados)}&aviso=${r.ok ? "ajuste_decidido" : r.erro}`);
}

export async function decidirPropostaDoProdutor(dados: FormData) {
  const id = texto(dados, "id");
  const casa = casaDe(dados);
  if (!ehUuid(id)) redirect(`/parceiro/propostas?casa=${casa}`);
  const acao = texto(dados, "acao");
  const decisao =
    acao === "aprovar"
      ? ({ acao: "aprovar" } as const)
      : acao === "recusar"
        ? ({ acao: "recusar" } as const)
        : ({ acao: "ajustar", precoCents: centavos(dados, "preco"), minimo: inteiro(dados, "minimo"), capacidade: inteiro(dados, "capacidade") } as const);
  const r = await comSessao((banco, sessao) => decidirProposta(banco, sessao, id, decisao, new Date()));
  redirect(`/parceiro/propostas/${id}?casa=${casa}&aviso=${r.ok ? r.estado : r.erro}`);
}

export async function pedirTextoPorIA(dados: FormData) {
  const id = texto(dados, "id");
  const casa = casaDe(dados);
  if (!ehUuid(id)) redirect(`/parceiro/propostas?casa=${casa}`);
  const r = await comSessao((banco, sessao) => gerarTextoDaProposta(banco, sessao, id, new Date()));
  redirect(`/parceiro/propostas/${id}?casa=${casa}&ia=${r}`);
}

// Produtores da base sintética não têm quem responda por eles: o restaurante simula a resposta, rotulada como tal.
export async function simularProdutorDaBase(dados: FormData) {
  const id = texto(dados, "id");
  const casa = casaDe(dados);
  if (!ehUuid(id)) redirect(`/parceiro/propostas?casa=${casa}`);
  const etapa = texto(dados, "etapa");
  const destino = await comSessao(async (banco, sessao) => {
    if (etapa === "confirmar") {
      const r = await confirmarDefinitivo(banco, sessao, id, { versaoVista: inteiro(dados, "versao"), como: "simulacao" }, new Date());
      return `/parceiro/propostas/${id}?casa=${casa}&aviso=${r.ok ? "publicada" : r.erro === "condicoes" ? "bloqueada" : r.erro}`;
    }
    const r = await responderConvite(banco, sessao, id, { acao: "interesse" }, "simulacao", new Date());
    if (r.ok && r.propostaId) {
      await gerarTextoDaProposta(banco, sessao, r.propostaId, new Date()).catch(() => null);
      return `/parceiro/propostas/${r.propostaId}?casa=${casa}&aviso=simulado`;
    }
    return `/parceiro/propostas?casa=${casa}&aviso=${r.ok ? "ja_respondido" : r.erro}`;
  });
  redirect(destino);
}

// ---------- Consumidor ----------

export async function marcarNotificacaoComoLida(dados: FormData) {
  const id = texto(dados, "id");
  if (ehUuid(id)) await comSessao((banco, sessao) => marcarComoLida(banco, sessao, id, new Date()));
  const destino = texto(dados, "destino");
  redirect(destino.startsWith("/comer-fora/") ? destino : "/comer-fora/notificacoes");
}

export async function marcarTodasAsNotificacoes() {
  await comSessao((banco, sessao) => marcarTodasComoLidas(banco, sessao, "consumidor", new Date()));
  redirect("/comer-fora/notificacoes");
}

export async function ajustarRadar(dados: FormData) {
  const ok = await comSessao((banco, sessao) =>
    salvarRadar(
      banco,
      sessao,
      { ligado: texto(dados, "ligado") === "sim", regiao: texto(dados, "regiao"), hora: texto(dados, "hora") },
      new Date(),
    ),
  );
  redirect(`/comer-fora/radar${ok ? "" : "?erro=dados_invalidos"}`);
}

export async function simularChegada(dados: FormData) {
  const agora = new Date();
  const novas = await comSessao(async (banco, sessao) => {
    const ok = await salvarRadar(banco, sessao, { ligado: texto(dados, "ligado") !== "nao", regiao: texto(dados, "regiao"), hora: texto(dados, "hora") }, agora);
    const r = ok ? await rodarRadar(banco, sessao, agora) : null;
    return r?.estado === "ok" ? r.avisos.filter((a) => a.situacao === "enviada").map((a) => a.modalidade) : [];
  });
  redirect(`/comer-fora/radar?resultado=1&novas=${novas.join(",")}`);
}
