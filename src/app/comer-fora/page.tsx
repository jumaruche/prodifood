import Image from "next/image";
import Link from "next/link";
import { Icone, type NomeIcone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { catalogoDoDia } from "@/domain/catalogo";
import { OCASIOES } from "@/domain/filtros";
import { reais } from "@/domain/formatos";
import { janelaDeDatas } from "@/domain/horarios";
import { comSessao } from "@/server/sessao";

const icones: Record<string, NomeIcone> = {
  "almoco-rapido": "talheres",
  comemorar: "balao",
  "de-viagem": "mala",
  "em-grupo": "grupo",
};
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

      <div className="relative h-44 bg-[#3b2214]">
        <Image src="/fotos/salmao.webp" alt="" fill priority sizes="(min-width: 1024px) 672px, 100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />
        <h1 className="absolute bottom-10 left-5 max-w-56 text-3xl font-extrabold leading-tight text-white">
          Hoje merece algo diferente.
        </h1>
      </div>

      <ul className="relative -mt-8 flex justify-between gap-2 px-4">
        {Object.entries(OCASIOES).map(([chave, nome]) => (
          <li key={chave} className="flex-1">
            <Link href={`/comer-fora/explorar?ocasiao=${chave}`} className="flex flex-col items-center gap-2 text-center text-xs font-semibold">
              <span className="flex size-16 items-center justify-center rounded-full bg-white text-destaque shadow-[0_5px_16px_rgba(80,0,15,0.14)]">
                <Icone nome={icones[chave]!} tamanho={30} />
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
        <ul className="mt-2 grid gap-3 lg:grid-cols-2">
          {lista.map(({ restaurante: r }) => (
            <li key={r.id}>
              <Link href={`/comer-fora/restaurantes/${r.slug}`} className="relative block h-36 overflow-hidden rounded-2xl bg-[#3b2214] text-white">
                <Image src={`/fotos/${r.photo}.webp`} alt="" fill sizes="(min-width: 1024px) 320px, 100vw" className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <span className="absolute inset-x-4 bottom-3">
                  <span className="block text-lg font-bold leading-tight">{r.name}</span>
                  <span className="block text-xs">
                    {r.neighborhood} • {r.cuisine} • cerca de {reais(r.pricePerPersonCents)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
