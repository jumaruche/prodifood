import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { Simulador } from "@/components/parceiro/Simulador";
import { campo, rotulo } from "@/components/estilos";
import type { Parametros } from "@/domain/filtros";
import { diaDaData, hora } from "@/domain/formatos";
import { dataLocal, diaDaSemana, ehData, somarDias } from "@/domain/horarios";
import { ehOciosa, janelaPorInicio, JANELAS, ocupacaoHabitual } from "@/domain/janelas";
import { carregarPainel } from "@/domain/painel";
import { atendeAgenda, avaliarProdutor, combinarProdutores } from "@/domain/produtores";
import {
  alimentacaoSugerida,
  entradaSugerida,
  gerarPropostaPorModelo,
  jaOfertado,
  TAXA_HIPOTETICA_BPS,
} from "@/domain/propostas";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { lerConfiguracao, nomeDoModelo } from "@/ia/config";
import { prepararProposta } from "@/ia/contextoDaProposta";
import { carregarPropostaDaIA } from "@/ia/proposta";
import { gerarPropostaIA } from "@/server/acoes-ia";
import { comSessao } from "@/server/sessao";

// Mensagens do resultado da última tentativa de geração (parâmetro "ia" da URL).
const AVISOS_DA_IA: Record<string, { tom: "ok" | "aviso"; texto: string }> = {
  gerada: { tom: "ok", texto: "Proposta gerada por IA. Revise os textos antes de publicar." },
  desabilitada: { tom: "aviso", texto: "A IA está indisponível agora. Mostramos a proposta por regras e modelo de texto." },
  tempo_esgotado: { tom: "aviso", texto: "A IA demorou demais e a chamada foi cancelada. Mostramos a proposta por regras. Tente novamente." },
  falha_api: { tom: "aviso", texto: "A IA falhou. Mostramos a proposta por regras. Tente novamente em instantes." },
  recusada: { tom: "aviso", texto: "A IA recusou o pedido. Mostramos a proposta por regras." },
  truncada: { tom: "aviso", texto: "A resposta da IA veio incompleta e foi descartada. Mostramos a proposta por regras." },
  invalida: { tom: "aviso", texto: "A resposta da IA não seguiu o formato esperado e foi descartada. Mostramos a proposta por regras." },
  validacao: { tom: "aviso", texto: "A resposta da IA foi descartada porque citava dados que o sistema não forneceu. Mostramos a proposta por regras." },
  limite_sessao: { tom: "aviso", texto: "Você atingiu o limite de propostas por IA desta sessão. Mostramos a proposta por regras." },
  limite_diario: { tom: "aviso", texto: "O limite diário de uso da IA foi atingido. Mostramos a proposta por regras." },
  limite_global: { tom: "aviso", texto: "O orçamento de IA da demonstração foi atingido. Mostramos a proposta por regras." },
  dados_invalidos: { tom: "aviso", texto: "Não foi possível montar os dados da proposta. Atualize a proposta e tente de novo." },
};

