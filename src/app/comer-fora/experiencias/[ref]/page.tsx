import Link from "next/link";
import { notFound } from "next/navigation";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "@/components/estilos";
import { BarraDeParticipantes, mensagensDeExperiencia, quando, SituacaoDaExperiencia } from "@/components/Experiencia";
import { Foto } from "@/components/Foto";
import { impedimentoDeReserva } from "@/domain/eventos";
import { buscarExperiencia } from "@/domain/experiencias";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, pessoas, reais } from "@/domain/formatos";
import { dataLocal, MAX_PESSOAS } from "@/domain/horarios";
import { imagemDoAcervo } from "@/domain/imagens";
import { comSessao } from "@/server/sessao";

export default async function DetalheDaExperiencia({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { ref } = await params;
  const { erro } = await searchParams;
  const agora = new Date();
  const e = await comSessao((banco, sessao) => buscarExperiencia(banco, sessao, ref, agora));
  if (!e) notFound();
  const impedimento = impedimentoDeReserva(e, 1, agora);
  const maximo = Math.min(MAX_PESSOAS, e.livres);
  const imagem = imagemDoAcervo(e.imagem);
  const doProdutor = imagemDoAcervo(e.fotoDoProdutor);

  return (
    <>
      <Cabecalho titulo="Experiência" voltar="/comer-fora/experiencias" />
      <div className="relative aspect-[2/1] bg-linha">
        <Foto src={imagem} sizes="(min-width: 1024px) 672px, 100vw" prioridade />
      </div>
      <main className="flex flex-1 flex-col gap-4 px-5 py-5">
        {typeof erro === "string" && mensagensDeExperiencia[erro] && (
          <p role="alert" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
            {mensagensDeExperiencia[erro]}
          </p>
        )}
        <div className="flex flex-col gap-1">
          <SituacaoDaExperiencia situacao={e.situacao} />
          <h2 className="text-2xl font-extrabold leading-tight">{e.titulo}</h2>
          <p className="text-sm text-secundario">
            <Link href={`/comer-fora/restaurantes/${e.restauranteSlug}`} className="font-bold underline">
              {e.restaurante}
            </Link>{" "}
            · {e.bairro}
          </p>
          <p className="text-sm font-semibold">{quando(e)}</p>
          <p className="text-lg font-extrabold">{reais(e.precoCents)} por pessoa</p>
          <p className="text-xs text-secundario">Pagamento no local. Nada é cobrado nesta demonstração.</p>
        </div>
        <p className="text-sm">{e.descricao}</p>
        <div className="rounded-2xl border border-linha p-4 text-sm">
          <h3 className="font-bold">O que está incluso</h3>
          <p className="mt-1">{e.incluso}</p>
        </div>
        {e.apoioIa && (
          <p className="rounded-xl bg-[#efe5fb] p-3 text-xs font-semibold text-[#5b2a91]">
            ✨ Texto elaborado com apoio de IA e aprovado pelo restaurante.
          </p>
        )}
        <div className="flex items-center gap-3">
          <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-linha">
            <Foto src={doProdutor} sizes="56px" />
          </span>
          <p className="text-sm">
            <span className="block text-xs text-secundario">Quem conduz (produtor fictício)</span>
            <span className="font-bold">{e.produtor}</span>
          </p>
        </div>
        <BarraDeParticipantes participantes={e.participantes} minimo={e.minimo} capacidade={e.capacidade} />
        <p className="text-xs text-secundario">
          {e.situacao === "confirmed"
            ? "Grupo confirmado: novas reservas seguem abertas até o início, enquanto houver vagas."
            : `O grupo precisa fechar até ${diaCurto(e.prazo)} às ${horaCurta(e.prazo)}. Sem o mínimo, a experiência é cancelada.`}
          {e.participantesBase + e.simulados > 0 &&
            ` Inclui ${e.participantesBase + e.simulados} participantes demonstrativos (grupo inicial fictício ou reservas simuladas).`}
        </p>

        {impedimento ? (
          <div className="flex flex-col gap-3">
            <p role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
              {mensagensDeExperiencia[impedimento]}
            </p>
            <Link href="/comer-fora/experiencias" className={botaoSecundario}>
              Ver outras experiências
            </Link>
          </div>
        ) : (
          <form action={`/comer-fora/experiencias/${e.ref}/reservar`} className="flex flex-col gap-3">
            <input type="hidden" name="data" value={dataLocal(e.inicio)} />
            <label className={rotulo}>
              Pessoas
              <select name="pessoas" defaultValue={Math.min(2, maximo)} className={campo}>
                {Array.from({ length: maximo }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {pessoas(i + 1)}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={`${botaoPrincipal} cursor-pointer`}>
              Reservar vagas
            </button>
          </form>
        )}
      </main>
    </>
  );
}
