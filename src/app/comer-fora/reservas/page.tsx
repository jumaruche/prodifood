import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal } from "@/components/estilos";
import { Foto } from "@/components/Foto";
import { SeloDaMinhaReserva, situacaoDaMinhaReserva } from "@/components/Experiencia";
import { Situacao } from "@/components/Situacao";
import { listarReservasDeExperiencia, processarPrazos } from "@/domain/experiencias";
import { imagemDaExperiencia } from "@/domain/catalogoExperiencias";
import { diaCurto, horaCurta, pessoas } from "@/domain/formatos";
import { fotoDoRestaurante, imagemDoAcervo } from "@/domain/imagens";
import { listarReservas } from "@/domain/reservas";
import { comSessao } from "@/server/sessao";

export default async function Reservas() {
  const { lista, experiencias } = await comSessao(async (banco, sessao) => {
    await processarPrazos(banco, sessao, new Date());
    return {
      lista: await listarReservas(banco, sessao),
      experiencias: await listarReservasDeExperiencia(banco, sessao),
    };
  });

  return (
    <>
      <Cabecalho titulo="Minhas reservas" voltar="/comer-fora" />
      <main className="px-5 py-5">
        {experiencias.length > 0 && (
          <section className="mb-6">
            <h2 className="mb-3 text-lg font-bold">Experiências</h2>
            <ul className="flex flex-col gap-3">
              {experiencias.map((r) => (
                <li key={r.id}>
                  <Link href={`/comer-fora/reservas/experiencia/${r.id}`} className="flex gap-3 rounded-2xl border border-linha p-3">
                    <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                      <Foto src={imagemDoAcervo(imagemDaExperiencia(r.catalogo, r.imagem))} sizes="80px" />
                    </span>
                    <span className="flex flex-col items-start gap-1">
                      <span className="font-bold leading-tight">{r.titulo}</span>
                      <span className="text-xs text-secundario">
                        {diaCurto(r.inicio)} • {horaCurta(r.inicio)} • {pessoas(r.pessoas)}
                      </span>
                      <SeloDaMinhaReserva estado={situacaoDaMinhaReserva(r)} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {lista.length > 0 && experiencias.length > 0 && <h2 className="mb-3 text-lg font-bold">Mesas</h2>}
        {lista.length === 0 && experiencias.length === 0 ? (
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
