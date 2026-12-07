"use client";

// Simulador e revisão. Usa as mesmas funções do servidor, que revalida tudo antes de publicar.
import { useActionState, useState } from "react";
import { PRAZO_PADRAO_EM_HORAS, PRAZOS_EM_HORAS, prazoDeConfirmacao } from "@/domain/eventos";
import { diaCurto, horaCurta, reais } from "@/domain/formatos";
import { inicioDoHorario } from "@/domain/horarios";
import type { Janela } from "@/domain/janelas";
import type { Produtor } from "@/domain/produtores";
import { simular, type EntradaSimulacao } from "@/domain/simulador";
import { verificarPublicacao } from "@/domain/validacaoDePublicacao";
import { aprovarPublicacao } from "@/server/acoes-experiencias";
import { campo, rotulo } from "../estilos";
import { botaoCompacto, botaoCompactoSecundario, cartao } from "./Blocos";

interface Props {
  casa: string;
  regiao: string;
  atividade: string;
  data: string;
  janela: Janela;
  produtor: Produtor;
  produtorOcupado: boolean;
  livres: number;
  textos: { titulo: string; descricao: string; incluso: string };
  entrada: EntradaSimulacao;
  orcamentos: number[];
  chave: string;
  agora: number;
  // Proposta de IA que originou os textos, quando houver.
  apoioIa?: string;
  // Interessados na atividade e região, só para o resumo.
  interessados: number;
  // Texto da proposta (servidor), mostrado logo abaixo do resumo.
  children?: React.ReactNode;
}

const decimal = (cents: number) => String(cents / 100).replace(".", ",");
const lerCentavos = (v: string) => (v.trim() === "" ? Number.NaN : Math.round(Number(v.replace(",", ".")) * 100));
const lerInteiro = (v: string) => (v.trim() === "" ? Number.NaN : Number(v));

