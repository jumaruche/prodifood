import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, campo, rotulo } from "@/components/estilos";
import { BuscaInteligente } from "@/components/BuscaInteligente";
import { AbasDeExplorar } from "@/components/Experiencia";
import { Foto } from "@/components/Foto";
import { catalogoDoDia } from "@/domain/catalogo";
import { aplicarFiltros, BAIRROS, lerFiltros, OCASIOES, opcoesDeOrcamento, type Parametros } from "@/domain/filtros";
import { diaDaData, hora, pessoas, reais } from "@/domain/formatos";
import { janelaDeDatas, MAX_PESSOAS } from "@/domain/horarios";
import { doAcervo, fotoDoRestaurante } from "@/domain/imagens";
import { comSessao } from "@/server/sessao";

export default async function Explorar({ searchParams }: { searchParams: Promise<Parametros> }) {
  const agora = new Date();
  const parametros = await searchParams;
  const filtros = lerFiltros(parametros, agora);
  // Só o que veio da URL foi escolhido pelo consumidor; o padrão da tela não conta como filtro explícito.
  const explicitos = {
    ...(filtros.bairro ? { bairro: filtros.bairro } : {}),
    ...(filtros.orcamento ? { orcamento: filtros.orcamento } : {}),
    ...(typeof parametros.pessoas === "string" ? { pessoas: filtros.pessoas } : {}),
    ...(typeof parametros.data === "string" && parametros.data === filtros.data ? { data: filtros.data } : {}),
  };
  const catalogo = await comSessao((banco, sessao) => catalogoDoDia(banco, sessao, filtros.data, agora));
  const resultado = aplicarFiltros(catalogo, filtros, agora);

  return (
    <>
      <Cabecalho titulo="Explorar" voltar="/comer-fora" />
      <main className="flex flex-col gap-5 px-5 py-5">
        <AbasDeExplorar atual="restaurantes" />
        <BuscaInteligente
          explicitos={explicitos}
          restaurantes={catalogo.map((i) => ({ slug: i.restaurante.slug, name: i.restaurante.name, neighborhood: i.restaurante.neighborhood }))}
        />
        {filtros.ocasiao === "de-viagem" && (
          <div className="relative mx-auto aspect-[8/3] w-full max-w-[25rem] overflow-hidden rounded-2xl bg-[#3b2214]">
            <Foto src={doAcervo("sao-paulo").src} sizes="(min-width: 440px) 400px, 90vw" prioridade />
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <p className="absolute inset-x-4 bottom-3 text-sm font-bold text-white">Sugestões para quem está de viagem</p>
          </div>
        )}
        {/* A chave recria o formulário quando a URL muda, para refletir os filtros atuais. */}
        <form key={JSON.stringify(filtros)} className="grid grid-cols-2 gap-3">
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
              {opcoesDeOrcamento(filtros.orcamento).map((v) => (
                <option key={v} value={v}>
                  Até R$ {v}
                </option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Data
            <select name="data" defaultValue={filtros.data} className={campo}>
              {janelaDeDatas(agora).map((d) => (
                <option key={d} value={d}>
                  {diaDaData(d)}
                </option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Período
            <select name="periodo" defaultValue={filtros.periodo ?? ""} className={campo}>
              <option value="">Qualquer</option>
              <option value="almoco">Almoço</option>
              <option value="jantar">Jantar</option>
            </select>
          </label>
          <label className={rotulo}>
            Pessoas
            <select name="pessoas" defaultValue={filtros.pessoas} className={campo}>
              {Array.from({ length: MAX_PESSOAS }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {pessoas(i + 1)}
                </option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Ocasião
            <select name="ocasiao" defaultValue={filtros.ocasiao ?? ""} className={campo}>
              <option value="">Qualquer</option>
              {Object.entries(OCASIOES).map(([chave, nome]) => (
                <option key={chave} value={chave}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${botaoPrincipal} col-span-2 cursor-pointer`}>
            Aplicar filtros
          </button>
        </form>

        <p role="status" className="text-sm text-secundario">
          {resultado.length === 1 ? "1 restaurante" : `${resultado.length} restaurantes`} para{" "}
          {diaDaData(filtros.data)}, {pessoas(filtros.pessoas)}.
        </p>

        {resultado.length === 0 && (
          <div className="rounded-2xl bg-rosa p-5">
            <h2 className="text-lg font-bold text-destaque-escuro">Ainda não encontramos seu rolê ideal.</h2>
            <p className="mt-1 text-sm">Experimente outra data, região ou orçamento.</p>
            <Link href="/comer-fora/explorar" className="mt-3 inline-block py-2 font-bold text-destaque-escuro underline">
              Limpar filtros
            </Link>
          </div>
        )}

        <ul className="flex flex-col gap-5">
          {resultado.map(({ restaurante: r, horarios }) => {
            const destino = `/comer-fora/restaurantes/${r.slug}?data=${filtros.data}&pessoas=${filtros.pessoas}`;
            return (
              <li key={r.id} className="flex gap-3">
                <Link href={destino} tabIndex={-1} aria-hidden="true" className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-linha">
                  <Foto src={fotoDoRestaurante(r)} sizes="112px" />
                </Link>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold leading-tight">
                    <Link href={destino}>{r.name}</Link>
                  </h2>
                  <p className="text-xs text-secundario">
                    {r.neighborhood} • {r.cuisine} • cerca de {reais(r.pricePerPersonCents)}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {horarios.slice(0, 4).map((h) => (
                      <li key={h.hora}>
                        <Link href={`${destino}&hora=${h.hora}`} className="flex min-h-9 items-center rounded-full border border-linha px-3 text-xs font-bold">
                          {hora(h.hora)}
                        </Link>
                      </li>
                    ))}
                    {horarios.length > 4 && (
                      <li>
                        <Link href={destino} className="flex min-h-9 items-center px-1 text-xs font-bold text-destaque">
                          +{horarios.length - 4}
                        </Link>
                      </li>
                    )}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
