"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { type RestauranteBuscavel, restaurantesDoTexto } from "@/domain/buscaDeRestaurante";
import { BAIRROS, opcoesDeOrcamento } from "@/domain/filtros";
import { diaDaData, pessoas as nomeDePessoas } from "@/domain/formatos";
import { MAX_PESSOAS } from "@/domain/horarios";
import { type Criterios, LIMITE_DO_PEDIDO, parametrosDeExperiencias, parametrosDeMesa } from "@/ia/criterios";
import type { ResultadoDaBusca } from "@/ia/buscar";
import { ATIVIDADES, CATEGORIAS, PERIODOS } from "@/domain/vocabulario";
import { interpretarBusca, type EstadoDaBusca } from "@/server/acoes-ia";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "./estilos";
import { Icone } from "./Icone";

const NOMES_DE_AMBIGUIDADE: Record<string, string> = {
  escopo: "Não ficou claro se você quer uma experiência ou uma mesa.",
  atividade: "O pedido combina mais de uma atividade. Escolha o tema abaixo.",
  regiao: "A região não ficou clara.",
  orcamento: "O orçamento não ficou claro (por pessoa ou do grupo?).",
  data: "Não consegui definir uma data dentro dos próximos 60 dias.",
  pessoas: "Não deu para contar quantas pessoas vão.",
  ocasiao: "A ocasião não ficou clara.",
};
const NOMES_DE_FALTANTE: Record<string, string> = {
  atividade: "atividade",
  regiao: "região",
  orcamento: "orçamento",
  data: "data",
  periodo: "período",
  pessoas: "pessoas",
};
const NOMES_NAO_FILTRAVEIS: Record<string, string> = {
  restricao_alimentar: "restrições alimentares",
  acessibilidade: "acessibilidade",
  endereco_exato: "endereço exato",
  transporte: "transporte",
  outro: "outros pedidos",
};

// Explica por que a IA não foi usada. Nunca apresenta o caminho por regras como se fosse IA.
function aviso(semIA: string): { titulo: string; texto: string } {
  switch (semIA) {
    case "limite_global":
    case "limite_diario":
    case "limite_sessao":
      return {
        titulo: "Limite de uso da IA atingido",
        texto:
          semIA === "limite_sessao"
            ? "Você usou todas as interpretações com IA desta sessão demonstrativa."
            : "O limite de uso da IA desta demonstração foi atingido por agora.",
      };
    case "desabilitada":
      return { titulo: "IA indisponível no momento", texto: "A interpretação com IA não está ativa neste ambiente." };
    case "tempo_esgotado":
      return { titulo: "A IA demorou demais", texto: "Não recebemos a resposta a tempo." };
    case "falha_api":
      return { titulo: "A IA não respondeu", texto: "O serviço de IA falhou nesta tentativa." };
    default:
      return { titulo: "A resposta da IA não passou na validação", texto: "Descartamos o resultado para não mostrar nada incerto." };
  }
}

