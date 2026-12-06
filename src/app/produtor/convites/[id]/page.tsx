import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { campo, rotulo } from "@/components/estilos";
import { Aviso } from "@/components/produtor/Avisos";
import { AVISO_CONDICIONAL, ROTULO_DO_CONVITE, Selo, TermosComerciais } from "@/components/produtor/Termos";
import { carregarConvite } from "@/domain/areaDoProdutor";
import { reais } from "@/domain/formatos";
import { ehUuid } from "@/domain/reservas";
import { responderAoConvite } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

export default async function Convite({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> }) {
  const { id } = await params;
  const { aviso } = await searchParams;
  if (!ehUuid(id)) notFound();
  const c = await comSessao((banco, sessao) => carregarConvite(banco, sessao, id));
  if (!c) notFound();
  const aberto = c.status === "enviado" || c.status === "visto";
  const resposta = c.response as { campo?: string; valor?: number; mensagem?: string } | null;
  return (
    <>
      <Link href="/produtor/convites" className="w-fit py-2 text-sm font-bold text-destaque">
        ← Oportunidades
      </Link>
      <Titulo texto={`${c.terms.atividade} em ${c.terms.restaurante}`} apoio="Convite gerado pelo sistema a partir de demanda registrada e janela ociosa." />
      <Aviso codigo={aviso} />
      <Selo rotulo={ROTULO_DO_CONVITE[c.status] ?? [c.status, "bg-[#efecee]"]} />
      <section className={`${cartao} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Termos da oportunidade</h2>
        <TermosComerciais t={c.terms} quemVe="produtor" />
      </section>
      <section className={`${cartao} flex flex-col gap-2`}>
        <h2 className="text-lg font-extrabold">Por que você?</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {c.explanation.escolhido.regras.map((r) => (
            <li key={r.texto}>
              {r.ok ? "✓" : "✗"} {r.texto}
            </li>
          ))}
        </ul>
      </section>
      <p className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">{AVISO_CONDICIONAL}</p>
      {c.status === "ajuste_solicitado" && resposta && (
        <p className={`${cartao} text-sm`}>
          Você pediu ajuste: {resposta.campo === "minimo" ? `mínimo de ${resposta.valor} participantes` : `cachê de ${reais(resposta.valor ?? 0)}`}
          {resposta.mensagem ? ` — “${resposta.mensagem}”` : ""}. O restaurante decide; o resultado aparece nesta lista.
        </p>
      )}
      {c.status === "interessado" && (
        <Link href="/produtor/aprovacao" className={`${botaoCompacto} w-fit`}>
          Acompanhar a proposta
        </Link>
      )}
      {aberto && (
        <section className={`${cartao} flex flex-col gap-4`}>
          <h2 className="text-lg font-extrabold">Sua resposta</h2>
          <form action={responderAoConvite} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="acao" value="interesse" />
            <BotaoEnvio className={botaoCompacto} enviando="Registrando…">
              Tenho interesse e disponibilidade
            </BotaoEnvio>
            <p className="text-xs text-secundario">Registra sua disponibilidade e estes termos. Não é contrato.</p>
          </form>
          <form action={responderAoConvite} className="grid grid-cols-1 gap-2 border-t border-linha pt-4 sm:grid-cols-3">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="acao" value="ajuste" />
            <label className={rotulo}>
              Ajustar
              <select name="campo" className={campo}>
                <option value="cache">Cachê fixo (R$)</option>
                <option value="minimo">Mínimo de participantes</option>
              </select>
            </label>
            <label className={rotulo}>
              Novo valor
              <input name="valor" inputMode="decimal" required className={campo} />
            </label>
            <label className={rotulo}>
              Mensagem (opcional)
              <input name="mensagem" maxLength={300} className={campo} />
            </label>
            <BotaoEnvio className={`${botaoCompactoSecundario} w-fit sm:col-span-3`}>Pedir ajuste ao restaurante</BotaoEnvio>
          </form>
          <form action={responderAoConvite} className="border-t border-linha pt-4">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="acao" value="recusar" />
            <BotaoEnvio className={botaoCompactoSecundario}>Recusar convite</BotaoEnvio>
          </form>
        </section>
      )}
    </>
  );
}
