import { asc } from "drizzle-orm";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "@/components/estilos";
import { CartaoDeExperiencia } from "@/components/Experiencia";
import { Foto } from "@/components/Foto";
import { restaurants } from "@/db/schema";
import { listarExperiencias, noCatalogo } from "@/domain/experiencias";
import { BAIRROS, ORCAMENTOS, type Parametros } from "@/domain/filtros";
import { reais } from "@/domain/formatos";
import { doAcervo, fotoDoRestaurante } from "@/domain/imagens";
import {
  experienciasDaViagem,
  INTERESSES_CULTURAIS,
  lerFiltrosDeViagem,
  restaurantesDaViagem,
  TEMAS_DE_VIAGEM,
  type TemaDeViagem,
} from "@/domain/viagem";
import { comSessao } from "@/server/sessao";

export default async function Viagem({ searchParams }: { searchParams: Promise<Parametros> }) {
  const agora = new Date();
  const filtros = lerFiltrosDeViagem(await searchParams);
  const { casas, experiencias } = await comSessao(async (banco, sessao) => ({
    casas: await banco.select().from(restaurants).orderBy(asc(restaurants.name)),
    experiencias: (await listarExperiencias(banco, sessao, agora)).filter((e) => noCatalogo(e, agora)),
  }));
  const cultural = filtros.tema === "cultura";
  const lugares = restaurantesDaViagem(casas, filtros);
  const programas = experienciasDaViagem(experiencias, filtros);
  const total = cultural ? programas.length : lugares.length;

  const linkDoTema = (tema: TemaDeViagem) => {
    const p = new URLSearchParams({ tema });
    if (filtros.bairro) p.set("bairro", filtros.bairro);
    if (filtros.orcamento) p.set("orcamento", String(filtros.orcamento));
    return `/comer-fora/viagem?${p}`;
  };

  return (
    <>
      <Cabecalho titulo="Explore São Paulo" voltar="/comer-fora" />
      <main className="flex flex-col gap-5 px-5 py-5">
        <div className="mx-auto w-full max-w-[25rem] overflow-hidden rounded-2xl">
          <div className="relative aspect-[12/5] bg-[#3b2214]">
            <Foto src={doAcervo("sao-paulo").src} sizes="(min-width: 440px) 400px, 90vw" prioridade />
          </div>
          <div className="fundo-marca px-5 py-4 text-white">
            <h2 className="text-2xl font-extrabold leading-tight">Conheça a cidade pelo sabor.</h2>
            <p className="mt-1 text-sm">Lugares e experiências que fazem parte da cultura local.</p>
          </div>
        </div>

        <h2 className="text-lg font-bold">O que você quer conhecer?</h2>
        <ul className="grid grid-cols-2 gap-3">
          {(Object.keys(TEMAS_DE_VIAGEM) as TemaDeViagem[]).map((tema) => (
            <li key={tema}>
              <Link
                href={linkDoTema(tema)}
                scroll={false}
                aria-current={filtros.tema === tema ? "true" : undefined}
                className={`flex h-full flex-col overflow-hidden rounded-2xl border-[3px] ${filtros.tema === tema ? "border-destaque" : "border-linha"}`}
              >
                <span className="relative block h-24 bg-linha">
                  <Foto src={doAcervo(TEMAS_DE_VIAGEM[tema].imagem).src} sizes="(min-width: 440px) 200px, 45vw" />
                </span>
                <span className="px-3 py-2.5 text-sm font-extrabold">{TEMAS_DE_VIAGEM[tema].nome}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* A chave recria o formulário quando a URL muda, para refletir os filtros atuais. */}
        <form key={JSON.stringify(filtros)} className="grid grid-cols-2 gap-3">
          <h2 className="col-span-2 text-lg font-bold">Descubra do seu jeito</h2>
          <input type="hidden" name="tema" value={filtros.tema} />
          <label className={rotulo}>
            Região
            <select name="bairro" defaultValue={filtros.bairro ?? ""} className={campo}>
              <option value="">Todas</option>
              {BAIRROS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Orçamento por pessoa
            <select name="orcamento" defaultValue={filtros.orcamento ?? ""} className={campo}>
              <option value="">Sem limite</option>
              {ORCAMENTOS.map((v) => (
                <option key={v} value={v}>
                  Até R$ {v}
                </option>
              ))}
            </select>
          </label>
          <label className={`${rotulo} col-span-2`}>
            Interesse (mostra experiências)
            <select name="interesse" defaultValue={filtros.interesse ?? ""} className={campo}>
              <option value="">Qualquer interesse</option>
              {INTERESSES_CULTURAIS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${botaoPrincipal} col-span-2 cursor-pointer`}>
            Aplicar
          </button>
        </form>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{TEMAS_DE_VIAGEM[filtros.tema].nome}</h2>
          {total === 0 && (
            <div className="flex flex-col gap-2 rounded-2xl bg-rosa p-4">
              <p className="text-sm">Nada com esses filtros. Experimente outra região ou orçamento.</p>
              <Link href={`/comer-fora/viagem?tema=${filtros.tema}`} className="w-fit py-2 text-sm font-bold text-destaque-escuro underline">
                Limpar filtros
              </Link>
            </div>
          )}
          <ul className="flex flex-col gap-3">
            {cultural
              ? programas.map((e) => (
                  <li key={e.ref}>
                    <CartaoDeExperiencia e={e} />
                  </li>
                ))
              : lugares.map((r) => (
                  <li key={r.id}>
                    <Link href={`/comer-fora/restaurantes/${r.slug}`} className="flex items-center gap-3">
                      <span className="relative h-18 w-24 shrink-0 overflow-hidden rounded-xl bg-linha">
                        <Foto src={fotoDoRestaurante(r)} sizes="96px" />
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-bold leading-tight">{r.name}</span>
                        <span className="text-xs text-secundario">
                          {r.neighborhood} · {r.cuisine}
                        </span>
                        <span className="text-xs text-secundario">cerca de {reais(r.pricePerPersonCents)} por pessoa</span>
                      </span>
                    </Link>
                  </li>
                ))}
          </ul>
        </section>

        <p className="text-xs text-secundario">
          Sem GPS e sem roteiro turístico: você escolhe a região. Estabelecimentos fictícios.
        </p>
        <Link href="/comer-fora/interesses/novo" className={botaoSecundario}>
          Registrar um interesse
        </Link>
      </main>
    </>
  );
}
