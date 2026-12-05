import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal } from "@/components/estilos";
import { Foto } from "@/components/Foto";
import { Situacao } from "@/components/Situacao";
import { diaCurto, horaCurta, pessoas } from "@/domain/formatos";
import { fotoDoRestaurante } from "@/domain/imagens";
import { listarReservas } from "@/domain/reservas";
import { comSessao } from "@/server/sessao";

export default async function Reservas() {
  const lista = await comSessao((banco, sessao) => listarReservas(banco, sessao));

  return (
    <>
      <Cabecalho titulo="Minhas reservas" voltar="/comer-fora" />
      <main className="px-5 py-5">
        {lista.length === 0 ? (
          <div className="flex flex-col gap-4">
            <p className="text-secundario">Você ainda não tem reservas nesta sessão.</p>
            <Link href="/comer-fora/explorar" className={botaoPrincipal}>
              Explorar restaurantes
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {lista.map((r) => (
              <li key={r.id}>
                <Link href={`/comer-fora/reservas/${r.id}`} className="flex gap-3 rounded-2xl border border-linha p-3">
                  <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                    <Foto src={fotoDoRestaurante({ slug: r.slug, photo: r.foto })} sizes="80px" />
                  </span>
                  <span className="flex flex-col items-start gap-1">
                    <span className="font-bold leading-tight">{r.restaurante}</span>
                    <span className="text-xs text-secundario">
                      {diaCurto(r.inicio)} • {horaCurta(r.inicio)} • {pessoas(r.pessoas)}
                    </span>
                    <Situacao estado={r.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