export default async function Proposta({ searchParams }: { searchParams: Promise<Parametros> }) {
  const q = await searchParams;
  const um = (n: string) => (typeof q[n] === "string" ? (q[n] as string) : "");
  const agora = new Date();
  const p = await comSessao((banco, sessao) => carregarPainel(banco, sessao, um("casa"), agora));
  const r = p.restaurante;
  const demanda = p.demanda.atividades.find((d) => d.atividade === um("atividade"));
  const produtor = p.produtores.find((x) => x.slug === um("produtor"));
  // O seletor de horário envia "data|janela"; os links das oportunidades enviam separados.
  const [data = "", inicio = ""] = um("quando") ? um("quando").split("|") : [um("data"), um("janela")];
  const janela = janelaPorInicio(inicio);
  if (!demanda || !produtor || !janela || !ehData(data)) redirect(`/parceiro/oportunidades?casa=${r.slug}`);

  const pedido = {
    atividade: demanda.atividade,
    regiao: r.neighborhood,
    diaSemana: diaDaSemana(data),
    periodo: janela.periodo,
    precoCents: demanda.medianaCents,
    alimentacaoCents: alimentacaoSugerida(demanda.categoria),
    taxaBps: TAXA_HIPOTETICA_BPS,
  };
  const avaliacao = avaliarProdutor(produtor, pedido);
  const { disponibilidade, produtoresOcupados } = p.janelaEm(data, janela);
  const sinais = p.sinais.filter((s) => s.regiao === r.neighborhood && s.atividade === demanda.atividade);
  const oportunidade = {
    demanda,
    sugestao: {
      diaSemana: pedido.diaSemana,
      data,
      janela,
      ocupacao: ocupacaoHabitual(r.slug, pedido.diaSemana, janela.inicio),
      interessesNaJanela: sinais.filter((s) => s.diaSemana === pedido.diaSemana && s.periodo === janela.periodo).length,
    },
    produtores: combinarProdutores(p.produtores, pedido),
  };
  const porModelo = gerarPropostaPorModelo(r, oportunidade, produtor);
  const preparada = prepararProposta(p, { atividade: demanda.atividade, produtor: produtor.slug, data, inicio: janela.inicio });
  const guardada = preparada
    ? await comSessao((banco, sessao) => carregarPropostaDaIA(banco, sessao.workspaceId, preparada.chave))
    : null;
  const proposta = guardada?.proposta ?? porModelo;
  const iaAtiva = lerConfiguracao(process.env).habilitada;
  const aviso = AVISOS_DA_IA[um("ia")];
  const entrada = entradaSugerida(demanda, produtor, disponibilidade.livres);

  // Outras janelas ociosas em que este produtor atende, nas próximas três semanas.
  const hoje = dataLocal(agora);
  const opcoes = Array.from({ length: 21 }, (_, i) => somarDias(hoje, i + 2)).flatMap((d) =>
    JANELAS.filter(
      (j) => atendeAgenda(produtor, diaDaSemana(d), j.periodo) && ehOciosa(ocupacaoHabitual(r.slug, diaDaSemana(d), j.inicio)),
    ).map((j) => ({ valor: `${d}|${j.inicio}`, texto: `${diaDaData(d)} · ${hora(j.inicio)} às ${hora(j.fim)}` })),
  );
  const atual = `${data}|${janela.inicio}`;
  const emCartaz = p.emCartaz(demanda.atividade);
  const repetida = jaOfertado(emCartaz, pedido.diaSemana, janela.periodo) ? emCartaz.find((c) => c.diaSemana === pedido.diaSemana && c.janela.periodo === janela.periodo) : undefined;
  if (!opcoes.some((o) => o.valor === atual))
    opcoes.unshift({ valor: atual, texto: `${diaDaData(data)} · ${hora(janela.inicio)} às ${hora(janela.fim)}` });

  const seletor = (
    <details className={`${cartao} group`}>
      <summary className="cursor-pointer font-bold">Mudar data ou horário</summary>
      <form className="mt-3 flex flex-wrap items-end gap-3">
        {["casa", "atividade", "produtor"].map((n) => (
          <input key={n} type="hidden" name={n} value={n === "casa" ? r.slug : um(n)} />
        ))}
        <label className={`${rotulo} min-w-64 flex-1`}>
          Datas e horários em que o produtor atende
          <select key={atual} name="quando" defaultValue={atual} className={campo}>
            {opcoes.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={`${botaoCompactoSecundario} cursor-pointer`}>
          Atualizar proposta
        </button>
      </form>
    </details>
  );

  const textoDaProposta = (
    <section className={`${cartao} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">O que será oferecido</h2>
        {guardada ? (
          <span className="rounded-full bg-[#efe5fb] px-3 py-1 text-xs font-bold text-[#5b2a91]">
            ✨ Texto de IA · {nomeDoModelo(guardada.modelo)}
          </span>
        ) : (
          <span className="rounded-full bg-[#e5eefb] px-3 py-1 text-xs font-bold text-[#1d4f91]">
            Texto padrão, não é IA
          </span>
        )}
      </div>
      {aviso && (
        <p
          role="status"
          className={`rounded-xl p-3 text-sm font-semibold ${aviso.tom === "ok" ? "bg-sucesso-fundo" : "bg-atencao-fundo text-atencao"}`}
        >
          {aviso.texto}
        </p>
      )}
      <p className="text-sm">{proposta.descricao}</p>
      <p className="text-sm text-secundario">
        <strong className="text-texto">Incluso:</strong> {proposta.incluso}
      </p>
      {preparada && iaAtiva && (
        <form action={gerarPropostaIA} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="casa" value={r.slug} />
          <input type="hidden" name="atividade" value={demanda.atividade} />
          <input type="hidden" name="produtor" value={produtor.slug} />
          <input type="hidden" name="quando" value={atual} />
          <BotaoEnvio className={`${botaoCompactoSecundario} cursor-pointer`} enviando="Gerando com IA…">
            {guardada ? "Escrever outra versão com IA" : "Escrever com IA"}
          </BotaoEnvio>
          <span className="text-xs text-secundario">A IA só reescreve o texto. Valores, vagas e produtor não mudam.</span>
        </form>
      )}
      {preparada && !iaAtiva && (
        <p className="text-xs text-secundario">IA indisponível nesta configuração: o texto padrão segue disponível.</p>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-bold">Por que esta proposta</summary>
        <div className="mt-2 flex flex-col gap-2 text-sm">
          <p>{proposta.justificativa}</p>
          <p className="text-secundario">{proposta.limitacoes.join(" ")}</p>
          {proposta.rejeitados.length > 0 && (
            <div>
              <strong>Outros produtores avaliados</strong>
              <ul className="text-secundario">
                {proposta.rejeitados.map((x) => (
                  <li key={x.produtor}>
                    {x.produtor}: {x.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link
            href={`/parceiro/produtores?${new URLSearchParams({ casa: r.slug, atividade: demanda.atividade, data, janela: janela.inicio })}`}
            className={`${botaoCompactoSecundario} w-fit`}
          >
            Comparar produtores
          </Link>
        </div>
      </details>
    </section>
  );

  return (
    <>
      <Titulo texto={`Proposta: ${proposta.titulo}`} apoio={`${r.name} com ${produtor.name}`} />

      {repetida && (
        <p role="status" className="rounded-xl bg-atencao-fundo p-4 text-sm font-semibold text-atencao">
          Já há “{repetida.titulo}” desta atividade em {diaDaData(repetida.data)}, no mesmo dia da semana e período.
          Publicar outra aqui disputa os mesmos interesses.{" "}
          <Link href={`/parceiro/experiencias/${repetida.ref}?casa=${r.slug}`} className="underline">
            Abrir experiência
          </Link>
        </p>
      )}

      {avaliacao.motivo === "regiao" || avaliacao.motivo === "disponibilidade" || produtoresOcupados.has(produtor.id) ? (
        <>
          <p role="alert" className="rounded-xl bg-rosa p-4 text-sm font-semibold text-destaque-escuro">
            {produtoresOcupados.has(produtor.id)
              ? "Este produtor já tem evento neste horário. Escolha outra data ou outro produtor."
              : "Este produtor não atende esta região ou horário. Escolha outra data ou outro produtor."}
          </p>
          {seletor}
        </>
      ) : (
        <>
          <Simulador
            key={`${atual}|${produtor.slug}|${guardada?.id ?? "regras"}`}
            casa={r.slug}
            regiao={r.neighborhood}
            atividade={demanda.atividade}
            data={data}
            janela={janela}
            produtor={produtor}
            produtorOcupado={false}
            livres={disponibilidade.livres}
            textos={{ titulo: proposta.titulo, descricao: proposta.descricao, incluso: proposta.incluso }}
            apoioIa={guardada?.id}
            entrada={entrada}
            orcamentos={sinais.map((s) => s.orcamentoCents)}
            interessados={oportunidade.sugestao.interessesNaJanela}
            chave={randomUUID()}
            agora={agora.getTime()}
          >
            {textoDaProposta}
          </Simulador>
          {seletor}
        </>
      )}
    </>
  );
}