export function Simulador(p: Props) {
  const inicial = {
    preco: decimal(p.entrada.precoCents),
    participantes: String(p.entrada.participantes),
    capacidade: String(p.entrada.capacidade),
    alimentacao: decimal(p.entrada.alimentacaoCents),
    materiais: decimal(p.entrada.materiaisCents),
    cache: decimal(p.entrada.cacheCents),
    outros: decimal(p.entrada.outrosCents),
    taxa: decimal(p.entrada.taxaBps),
  };
  const [v, setV] = useState(inicial);
  const [textos, setTextos] = useState(p.textos);
  const [inclusos, setInclusos] = useState(false);
  const [minimoPedido, setMinimoPedido] = useState(0);
  const [prazoHoras, setPrazoHoras] = useState<number>(PRAZO_PADRAO_EM_HORAS);
  const [revisando, setRevisando] = useState(false);
  const [estado, enviar, enviando] = useActionState(aprovarPublicacao, { falhas: [] });

  const entrada: EntradaSimulacao = {
    precoCents: lerCentavos(v.preco),
    participantes: lerInteiro(v.participantes),
    capacidade: lerInteiro(v.capacidade),
    alimentacaoCents: lerCentavos(v.alimentacao),
    materiaisCents: lerCentavos(v.materiais),
    materiaisInclusos: inclusos,
    cacheCents: lerCentavos(v.cache),
    outrosCents: lerCentavos(v.outros),
    taxaBps: lerCentavos(v.taxa),
  };
  const s = simular(entrada);
  const economico = s?.minimoEconomico ?? null;
  // O parceiro só eleva o mínimo: nunca fica abaixo do econômico.
  const minimo = economico === null ? 0 : Math.max(minimoPedido, economico);
  const resultado = verificarPublicacao(
    { ...textos, atividade: p.atividade, data: p.data, janela: p.janela, entrada, minimo, prazoHoras },
    { regiao: p.regiao, produtor: p.produtor, livresNaJanela: p.livres, produtorOcupado: p.produtorOcupado },
    new Date(p.agora),
  );
  const inicio = inicioDoHorario(p.data, p.janela.inicio);
  const prazo = prazoDeConfirmacao(inicio, prazoHoras);
  const prazoTexto = `${diaCurto(prazo)} às ${horaCurta(prazo)}`;
  const cabem = p.orcamentos.filter((o) => o >= entrada.precoCents).length;

  const status = !s
    ? { titulo: "Revise os campos", texto: "Use valores não negativos; capacidade e participantes inteiros.", tom: "erro" }
    : s.motivoInviavel === "contribuicao"
      ? { titulo: "Inviável", texto: "Cada participante gera contribuição zero ou negativa. Publicação bloqueada.", tom: "erro" }
      : s.motivoInviavel === "capacidade"
        ? { titulo: "Inviável", texto: `Seriam precisos ${s.minimoEconomico} participantes, acima da capacidade.`, tom: "erro" }
        : !resultado.ok
          ? { titulo: "Ajuste antes de publicar", texto: "Há condições não atendidas na lista abaixo.", tom: "aviso" }
          : s.participantes < minimo
            ? { titulo: "Viável, mas o esperado não fecha o grupo", texto: `Com ${s.participantes} participantes o mínimo de ${minimo} não seria atingido.`, tom: "aviso" }
            : { titulo: "Cenário viável", texto: `Com ${s.participantes} participantes a estimativa cobre os custos informados.`, tom: "ok" };
  const cores = { ok: "bg-sucesso-fundo text-sucesso", aviso: "bg-atencao-fundo text-atencao", erro: "bg-rosa text-destaque-escuro" }[status.tom];

  const numero = (chave: keyof typeof v, nome: string, desabilitado = false) => (
    <label className={rotulo}>
      {nome}
      <input
        inputMode="decimal"
        value={v[chave]}
        disabled={desabilitado}
        onChange={(e) => {
          setV({ ...v, [chave]: e.target.value });
          setRevisando(false);
        }}
        className={`${campo} disabled:opacity-50`}
      />
    </label>
  );

  const linhas: [string, string][] = s
    ? [
        ["Receita bruta", reais(s.receitaCents)],
        ["Custos totais", reais(s.custosCents)],
        ["Contribuição estimada", reais(s.contribuicaoCents)],
        ["Margem estimada", s.margemPercentual === null ? "—" : `${s.margemPercentual.toFixed(2).replace(".", ",")}%`],
        ["Contribuição por participante", reais(s.unitariaCents)],
        ["Ponto de equilíbrio", s.equilibrioParticipantes === null ? "não existe" : `${s.equilibrioParticipantes.toFixed(1).replace(".", ",")} participantes`],
        ["Mínimo econômico", economico === null ? "não existe" : `${economico} participantes`],
      ]
    : [];

  const pendentes = resultado.verificacoes.filter((c) => !c.ok);
  const verificacoes =
    pendentes.length === 0 ? (
      <p className="flex gap-2 text-sm">
        <span aria-hidden="true" className="font-extrabold text-sucesso">
          ✓
        </span>
        <span>Tudo conferido: produtor, vagas, valores e prazo.</span>
      </p>
    ) : (
      <ul className="flex flex-col gap-1 text-sm">
        {pendentes.map((c) => (
          <li key={c.codigo} className="flex gap-2">
            <span aria-hidden="true" className="font-extrabold text-destaque">
              ✕
            </span>
            <span>
              <span className="sr-only">Não atendida: </span>
              {c.texto}
            </span>
          </li>
        ))}
      </ul>
    );

  const ocultos: Record<string, string | number> = {
    casa: p.casa,
    produtor: p.produtor.slug,
    atividade: p.atividade,
    data: p.data,
    janela: p.janela.inicio,
    ...textos,
    ...entrada,
    materiaisInclusos: inclusos ? "sim" : "nao",
    minimo,
    prazoHoras,
    chave: p.chave,
    ...(p.apoioIa ? { apoioIa: p.apoioIa } : {}),
  };

  if (revisando && resultado.ok && s)
    return (
      <form action={enviar} className={`${cartao} flex flex-col gap-4`}>
        {Object.entries(ocultos).map(([nome, valor]) => (
          <input key={nome} type="hidden" name={nome} value={valor} />
        ))}
        <h2 className="text-xl font-extrabold">Revisar antes de publicar</h2>
        <dl className="max-w-2xl rounded-2xl border border-linha px-4">
          {[
            ["Experiência", textos.titulo],
            ["Quando", `${diaCurto(inicio)} · ${p.janela.inicio.replace(":", "h")} às ${p.janela.fim.replace(":", "h")}`],
            ["Produtor", p.produtor.name],
            ["Preço por participante", reais(entrada.precoCents)],
            ["Capacidade", `${entrada.capacidade} lugares`],
            ["Mínimo para confirmar", `${minimo} participantes`],
            ["Prazo de confirmação", prazoTexto],
            [`Contribuição estimada com ${s.participantes}`, reais(s.contribuicaoCents)],
          ].map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-4 border-b border-linha py-3 text-sm last:border-0">
              <dt className="text-secundario">{nome}</dt>
              <dd className="text-right font-bold">{valor}</dd>
            </div>
          ))}
        </dl>
        {verificacoes}
        <p className="rounded-xl bg-atencao-fundo p-3 text-sm text-atencao">
          Publicar reserva os lugares na janela. Não há edição depois; é possível cancelar. Confirmado o grupo, novas
          reservas seguem abertas até o início, enquanto houver vagas.
        </p>
        {estado.falhas.length > 0 && (
          <ul role="alert" className="rounded-xl bg-rosa p-3 text-sm font-semibold text-destaque-escuro">
            {estado.falhas.map((f) => (
              <li key={f}>Não publicada: {f}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={enviando} className={`${botaoCompacto} cursor-pointer disabled:opacity-60`}>
            {enviando ? "Publicando…" : "Aprovar e publicar"}
          </button>
          <button type="button" onClick={() => setRevisando(false)} className={`${botaoCompactoSecundario} cursor-pointer`}>
            Voltar e ajustar
          </button>
        </div>
      </form>
    );

  const quando = `${diaCurto(inicio)} · ${p.janela.inicio.replace(":", "h")} às ${p.janela.fim.replace(":", "h")}`;
  const resumo: [string, string][] = [
    ["Quando", quando],
    ["Com", p.produtor.name],
    ["Preço por pessoa", reais(entrada.precoCents)],
    ["Pessoas", economico === null ? "—" : `mínimo ${minimo} · até ${entrada.capacidade}`],
    ["Sobra estimada para a casa", s ? `${reais(s.contribuicaoCents)} com ${s.participantes} pessoas` : "—"],
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cartao} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Resumo</h2>
        <p className="text-sm">
          <strong>{p.interessados}</strong> {p.interessados === 1 ? "pessoa pediu" : "pessoas pediram"} {p.atividade.toLowerCase()} perto da sua casa.
        </p>
        <dl>
          {resumo.map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-4 border-b border-linha py-2 text-sm last:border-0">
              <dt className="text-secundario">{nome}</dt>
              <dd className="text-right font-bold">{valor}</dd>
            </div>
          ))}
        </dl>
        <div role="status" className={`rounded-xl p-3 ${cores}`}>
          <strong className="block">{status.titulo}</strong>
          <span className="text-sm">{status.texto}</span>
        </div>
        <p className="text-xs text-secundario">Estimativa com dados fictícios; interesse não é venda.</p>
      </section>

      {p.children}

      <details className={`${cartao} group`}>
        <summary className="cursor-pointer text-lg font-extrabold">Ajustar texto e valores (opcional)</summary>
        <div className="mt-4 flex flex-col gap-4">
      <section className={`${cartao} grid grid-cols-1 gap-3 md:grid-cols-2`}>
        <h2 className="text-lg font-extrabold md:col-span-2">Texto da experiência</h2>
        <label className={rotulo}>
          Título
          <input value={textos.titulo} maxLength={80} onChange={(e) => setTextos({ ...textos, titulo: e.target.value })} className={campo} />
        </label>
        <label className={rotulo}>
          O que está incluso
          <input value={textos.incluso} maxLength={300} onChange={(e) => setTextos({ ...textos, incluso: e.target.value })} className={campo} />
        </label>
        <label className={`${rotulo} md:col-span-2`}>
          Descrição
          <textarea rows={2} value={textos.descricao} maxLength={300} onChange={(e) => setTextos({ ...textos, descricao: e.target.value })} className={`${campo} py-2`} />
        </label>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={`${cartao} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Simulador financeiro</h2>
          <div className="grid grid-cols-2 gap-3">
            {numero("preco", "Preço por participante (R$)")}
            {numero("participantes", "Participantes esperados")}
            {numero("capacidade", "Capacidade máxima")}
            {numero("alimentacao", "Alimentação por pessoa (R$)")}
            {numero("materiais", "Materiais por pessoa (R$)", inclusos)}
            {numero("cache", "Cachê do produtor (R$)")}
            {numero("outros", "Outros custos fixos (R$)")}
            {numero("taxa", "Taxa hipotética da plataforma (%)")}
          </div>
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={inclusos} onChange={() => setInclusos(!inclusos)} className="size-5 accent-destaque" />
            Materiais já incluídos no cachê (não somar de novo)
          </label>
          <button
            type="button"
            onClick={() => {
              setV(inicial);
              setInclusos(false);
              setMinimoPedido(0);
            }}
            className={`${botaoCompactoSecundario} w-fit cursor-pointer`}
          >
            Restaurar valores sugeridos
          </button>
          <p className="text-xs text-secundario">
            Valores hipotéticos e editáveis. {s ? `${cabem} dos ${p.orcamentos.length} interesses informaram orçamento a partir deste preço.` : ""}
          </p>
        </section>

        <section className={`${cartao} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Resultado estimado</h2>
          <dl>
            {linhas.map(([nome, valor]) => (
              <div key={nome} className="flex justify-between gap-4 border-b border-linha py-2 text-sm last:border-0">
                <dt className="text-secundario">{nome}</dt>
                <dd className="text-right font-bold">{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-secundario">
            Estimativa de contribuição, não é lucro líquido nem taxa oficial do iFood. Não considera canibalização.
          </p>
        </section>
      </div>
        </div>
      </details>

      <section className={`${cartao} flex flex-col gap-4`}>
        <h2 className="text-lg font-extrabold">Publicar</h2>
        <div className="flex flex-wrap gap-8">
          <div>
            <p className="text-xs font-bold text-secundario">Mínimo para confirmar (só pode subir)</p>
            <div className="mt-1 flex items-center gap-3">
              <button type="button" aria-label="Diminuir mínimo" disabled={economico === null || minimo <= economico} onClick={() => setMinimoPedido(minimo - 1)} className={`${botaoCompactoSecundario} cursor-pointer disabled:opacity-40`}>
                −
              </button>
              <strong data-testid="minimo" className="min-w-8 text-center text-xl">{economico === null ? "—" : minimo}</strong>
              <button type="button" aria-label="Aumentar mínimo" disabled={economico === null || minimo >= entrada.capacidade} onClick={() => setMinimoPedido(minimo + 1)} className={`${botaoCompactoSecundario} cursor-pointer disabled:opacity-40`}>
                +
              </button>
            </div>
          </div>
          <fieldset>
            <legend className="text-xs font-bold text-secundario">Prazo de confirmação antes do evento</legend>
            <div className="mt-1 flex gap-2">
              {PRAZOS_EM_HORAS.map((h) => (
                <label key={h} className="cursor-pointer">
                  <input type="radio" name="prazo" checked={prazoHoras === h} onChange={() => setPrazoHoras(h)} className="peer sr-only" />
                  <span className="flex min-h-11 items-center rounded-full border border-linha px-4 text-sm font-bold peer-checked:border-destaque peer-checked:bg-destaque peer-checked:text-white peer-focus-visible:outline-3">
                    {h} h
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-secundario">O grupo precisa fechar até {prazoTexto}.</p>
          </fieldset>
        </div>
        {verificacoes}
        <button
          type="button"
          disabled={!resultado.ok}
          onClick={() => setRevisando(true)}
          className={`${botaoCompacto} w-fit cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {resultado.ok ? "Revisar e publicar" : "Publicação bloqueada: ajuste a proposta"}
        </button>
      </section>
    </div>
  );
}
