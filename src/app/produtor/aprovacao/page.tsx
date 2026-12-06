import Link from "next/link";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { Aviso } from "@/components/produtor/Avisos";
import { AVISO_CONDICIONAL, ROTULO_DA_PROPOSTA, Selo, TermosComerciais } from "@/components/produtor/Termos";
import { carregarAreaDoProdutor } from "@/domain/areaDoProdutor";
import { confirmarComoProdutor } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

export default async function Aprovacao({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  const abertas = area.propostas.filter((p) => !["publicada", "recusada_pelo_restaurante", "recusada_pelo_produtor", "expirada"].includes(p.status));
  const encerradas = area.propostas.filter((p) => ["recusada_pelo_restaurante", "recusada_pelo_produtor", "expirada"].includes(p.status));
  return (
    <>
      <Titulo texto="Aguardando aprovação" apoio="Propostas geradas depois do seu interesse. A publicação só acontece quando o restaurante aprova e você confirma." />
      <Aviso codigo={aviso} />
      {abertas.length === 0 && <p className={`${cartao} text-sm`}>Nenhuma proposta em andamento. Responda a um convite em <Link href="/produtor/convites" className="font-bold text-destaque underline">Oportunidades</Link>.</p>}
      {abertas.map((p) => {
        const vez = p.status === "aguardando_produtor" || p.status === "reaprovacao_do_produtor" || p.status === "bloqueada";
        return (
          <article key={p.id} className={`${cartao} flex flex-col gap-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{p.content.titulo}</h2>
              <Selo rotulo={ROTULO_DA_PROPOSTA[p.status] ?? [p.status, "bg-[#efecee]"]} />
            </div>
            <TermosComerciais t={p.terms} quemVe="produtor" />
            {p.status === "aguardando_restaurante" && <p className="text-sm text-secundario">O restaurante ainda vai analisar. Você será chamado a confirmar se ele aprovar.</p>}
            {p.status === "reaprovacao_do_produtor" && (
              <p className="rounded-xl bg-rosa p-3 text-sm font-semibold text-destaque-escuro">O restaurante alterou termos que afetam você (participantes). Revise os valores acima e confirme de novo.</p>
            )}
            {p.status === "bloqueada" && (
              <p className="rounded-xl bg-rosa p-3 text-sm font-semibold text-destaque-escuro">Publicação bloqueada na revalidação: {p.blockReason ?? "condição mudou"}. Você pode tentar de novo ou recusar.</p>
            )}
            <p className="text-xs text-secundario">{AVISO_CONDICIONAL}</p>
            {vez && (
              <div className="flex flex-wrap gap-2">
                <form action={confirmarComoProdutor}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="versao" value={p.termsVersion} />
                  <input type="hidden" name="acao" value="confirmar" />
                  <BotaoEnvio className={botaoCompacto} enviando="Publicando…">
                    Confirmar participação e publicar
                  </BotaoEnvio>
                </form>
                <form action={confirmarComoProdutor}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="versao" value={p.termsVersion} />
                  <input type="hidden" name="acao" value="recusar" />
                  <BotaoEnvio className={botaoCompactoSecundario}>Recusar</BotaoEnvio>
                </form>
              </div>
            )}
          </article>
        );
      })}
      {encerradas.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-extrabold">Encerradas</h2>
          {encerradas.map((p) => (
            <div key={p.id} className={`${cartao} flex flex-wrap items-center justify-between gap-2 text-sm`}>
              <span>{p.content.titulo}</span>
              <Selo rotulo={ROTULO_DA_PROPOSTA[p.status] ?? [p.status, "bg-[#efecee]"]} />
            </div>
          ))}
        </section>
      )}
    </>
  );
}
