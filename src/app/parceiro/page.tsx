import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal } from "@/components/estilos";
import { Situacao } from "@/components/Situacao";
import { diaCurto, horaCurta } from "@/domain/formatos";
import { listarReservas } from "@/domain/reservas";
import { comSessao } from "@/server/sessao";

export default async function Parceiro() {
  const lista = await comSessao((banco, sessao) => listarReservas(banco, sessao));
  const ativas = lista.filter((r) => r.status === "confirmed");

  return (
    <>
      <Cabecalho titulo="Restaurante" voltar="/" />
      <main className="mx-auto w-full max-w-5xl px-5 py-8">
        <h2 className="text-2xl font-extrabold">Reservas recebidas nesta sessão</h2>
        <p className="mt-1 text-sm text-secundario">
          {ativas.length === 1 ? "1 reserva confirmada" : `${ativas.length} reservas confirmadas`},{" "}
          {ativas.reduce((soma, r) => soma + r.pessoas, 0)} lugares. Ocupação, demanda, experiências e
          cozinha ainda estão em construção.
        </p>
        {lista.length === 0 ? (
          <div className="mt-6 max-w-sm">
            <p className="mb-4">Nenhuma reserva ainda. Faça uma no perfil de consumidor.</p>
            <Link href="/comer-fora" className={botaoPrincipal}>
              Ir para o consumidor
            </Link>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-linha bg-white">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="text-xs text-secundario">
                <tr>
                  {["Restaurante", "Data", "Horário", "Pessoas", "Situação"].map((c) => (
                    <th key={c} scope="col" className="border-b border-linha px-4 py-3 font-bold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lista.map((r) => (
                  <tr key={r.id} className="border-b border-linha last:border-0">
                    <td className="px-4 py-3 font-bold">{r.restaurante}</td>
                    <td className="px-4 py-3">{diaCurto(r.inicio)}</td>
                    <td className="px-4 py-3">{horaCurta(r.inicio)}</td>
                    <td className="px-4 py-3">{r.pessoas}</td>
                    <td className="px-4 py-3">
                      <Situacao estado={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
