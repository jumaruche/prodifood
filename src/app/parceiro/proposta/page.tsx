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
import { comSessao } from "@/server/sessao";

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
  const proposta = gerarPropostaPorModelo(r, oportunidade, produtor);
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

  return (
    <>
      <Titulo
        texto={`Proposta: ${proposta.titulo}`}
        apoio={`${r.name} · ${produtor.name} · ${disponibilidade.livres} vagas livres na data durante toda a duração`}
      />
      <form className={`${cartao} flex flex-wrap items-end gap-3`}>
        {["casa", "atividade", "produtor"].map((n) => (
          <input key={n} type="hidden" name={n} value={n === "casa" ? r.slug : um(n)} />
        ))}
        <label className={`${rotulo} min-w-64 flex-1`}>
          Data e horário (janelas ociosas em que o produtor atende)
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

      {repetida && (
        <p role="status" className="rounded-xl bg-atencao-fundo p-4 text-sm font-semibold text-atencao">
          Já há “{repetida.titulo}” desta atividade em {diaDaData(repetida.data)}, no mesmo dia da semana e período.
          Publicar outra aqui disputa os mesmos interesses.{" "}
          <Link href={`/parceiro/experiencias/${repetida.ref}?casa=${r.slug}`} className="underline">
            Abrir experiência
          </Link>
        </p>
      )}

      <section className={`${cartao} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Proposta sugerida</h2>
          <span className="rounded-full bg-[#e5eefb] px-3 py-1 text-xs font-bold text-[#1d4f91]">
            Gerada por regras e modelo de texto, não é IA
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl bg-sucesso-fundo p-3 text-sm">
            <strong className="block">Por que agora</strong>
            {proposta.justificativa}
          </div>
          <div className="rounded-xl bg-atencao-fundo p-3 text-sm">
            <strong className="block">Limitações</strong>
            {proposta.limitacoes.join(" ")}
          </div>
          <div className="rounded-xl bg-rosa p-3 text-sm">
            <strong className="block">Candidatos rejeitados</strong>
            {proposta.rejeitados.length === 0 ? (
              "Nenhum para esta atividade e horário."
            ) : (
              <ul>
                {proposta.rejeitados.map((x) => (
                  <li key={x.produtor}>
                    {x.produtor}: {x.motivo}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <Link href={`/parceiro/produtores?${new URLSearchParams({ casa: r.slug, atividade: demanda.atividade, data, janela: janela.inicio })}`} className={`${botaoCompactoSecundario} w-fit`}>
          Comparar produtores
        </Link>
      </section>

      {avaliacao.motivo === "regiao" || avaliacao.motivo === "disponibilidade" || produtoresOcupados.has(produtor.id) ? (
        <p role="alert" className="rounded-xl bg-rosa p-4 text-sm font-semibold text-destaque-escuro">
          {produtoresOcupados.has(produtor.id)
            ? "Este produtor já tem evento neste horário. Escolha outra data ou outro produtor."
            : "Este produtor não atende esta região ou horário. Escolha outra data ou outro produtor."}
        </p>
      ) : (
        <Simulador
          key={`${atual}|${produtor.slug}`}
          casa={r.slug}
          regiao={r.neighborhood}
          atividade={demanda.atividade}
          data={data}
          janela={janela}
          produtor={produtor}
          produtorOcupado={false}
          livres={disponibilidade.livres}
          textos={{ titulo: proposta.titulo, descricao: proposta.descricao, incluso: proposta.incluso }}
          entrada={entrada}
          orcamentos={sinais.map((s) => s.orcamentoCents)}
          chave={randomUUID()}
          agora={agora.getTime()}
        />
      )}
    </>
  );
}
