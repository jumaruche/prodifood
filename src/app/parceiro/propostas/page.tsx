import Link from "next/link";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { AvisoDePropostas } from "@/components/parceiro/AvisosDePropostas";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { SeletorDeCasa } from "@/components/parceiro/Navegacao";
import { ROTULO_DA_PROPOSTA, ROTULO_DO_CONVITE, Selo } from "@/components/produtor/Termos";
import { carregarDoRestaurante, faixaDeRemuneracao } from "@/domain/areaDoProdutor";
import { diaDaData, hora, reais } from "@/domain/formatos";
import { carregarPainel } from "@/domain/painel";
import { decidirAjusteDoConvite, rodarDeteccao, simularProdutorDaBase } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

interface Parametros {
  casa?: string;
  aviso?: string;
  radar?: string;
}

export default async function Propostas({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { casa, aviso, radar } = await searchParams;
  const { painel, dados } = await comSessao(async (banco, sessao) => {
    const painel = await carregarPainel(banco, sessao, typeof casa === "string" ? casa : undefined, new Date());
    return { painel, dados: await carregarDoRestaurante(banco, sessao, painel.restaurante.slug, new Date()) };
  });
  const slug = painel.restaurante.slug;
  const emAberto = dados.convites.filter((c) => ["enviado", "visto", "ajuste_solicitado"].includes(c.status));
  const historico = dados.convites.filter((c) => !["enviado", "visto", "ajuste_solicitado"].includes(c.status));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo texto="Propostas recebidas" apoio="O sistema identifica oportunidades, convida produtores compatíveis e traz a proposta pronta depois que um produtor demonstra interesse. Nada é publicado sem a sua aprovação." />
        <SeletorDeCasa casas={painel.restaurantes} atual={slug} />
      </div>
      <AvisoDePropostas aviso={aviso} radar={radar} />
      <form action={rodarDeteccao} className={`${cartao} flex flex-wrap items-center justify-between gap-3`}>
        <input type="hidden" name="casa" value={slug} />
        <p className="max-w-xl text-sm">
          A busca por oportunidades é determinística (demanda da região, janelas ociosas, produtores compatíveis) e roda sozinha a cada interesse novo. Use o botão para rodá-la agora.
        </p>
        <BotaoEnvio className={botaoCompacto} enviando="Procurando…">
          Rodar radar de oportunidades
        </BotaoEnvio>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Propostas para analisar</h2>
        {dados.propostas.length === 0 ? (
          <p className={`${cartao} text-sm`}>Nenhuma proposta ainda. Ela aparece quando um produtor responde “tenho interesse” a um convite.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {dados.propostas.map((p) => {
              const f = faixaDeRemuneracao(p.terms);
              return (
                <article key={p.id} className={`${cartao} flex flex-col gap-2`}>
                  <h3 className="text-lg font-extrabold">{p.content.titulo}</h3>
                  <p className="text-sm text-secundario">
                    {p.produtorNome}
                    {p.produtorDaBase ? " (base sintética)" : ""} · {diaDaData(p.terms.data)}, {hora(p.terms.janelaInicio)} às {hora(p.terms.janelaFim)}
                  </p>
                  <Selo rotulo={ROTULO_DA_PROPOSTA[p.status] ?? [p.status, "bg-[#efecee]"]} />
                  <p className="text-sm">
                    Preço {reais(p.terms.entrada.precoCents)} · mínimo {p.terms.minimo} · remuneração do produtor {reais(f.minima)} a {reais(f.maxima)}
                  </p>
                  <Link href={`/parceiro/propostas/${p.id}?casa=${slug}`} className={`${botaoCompactoSecundario} mt-auto w-fit`}>
                    {p.status === "aguardando_restaurante" ? "Analisar e decidir" : "Ver proposta"}
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Convites enviados a produtores</h2>
        {emAberto.length === 0 && <p className={`${cartao} text-sm`}>Nenhum convite aguardando resposta.</p>}
        {emAberto.map((c) => (
          <article key={c.id} className={`${cartao} flex flex-col gap-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold">
                {c.terms.atividade} com {c.produtorNome}
                {c.produtorDaBase ? " (base sintética)" : ""}
              </h3>
              <Selo rotulo={ROTULO_DO_CONVITE[c.status] ?? [c.status, "bg-[#efecee]"]} />
            </div>
            <p className="text-sm text-secundario">
              {diaDaData(c.terms.data)}, {hora(c.terms.janelaInicio)} às {hora(c.terms.janelaFim)} · cachê {reais(c.terms.entrada.cacheCents)} · mínimo {c.terms.minimo}
            </p>
            {c.status === "ajuste_solicitado" && (
              <div className="flex flex-col gap-2 rounded-xl bg-atencao-fundo p-3 text-sm">
                <p>
                  O produtor pediu ajuste:{" "}
                  <strong>
                    {(c.response as { campo?: string })?.campo === "minimo"
                      ? `mínimo de ${(c.response as { valor?: number }).valor} participantes`
                      : `cachê de ${reais((c.response as { valor?: number })?.valor ?? 0)}`}
                  </strong>
                  {(c.response as { mensagem?: string })?.mensagem ? ` — “${(c.response as { mensagem?: string }).mensagem}”` : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["aceitar", "recusar"] as const).map((acao) => (
                    <form key={acao} action={decidirAjusteDoConvite}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="casa" value={slug} />
                      <input type="hidden" name="acao" value={acao} />
                      <BotaoEnvio className={acao === "aceitar" ? botaoCompacto : botaoCompactoSecundario}>
                        {acao === "aceitar" ? "Aceitar ajuste" : "Manter termos originais"}
                      </BotaoEnvio>
                    </form>
                  ))}
                </div>
              </div>
            )}
            {c.produtorDaBase && c.status !== "ajuste_solicitado" && (
              <form action={simularProdutorDaBase} className="flex flex-col gap-1">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="casa" value={slug} />
                <input type="hidden" name="etapa" value="interesse" />
                <BotaoEnvio className={`${botaoCompactoSecundario} w-fit`}>Simular resposta do produtor: tenho interesse</BotaoEnvio>
                <span className="text-xs text-secundario">Simulação: produtores da base sintética não têm quem responda. A resposta é marcada como simulada.</span>
              </form>
            )}
            {!c.produtorDaBase && <p className="text-xs text-secundario">Aguardando a resposta do produtor na área dele.</p>}
          </article>
        ))}
        {historico.length > 0 && (
          <details className={cartao}>
            <summary className="cursor-pointer text-sm font-bold">Convites encerrados ({historico.length})</summary>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {historico.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {c.terms.atividade} · {c.produtorNome}
                  </span>
                  <Selo rotulo={ROTULO_DO_CONVITE[c.status] ?? [c.status, "bg-[#efecee]"]} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </>
  );
}
