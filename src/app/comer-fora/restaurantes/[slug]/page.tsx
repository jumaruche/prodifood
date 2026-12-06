import Link from "next/link";
import { notFound } from "next/navigation";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "@/components/estilos";
import { Foto } from "@/components/Foto";
import { Icone } from "@/components/Icone";
import { detalheDoRestaurante } from "@/domain/catalogo";
import { lerFiltros, type Parametros } from "@/domain/filtros";
import { diaDaData, hora, pessoas, reais } from "@/domain/formatos";
import { aceitaReserva, janelaDeDatas, MAX_PESSOAS } from "@/domain/horarios";
import { fotoDoPrato, fotoDoRestaurante } from "@/domain/imagens";
import { comSessao } from "@/server/sessao";

export default async function Restaurante({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { slug } = await params;
  const parametros = await searchParams;
  const agora = new Date();
  const filtros = lerFiltros(parametros, agora);
  const detalhe = await comSessao((banco, sessao) => detalheDoRestaurante(banco, sessao, slug, filtros.data, agora));
  if (!detalhe) notFound();
  const { restaurante: r, horarios, cardapio } = detalhe;
  const disponiveis = horarios.filter((h) => aceitaReserva(h, filtros.pessoas, agora));
  const escolhido = disponiveis.find((h) => h.hora === parametros.hora) ?? disponiveis[0];

  return (
    <main>
      <div className="relative h-56 overflow-hidden bg-[#3b2214]">
        {/* As capas são pequenas: ao fundo vai desfocada; à frente, em tamanho moderado. */}
        <div aria-hidden="true" className="absolute inset-0 scale-110 opacity-60 blur-xl">
          <Foto src={fotoDoRestaurante(r)} sizes="100px" />
        </div>
        <div className="absolute left-1/2 top-3 h-[11.25rem] w-60 -translate-x-1/2 overflow-hidden rounded-2xl shadow-lg ring-1 ring-white/30">
          <Foto src={fotoDoRestaurante(r)} sizes="240px" prioridade />
        </div>
        <Link
          href={`/comer-fora/explorar?data=${filtros.data}&pessoas=${filtros.pessoas}`}
          aria-label="Voltar"
          className="absolute left-4 top-4 flex size-11 items-center justify-center rounded-full bg-white shadow-md"
        >
          <Icone nome="voltar" />
        </Link>
      </div>

      <div className="relative -mt-5 flex flex-col gap-5 rounded-t-3xl bg-white px-5 py-5">
        <div>
          <h1 className="text-2xl font-extrabold leading-tight">{r.name}</h1>
          <p className="text-sm text-secundario">
            {r.cuisine} • {r.neighborhood}, {r.city} • cerca de {reais(r.pricePerPersonCents)} por pessoa
          </p>
          <p className="mt-2 text-sm">{r.description}</p>
        </div>

        <form key={`${filtros.data}-${filtros.pessoas}`} className="grid grid-cols-2 gap-3">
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
            Pessoas
            <select name="pessoas" defaultValue={filtros.pessoas} className={campo}>
              {Array.from({ length: MAX_PESSOAS }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {pessoas(i + 1)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${botaoSecundario} col-span-2 cursor-pointer`}>
            Ver horários
          </button>
        </form>

        <form action="/comer-fora/reservar" key={`h-${filtros.data}-${filtros.pessoas}-${escolhido?.hora}`}>
          <input type="hidden" name="restaurante" value={r.slug} />
          <input type="hidden" name="data" value={filtros.data} />
          <input type="hidden" name="pessoas" value={filtros.pessoas} />
          <fieldset>
            <legend className="font-bold">
              Horários em {diaDaData(filtros.data)} para {pessoas(filtros.pessoas)}
            </legend>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {horarios.map((h) => {
                const livre = aceitaReserva(h, filtros.pessoas, agora);
                return (
                  <label key={h.hora} className={livre ? "cursor-pointer" : ""}>
                    <input type="radio" name="hora" value={h.hora} required disabled={!livre} defaultChecked={h.hora === escolhido?.hora} className="peer sr-only" />
                    <span className="flex min-h-14 flex-col items-center justify-center rounded-2xl border border-linha text-sm font-bold peer-checked:border-destaque peer-checked:bg-destaque peer-checked:text-white peer-focus-visible:outline-3 peer-disabled:bg-fundo peer-disabled:text-secundario">
                      {hora(h.hora)}
                      <span className="text-[11px] font-medium">
                        {h.inicio <= agora ? "encerrado" : livre ? `${h.livres} vagas` : "lotado"}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          {disponiveis.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              <button type="submit" name="modo" value="completo" className={`${botaoPrincipal} cursor-pointer`}>
                Continuar: pratos e transporte
              </button>
              <button type="submit" className={`${botaoSecundario} cursor-pointer`}>
                Reservar só a mesa
              </button>
            </div>
          ) : (
            <p role="status" className="mt-4 rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
              Sem horário para este grupo nesta data. Escolha outra data ou quantidade.
            </p>
          )}
        </form>

        <section>
          <h2 className="text-lg font-bold">Cardápio da casa</h2>
          <ul className="mt-2">
            {cardapio.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-b border-linha py-3">
                <span className="relative aspect-[3/2] w-28 shrink-0 overflow-hidden rounded-lg">
                  <Foto src={fotoDoPrato(p)} sizes="112px" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-bold">{p.name}</span>
                  <span className="block text-xs text-secundario">
                    {p.available ? `Preparo estimado: ${p.prepMinutes} min` : "Indisponível no momento"}
                  </span>
                </span>
                <span className={`text-sm font-bold ${p.available ? "" : "text-secundario line-through"}`}>{reais(p.priceCents)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
