import Link from "next/link";
import { Foto } from "@/components/Foto";
import { Icone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { catalogoDoDia } from "@/domain/catalogo";
import { OCASIOES } from "@/domain/filtros";
import { reais } from "@/domain/formatos";
import { janelaDeDatas } from "@/domain/horarios";
import { banners, fotoDoRestaurante, imagemDaOcasiao } from "@/domain/imagens";
import { comSessao } from "@/server/sessao";

const destaques = ["aroeira", "jatoba", "pitanga", "ipe", "cambuci", "buriti"];

export default async function InicioDoConsumidor() {
  const data = janelaDeDatas(new Date())[0]!;
  const catalogo = await comSessao((banco, sessao) => catalogoDoDia(banco, sessao, data));
  const lista = destaques.flatMap((slug) => catalogo.find((i) => i.restaurante.slug === slug) ?? []);

  return (
    <main>
      <header className="fundo-marca px-5 pb-4 pt-4 text-white">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Trocar de perfil">
            <Marca className="text-xl" />
          </Link>
          <span className="flex items-center gap-1 text-sm font-bold">
            <Icone nome="pino" tamanho={18} />
            São Paulo
          </span>
        </div>
        <Link
          href="/comer-fora/explorar"
          className="mt-4 flex min-h-12 items-center gap-3 rounded-full bg-white px-4 text-sm text-secundario"
        >
          <Icone nome="busca" tamanho={20} />
          Buscar por bairro, data e orçamento
        </Link>
      </header>

      <ul aria-label="Destaques" className="flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pt-4">
        {banners.map((b, i) => {
          const Titulo = i === 0 ? "h1" : "h2";
          return (
            <li key={b.destino} className="w-[88%] max-w-[25rem] shrink-0 snap-start">
              <Link href={b.destino} className="relative block aspect-[8/3] overflow-hidden rounded-2xl bg-[#3b2214] text-white">
                <Foto src={b.imagem.src} sizes="(min-width: 480px) 400px, 88vw" prioridade={i === 0} />
                <span className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" />
                <span className="absolute inset-y-0 left-4 flex max-w-[65%] flex-col justify-center gap-1">
                  <Titulo className="text-lg font-extrabold leading-tight">{b.titulo}</Titulo>
                  <span className="text-xs font-semibold underline">{b.chamada}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <ul aria-label="Ocasiões" className="flex justify-between gap-2 px-4 pt-5">
        {Object.entries(OCASIOES).map(([chave, nome]) => (
          <li key={chave} className="flex-1">
            <Link href={`/comer-fora/explorar?ocasiao=${chave}`} className="flex flex-col items-center gap-2 text-center text-xs font-semibold">
              <span className="relative block size-16 overflow-hidden rounded-full shadow-[0_5px_16px_rgba(80,0,15,0.14)]">
                <Foto src={imagemDaOcasiao[chave] ?? null} sizes="64px" />
              </span>
              {nome}
            </Link>
          </li>
        ))}
      </ul>

      <section className="px-5 py-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Restaurantes em destaque</h2>
          <Link href="/comer-fora/explorar" className="py-2 text-sm font-bold text-destaque">
            Ver todos
          </Link>
        </div>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-3">
          {lista.map(({ restaurante: r }) => (
            <li key={r.id}>
              <Link href={`/comer-fora/restaurantes/${r.slug}`} className="block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-linha">
                  <Foto src={fotoDoRestaurante(r)} sizes="(min-width: 1024px) 205px, 50vw" />
                </span>
                <span className="mt-2 block text-sm font-bold leading-tight">{r.name}</span>
                <span className="mt-0.5 block text-xs text-secundario">
                  {r.neighborhood} • {r.cuisine}
                </span>
                <span className="block text-xs text-secundario">cerca de {reais(r.pricePerPersonCents)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
