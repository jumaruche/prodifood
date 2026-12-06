import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { AvisoDePropostas } from "@/components/parceiro/AvisosDePropostas";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { campo, rotulo } from "@/components/estilos";
import { AVISO_CONDICIONAL, ROTULO_DA_PROPOSTA, Selo, TermosComerciais } from "@/components/produtor/Termos";
import { carregarProposta } from "@/domain/areaDoProdutor";
import { reais } from "@/domain/formatos";
import { ehUuid } from "@/domain/reservas";
import { simular } from "@/domain/simulador";
import { decidirPropostaDoProdutor, pedirTextoPorIA, simularProdutorDaBase } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

interface Quebra {
  receita: number;
  alimentacao: number;
  materiais: number;
  cache: number;
  taxa: number;
  contribuicao: number;
}
const decimal = (c: number) => (c / 100).toFixed(2).replace(".", ",");

export default async function Proposta({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ casa?: string; aviso?: string; ia?: string }>;
}) {
  const { id } = await params;
  const { casa, aviso, ia } = await searchParams;
  if (!ehUuid(id)) notFound();
  const p = await comSessao((banco, sessao) => carregarProposta(banco, sessao, id));
  if (!p) notFound();
  const slug = casa ?? p.terms.restauranteSlug;
  const t = p.terms;
  const f = t.entrada;
  const quebra = (participantes: number): Quebra => {
    const x = simular({ ...f, participantes })!;
    const n = Math.min(participantes, f.capacidade);
    return {
      receita: x.receitaCents,
      alimentacao: f.alimentacaoCents * n,
      materiais: (f.materiaisInclusos ? 0 : f.materiaisCents) * n,
      cache: f.cacheCents + f.outrosCents,
      taxa: x.taxaPorParticipanteCents * n,
      contribuicao: x.contribuicaoCents,
    };
  };
  const cenarios = [quebra(t.minimo), quebra(f.participantes), quebra(f.capacidade)];
  const decide = p.status === "aguardando_restaurante";
  const aguardaProdutor = p.status === "aguardando_produtor" || p.status === "reaprovacao_do_produtor" || p.status === "bloqueada";
  return (
    <>
      <Link href={`/parceiro/propostas?casa=${slug}`} className="w-fit py-2 text-sm font-bold text-destaque">
        ← Propostas recebidas
      </Link>
      <Titulo texto={p.content.titulo} apoio={`Com ${p.produtorNome}${p.produtorDaBase ? " (produtor da base sintética)" : ""}`} />
      <AvisoDePropostas aviso={aviso} ia={ia} />
      <Selo rotulo={ROTULO_DA_PROPOSTA[p.status] ?? [p.status, "bg-[#efecee]"]} />
      {p.status === "bloqueada" && (
        <p className="rounded-xl bg-rosa p-3 text-sm font-semibold text-destaque-escuro">Bloqueada na revalidação: {p.blockReason ?? "uma condição mudou"}.</p>
      )}
      {p.status === "publicada" && p.experienceId && (
        <Link href={`/parceiro/experiencias/${p.experienceId}?casa=${slug}`} className={`${botaoCompacto} w-fit`}>
          Abrir a experiência publicada
        </Link>
      )}

      <section className={`${cartao} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Texto da proposta</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${p.content.origem === "ia" ? "bg-rosa text-destaque-escuro" : "bg-[#efecee]"}`}>
            {p.content.origem === "ia" ? "Elaborado com IA (proposta@v2)" : "Texto por regras e modelo"}
          </span>
        </div>
        <p className="text-sm">{p.content.descricao}</p>
        <p className="text-sm">
          <strong>Incluso:</strong> {p.content.incluso}
        </p>
        <p className="text-sm text-secundario">{p.content.justificativa}</p>
        {p.content.limitacoes.length > 0 && (
          <ul className="list-disc pl-5 text-xs text-secundario">
            {p.content.limitacoes.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        )}
        <p className="text-xs text-secundario">Valores, datas, capacidade e cálculos vêm do sistema; a IA só redige o texto.</p>
        {p.content.origem !== "ia" && ["aguardando_restaurante", "aguardando_produtor", "reaprovacao_do_produtor"].includes(p.status) && (
          <form action={pedirTextoPorIA}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="casa" value={slug} />
            <BotaoEnvio className={`${botaoCompactoSecundario} w-fit`} enviando="Escrevendo…">
              Pedir o texto à IA
            </BotaoEnvio>
          </form>
        )}
      </section>

      <section className={`${cartao} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Termos e simulação financeira</h2>
        <TermosComerciais t={t} quemVe="restaurante" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <caption className="pb-2 text-left text-xs text-secundario">
              Estimativa de demonstração. Taxa hipotética de {(f.taxaBps / 100).toFixed(0)}% sobre a receita; sem pagamento real.
            </caption>
            <thead>
              <tr className="text-xs text-secundario">
                <th scope="col" className="pb-2">Item</th>
                <th scope="col" className="pb-2 text-right">Mínimo ({t.minimo})</th>
                <th scope="col" className="pb-2 text-right">Esperado ({f.participantes})</th>
                <th scope="col" className="pb-2 text-right">Cheio ({f.capacidade})</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Receita", (q: Quebra) => q.receita],
                  ["Alimentação", (q: Quebra) => q.alimentacao],
                  [t.produtor.fornecemMateriais ? "Materiais (reembolsados ao produtor)" : "Materiais (custo da casa)", (q: Quebra) => q.materiais],
                  ["Cachê fixo do produtor", (q: Quebra) => q.cache],
                  ["Taxa hipotética", (q: Quebra) => q.taxa],
                  ["Contribuição", (q: Quebra) => q.contribuicao],
                  ["Repasse total ao produtor", (q: Quebra) => q.cache + (t.produtor.fornecemMateriais ? q.materiais : 0)],
                ] as [string, (q: Quebra) => number][]
              ).map(([nome, fn]) => (
                <tr key={nome} className="border-t border-linha">
                  <th scope="row" className="py-2 font-semibold">{nome}</th>
                  {cenarios.map((q, i) => (
                    <td key={i} className="py-2 text-right">{reais(fn(q))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-secundario">{AVISO_CONDICIONAL}</p>
      </section>

      {decide && (
        <section className={`${cartao} flex flex-col gap-4`}>
          <h2 className="text-lg font-extrabold">Sua decisão</h2>
          <form action={decidirPropostaDoProdutor} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="casa" value={slug} />
            <input type="hidden" name="acao" value="aprovar" />
            <BotaoEnvio className={botaoCompacto}>Aprovar e enviar ao produtor para confirmação</BotaoEnvio>
            <p className="text-xs text-secundario">A experiência só é publicada depois que o produtor confirmar e a disponibilidade for revalidada.</p>
          </form>
          <form action={decidirPropostaDoProdutor} className="grid grid-cols-1 gap-3 border-t border-linha pt-4 sm:grid-cols-3">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="casa" value={slug} />
            <input type="hidden" name="acao" value="ajustar" />
            <label className={rotulo}>
              Preço por pessoa (R$)
              <input name="preco" inputMode="decimal" defaultValue={decimal(f.precoCents)} className={campo} />
            </label>
            <label className={rotulo}>
              Mínimo de participantes
              <input name="minimo" type="number" inputMode="numeric" defaultValue={t.minimo} className={campo} />
            </label>
            <label className={rotulo}>
              Capacidade
              <input name="capacidade" type="number" inputMode="numeric" defaultValue={f.capacidade} className={campo} />
            </label>
            <p className="text-xs text-secundario sm:col-span-3">
              Mudar só o preço mantém a aprovação. Mudar mínimo ou capacidade volta ao produtor para nova confirmação. O sistema recalcula e recusa valores inviáveis.
            </p>
            <BotaoEnvio className={`${botaoCompactoSecundario} w-fit sm:col-span-3`}>Aplicar ajuste e enviar</BotaoEnvio>
          </form>
          <form action={decidirPropostaDoProdutor} className="border-t border-linha pt-4">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="casa" value={slug} />
            <input type="hidden" name="acao" value="recusar" />
            <BotaoEnvio className={botaoCompactoSecundario}>Recusar proposta</BotaoEnvio>
          </form>
        </section>
      )}

      {aguardaProdutor && (
        <section className={`${cartao} flex flex-col gap-2`}>
          <h2 className="text-lg font-extrabold">Aguardando o produtor</h2>
          {p.produtorDaBase ? (
            <form action={simularProdutorDaBase} className="flex flex-col gap-1">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="casa" value={slug} />
              <input type="hidden" name="etapa" value="confirmar" />
              <input type="hidden" name="versao" value={p.termsVersion} />
              <BotaoEnvio className={`${botaoCompacto} w-fit`} enviando="Revalidando…">
                Simular confirmação do produtor e publicar
              </BotaoEnvio>
              <span className="text-xs text-secundario">Simulação: produtor da base sintética. A publicação revalida capacidade, agenda e finanças como no caso real.</span>
            </form>
          ) : (
            <p className="text-sm">O produtor confirma na área dele. Você é avisado aqui quando a experiência for publicada.</p>
          )}
        </section>
      )}
    </>
  );
}
