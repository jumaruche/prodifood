import { cartao, Indicador, Titulo } from "@/components/parceiro/Blocos";
import { carregarAreaDoProdutor, faixaDeRemuneracao } from "@/domain/areaDoProdutor";
import { diaDaData, reais } from "@/domain/formatos";
import { comSessao } from "@/server/sessao";

export default async function Ganhos() {
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  const publicadas = area.propostas.filter((p) => p.status === "publicada");
  const emAndamento = area.propostas.filter((p) => ["aguardando_restaurante", "aguardando_produtor", "reaprovacao_do_produtor", "bloqueada"].includes(p.status));
  const soma = (xs: typeof publicadas, k: "minima" | "maxima" | "cache") => xs.reduce((s, p) => s + faixaDeRemuneracao(p.terms)[k], 0);
  const faixa = (xs: typeof publicadas) => `${reais(soma(xs, "minima"))} a ${reais(soma(xs, "maxima"))}`;
  return (
    <>
      <Titulo texto="Ganhos estimados" apoio="Estimativa de demonstração calculada pelo sistema a partir dos termos aceitos. Não há pagamento real nem recebimento." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Indicador nome="Cachê dos eventos publicados" valor={<span className="text-xl">{reais(soma(publicadas, "cache"))}</span>} nota="seu ganho fixo, independe do público" />
        <Indicador nome="Total a receber (publicados)" valor={<span className="text-xl">{faixa(publicadas)}</span>} nota="cachê + reembolso de materiais, do mínimo à lotação" />
        <Indicador nome="Em andamento" valor={<span className="text-xl">{faixa(emAndamento)}</span>} nota="ainda dependem de aprovação e confirmação" />
      </div>
      {[...publicadas, ...emAndamento].length > 0 && (
        <div className={`${cartao} overflow-x-auto`}>
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="pb-2 text-left text-xs text-secundario">
              Total = cachê fixo + reembolso de materiais (custo por participante, quando você fornece os materiais). O reembolso é repasse de custo, não ganho adicional.
            </caption>
            <thead>
              <tr className="text-xs text-secundario">
                <th scope="col" className="pb-2">Evento</th>
                <th scope="col" className="pb-2">Data</th>
                <th scope="col" className="pb-2 text-right">Cachê</th>
                <th scope="col" className="pb-2 text-right">Reembolso de materiais</th>
                <th scope="col" className="pb-2 text-right">Total (mín. a lotação)</th>
              </tr>
            </thead>
            <tbody>
              {[...publicadas, ...emAndamento].map((p) => {
                const f = faixaDeRemuneracao(p.terms);
                return (
                  <tr key={p.id} className="border-t border-linha">
                    <td className="py-2">{p.content.titulo}</td>
                    <td className="py-2">{diaDaData(p.terms.data)}</td>
                    <td className="py-2 text-right">{reais(f.cache)}</td>
                    <td className="py-2 text-right">{f.reembolsoMaximo > 0 ? `${reais(f.reembolsoMinimo)} a ${reais(f.reembolsoMaximo)}` : "—"}</td>
                    <td className="py-2 text-right">{reais(f.minima)} a {reais(f.maxima)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
