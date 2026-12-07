import Link from "next/link";
import { botaoCompacto, cartao, Titulo } from "@/components/parceiro/Blocos";
import { BotaoDeExemplo } from "@/components/produtor/BotaoDeExemplo";
import { Selo, ROTULO_DO_CONVITE } from "@/components/produtor/Termos";
import { carregarAreaDoProdutor, faixaDeRemuneracao } from "@/domain/areaDoProdutor";
import { diaDaData, hora, reais } from "@/domain/formatos";
import { abrirConvite } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

export default async function Convites() {
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  if (!area.produtor)
    return (
      <>
        <Titulo texto="Oportunidades recebidas" />
        <div className={`${cartao} flex flex-col gap-3 text-sm`}>
          <p>
            Cadastre o seu perfil para receber convites. <Link href="/produtor/perfil" className="font-bold text-destaque underline">Criar perfil</Link>
          </p>
          <BotaoDeExemplo />
        </div>
      </>
    );
  return (
    <>
      <Titulo texto="Oportunidades recebidas" apoio="Convites enviados pelo sistema quando há demanda real na região e janela livre no restaurante." />
      {area.convites.length === 0 ? (
        <p className={`${cartao} text-sm`}>
          Nenhum convite ainda. Eles aparecem quando consumidores registram interesse na sua região e o restaurante tem janela ociosa. Você pode pedir uma nova busca na visão geral.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {area.convites.map((c) => {
            const f = faixaDeRemuneracao(c.terms);
            const aberto = c.status === "enviado" || c.status === "visto";
            return (
              <article key={c.id} className={`${cartao} flex flex-col gap-3`}>
                <div>
                  <h2 className="text-lg font-extrabold">{c.terms.atividade} · {c.terms.restaurante}</h2>
                  <p className="text-sm text-secundario">
                    {c.terms.bairro} · {diaDaData(c.terms.data)}, {hora(c.terms.janelaInicio)} às {hora(c.terms.janelaFim)}
                  </p>
                </div>
                <Selo rotulo={ROTULO_DO_CONVITE[c.status] ?? [c.status, "bg-[#efecee]"]} />
                <p className="text-sm">
                  Remuneração estimada <strong>{reais(f.minima)} a {reais(f.maxima)}</strong> · mínimo {c.terms.minimo} participantes
                </p>
                <form action={abrirConvite} className="mt-auto">
                  <input type="hidden" name="id" value={c.id} />
                  <button className={botaoCompacto}>{aberto ? "Ver detalhes e responder" : "Ver detalhes"}</button>
                </form>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