function Painel({ r }: { r: Extract<ResultadoDaBusca, { tipo: "criterios" }> }) {
  const c0 = r.criterios;
  const [tema, setTema] = useState(c0.tema ?? "");
  const [bairro, setBairro] = useState(c0.bairro ?? "");
  const [orcamento, setOrcamento] = useState(c0.orcamento ? String(c0.orcamento) : "");
  const [data, setData] = useState(c0.data ?? "");
  const [periodo, setPeriodo] = useState(c0.periodo ?? "");
  const [pessoas, setPessoas] = useState(c0.pessoas ? String(c0.pessoas) : "");

  const atual: Criterios = {
    ...c0,
    tema: tema || undefined,
    bairro: bairro || undefined,
    orcamento: Number(orcamento) > 0 ? Number(orcamento) : undefined,
    data: data || undefined,
    periodo: (periodo || undefined) as Criterios["periodo"],
    pessoas: Number(pessoas) > 0 ? Number(pessoas) : undefined,
  };
  const experiencias = `/comer-fora/experiencias?${parametrosDeExperiencias(atual)}`;
  const mesas = `/comer-fora/explorar?${parametrosDeMesa(atual)}`;
  const interesse = new URLSearchParams();
  if (ATIVIDADES.includes(tema)) interesse.set("atividade", tema);
  if (atual.bairro) interesse.set("regiao", atual.bairro);
  if (atual.orcamento) interesse.set("orcamento", String(atual.orcamento));
  if (atual.data) interesse.set("data", atual.data);
  if (atual.periodo) interesse.set("periodo", atual.periodo);
  if (atual.pessoas) interesse.set("pessoas", String(atual.pessoas));

  const doEscopo = c0.escopo;
  const ia = r.origem === "ia";
  const av = r.semIA ? aviso(r.semIA) : null;

  return (
    <section aria-label="Critérios interpretados" className="flex flex-col gap-3 rounded-2xl border border-linha p-4">
      <div className="flex flex-wrap items-center gap-2">
        {ia ? (
          <span className="rounded-full bg-rosa px-3 py-1 text-xs font-bold text-destaque-escuro">
            ✨ Interpretado por IA · {r.modelo}
          </span>
        ) : (
          <span className="rounded-full bg-linha px-3 py-1 text-xs font-bold">Encontrado por regras (palavras-chave), sem IA</span>
        )}
      </div>
      {av && (
        <p role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm text-atencao">
          <strong>{av.titulo}.</strong> {av.texto} Mostramos uma leitura por palavras-chave, que pode ser menos precisa.
        </p>
      )}
      {r.removidos > 0 && (
        <p className="text-xs text-secundario">
          Retiramos {r.removidos} {r.removidos === 1 ? "dado" : "dados"} que parecia pessoal antes de interpretar.
        </p>
      )}
      {c0.ambiguidades.length > 0 && (
        <ul role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm text-atencao">
          <li className="font-bold">Precisa da sua confirmação</li>
          {c0.ambiguidades.map((a) => (
            <li key={a}>{NOMES_DE_AMBIGUIDADE[a]}</li>
          ))}
        </ul>
      )}
      {c0.foraDaCobertura && (
        <p className="rounded-xl bg-atencao-fundo p-3 text-sm text-atencao">
          A região citada fica fora da cobertura desta demonstração ({BAIRROS.join(", ")}).
        </p>
      )}
      {r.descartados > 0 && (
        <p className="text-xs text-secundario">
          Descartamos {r.descartados} {r.descartados === 1 ? "item" : "itens"} da resposta da IA por não terem apoio no que você escreveu.
        </p>
      )}
      {c0.explicitos.length > 0 && (
        <p className="text-xs text-secundario">Os filtros que você já escolheu foram mantidos e valem mais que a interpretação.</p>
      )}

      <h3 className="font-extrabold">Confirme os critérios</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className={`${rotulo} col-span-2`}>
          Tema
          <select value={tema} onChange={(e) => setTema(e.target.value)} className={campo}>
            <option value="">Qualquer</option>
            {Object.entries(CATEGORIAS).map(([cat, atividades]) => (
              <optgroup key={cat} label={cat}>
                <option value={cat}>Tudo de {cat}</option>
                {atividades.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Região
          <select value={bairro} onChange={(e) => setBairro(e.target.value)} className={campo}>
            <option value="">Qualquer</option>
            {BAIRROS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Orçamento por pessoa
          <select value={orcamento} onChange={(e) => setOrcamento(e.target.value)} className={campo}>
            <option value="">Sem limite</option>
            {opcoesDeOrcamento(Number(orcamento) || undefined).map((v) => (
              <option key={v} value={v}>
                Até R$ {v}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Data
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
        </label>
        <label className={rotulo}>
          Período
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} className={campo}>
            <option value="">Qualquer</option>
            {Object.entries(PERIODOS).map(([v, nome]) => (
              <option key={v} value={v}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label className={`${rotulo} col-span-2`}>
          Pessoas
          <select value={pessoas} onChange={(e) => setPessoas(e.target.value)} className={campo}>
            <option value="">Não informado</option>
            {Array.from({ length: MAX_PESSOAS }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {nomeDePessoas(i + 1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {c0.faltando.length > 0 && (
        <p className="text-xs text-secundario">
          Não informado no pedido: {c0.faltando.map((f) => NOMES_DE_FALTANTE[f]).join(", ")}. Você pode completar acima.
        </p>
      )}
      {c0.naoFiltravel.length > 0 && (
        <p className="text-xs text-secundario">
          A busca ainda não filtra: {c0.naoFiltravel.map((n) => NOMES_NAO_FILTRAVEIS[n]).join(", ")}.
        </p>
      )}
      {(c0.refeicao || c0.ocasiao) && doEscopo === "mesa" && (
        <p className="text-xs text-secundario">
          {c0.refeicao ? `Refeição: ${c0.refeicao === "almoco" ? "almoço" : "jantar"}. ` : ""}
          {c0.ocasiao ? `Ocasião: ${c0.ocasiao}.` : ""}
        </p>
      )}
      {atual.data && <p className="text-xs text-secundario">Data calculada pelo sistema: {diaDaData(atual.data)}.</p>}

      <div className="flex flex-col gap-2">
        {doEscopo !== "mesa" && (
          <Link href={experiencias} className={`${botaoPrincipal}`}>
            Buscar experiências com estes critérios
          </Link>
        )}
        {doEscopo !== "experiencia" && (
          <Link href={mesas} className={doEscopo === "mesa" ? botaoPrincipal : botaoSecundario}>
            Buscar mesas com estes critérios
          </Link>
        )}
        {doEscopo !== "mesa" && ATIVIDADES.includes(tema) && (
          <Link href={`/comer-fora/interesses/novo?${interesse}`} className={botaoSecundario}>
            Registrar interesse com estes critérios
          </Link>
        )}
      </div>
      <p className="text-xs text-secundario">
        A busca usa regras e filtros sobre o catálogo desta demonstração. Nada foi gravado: o interesse só é registrado se você
        confirmar.
      </p>
    </section>
  );
}

export function BuscaInteligente({
  explicitos,
  restaurantes = [],
}: {
  /** Filtros que o consumidor já escolheu na tela; valem mais que a interpretação. */
  explicitos?: { bairro?: string; orcamento?: number; pessoas?: number; data?: string };
  /** Restaurantes que podem ser achados pelo nome, sem IA. */
  restaurantes?: RestauranteBuscavel[];
}) {
  const [estado, enviar, pendente] = useActionState<EstadoDaBusca, FormData>(interpretarBusca, null);
  const [texto, setTexto] = useState("");
  const porNome = restaurantesDoTexto(texto, restaurantes);

  return (
    <div className="flex flex-col gap-3">
      <form action={enviar} className="flex flex-col gap-2">
        {Object.entries(explicitos ?? {}).map(([nome, valor]) => (
          <input key={nome} type="hidden" name={nome} value={String(valor)} />
        ))}
        <label className={rotulo}>
          <span className="flex items-center gap-1 text-sm font-bold text-texto">
            <span className="text-destaque">
              <Icone nome="busca" tamanho={18} />
            </span>
            O que você quer viver? Conte com suas palavras
          </span>
          <textarea
            name="pedido"
            rows={2}
            maxLength={LIMITE_DO_PEDIDO}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ex.: algo criativo com uma amiga no sábado à tarde, até R$ 130 por pessoa"
            className="w-full rounded-xl border border-linha bg-fundo p-3 text-sm font-normal text-texto"
          />
        </label>
        {porNome.length > 0 && (
          <nav aria-label="Restaurantes com esse nome" className="flex flex-col gap-1 rounded-xl border border-linha bg-white p-3">
            <p className="text-xs font-bold text-secundario">{porNome.length === 1 ? "Restaurante encontrado" : "Restaurantes encontrados"}</p>
            {porNome.map((r) => (
              <Link
                key={r.slug}
                href={`/comer-fora/restaurantes/${r.slug}`}
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-sm font-bold text-destaque hover:bg-fundo"
              >
                <span>
                  {r.name} <span className="font-normal text-secundario">· {r.neighborhood}</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </nav>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-secundario">
            {texto.length}/{LIMITE_DO_PEDIDO} · não escreva dados pessoais
          </span>
          <button
            type="submit"
            disabled={pendente || texto.trim().length === 0}
            className="fundo-marca min-h-11 cursor-pointer rounded-xl px-5 text-sm font-bold text-white disabled:opacity-60"
          >
            {pendente ? "Interpretando com IA…" : "Interpretar com IA"}
          </button>
        </div>
        <p className="text-xs text-secundario">
          Procurando um restaurante? Digite o nome e ele aparece acima. Para experiências, a IA só transforma sua frase em
          critérios: ela não vê restaurantes, preços nem vagas, e a busca é feita por regras e filtros. Nada do que você
          escreve é guardado.
        </p>
      </form>

      {pendente && (
        <p role="status" aria-live="polite" className="rounded-xl bg-fundo p-3 text-sm">
          Interpretando seu pedido… Isso costuma levar alguns segundos.
        </p>
      )}
      {!pendente && estado?.tipo === "erro_de_entrada" && (
        <p role="alert" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
          {estado.erro === "vazio" ? "Escreva o que você quer viver." : `Use até ${LIMITE_DO_PEDIDO} caracteres.`}
        </p>
      )}
      {!pendente && estado?.tipo === "criterios" && <Painel key={JSON.stringify(estado.criterios)} r={estado} />}
    </div>
  );
}
