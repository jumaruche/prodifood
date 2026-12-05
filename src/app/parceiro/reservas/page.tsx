import Link from "next/link";
import { botaoCompacto, cartao, Titulo } from "@/components/parceiro/Blocos";
import { Situacao } from "@/components/Situacao";
import { processarPrazos } from "@/domain/experiencias";
import { listarTodasAsReservasDeExperiencia } from "@/domain/painel";
import { diaCurto, horaCurta } from "@/domain/formatos";
import { listarReservas } from "@/domain/reservas";
import { comSessao } from "@/server/sessao";

function Tabela({ colunas, linhas }: { colunas: string[]; linhas: [string, React.ReactNode[]][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-linha bg-white">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="text-xs text-secundario">
          <tr>
            {colunas.map((c) => (
              <th key={c} scope="col" className="border-b border-linha px-4 py-3 font-bold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map(([chave, celulas]) => (
            <tr key={chave} className="border-b border-linha last:border-0">
              {celulas.map((c, i) => (
                <td key={i} className={`px-4 py-3 ${i === 0 ? "font-bold" : ""}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function ReservasRecebidas() {
  const { mesas, experiencias } = await comSessao(async (banco, sessao) => {
    await processarPrazos(banco, sessao, new Date());
    return {
      mesas: await listarReservas(banco, sessao),
      experiencias: await listarTodasAsReservasDeExperiencia(banco, sessao),
    };
  });
  const ativas = mesas.filter((r) => r.status === "confirmed");
  const lugares = ativas.reduce((t, r) => t + r.pessoas, 0);
  const emExperiencias = (origem: "consumer" | "simulation") =>
    experiencias.filter((r) => r.origem === origem && r.status === "active").reduce((t, r) => t + r.pessoas, 0);

  return (
    <>
      <Titulo
        texto="Reservas recebidas nesta sessão"
        apoio={`${ativas.length === 1 ? "1 reserva de mesa confirmada" : `${ativas.length} reservas de mesa confirmadas`}, ${lugares} ${lugares === 1 ? "lugar" : "lugares"}. Pré-pedido, pagamento, transporte e cozinha ainda não fazem parte desta versão.`}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Mesas</h2>
        {mesas.length === 0 ? (
          <div className={`${cartao} flex flex-col items-start gap-3`}>
            <p className="text-sm">Nenhuma reserva de mesa. Faça uma no perfil de consumidor.</p>
            <Link href="/comer-fora" className={botaoCompacto}>
              Ir para o consumidor
            </Link>
          </div>
        ) : (
          <Tabela
            colunas={["Restaurante", "Data", "Horário", "Pessoas", "Situação"]}
            linhas={mesas.map((r) => [r.id, [r.restaurante, diaCurto(r.inicio), horaCurta(r.inicio), r.pessoas, <Situacao key="s" estado={r.status} />]])}
          />
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Experiências</h2>
        <p className="text-sm text-secundario">
          Lugares ativos: {emExperiencias("consumer")} do consumidor e, à parte, {emExperiencias("simulation")} simulados.
        </p>
        {experiencias.length === 0 ? (
          <p className={`${cartao} text-sm`}>Nenhuma reserva de experiência nesta sessão.</p>
        ) : (
          <Tabela
            colunas={["Experiência", "Restaurante", "Data", "Reserva", "Pessoas", "Situação"]}
            linhas={experiencias.map((r) => [
              r.id,
              [
                <Link key="t" href={`/parceiro/experiencias/${r.experienciaId}?casa=${r.casa}`} className="underline">
                  {r.titulo}
                </Link>,
                r.restaurante,
                diaCurto(r.inicio),
                r.origem === "consumer" ? r.rotulo : `${r.rotulo} (simulação)`,
                r.pessoas,
                <Situacao key="s" estado={r.status === "cancelled" || r.situacao === "cancelled" ? "cancelled" : r.situacao} />,
              ],
            ])}
          />
        )}
      </section>
    </>
  );
}
