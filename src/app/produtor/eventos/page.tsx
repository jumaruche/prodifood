import Link from "next/link";
import { cartao, Titulo } from "@/components/parceiro/Blocos";
import { Situacao } from "@/components/Situacao";
import { carregarAreaDoProdutor, faixaDeRemuneracao } from "@/domain/areaDoProdutor";
import { diaCurto, horaCurta, reais } from "@/domain/formatos";
import { comSessao } from "@/server/sessao";

export default async function Eventos() {
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  const termosDe = (id: string) => area.propostas.find((p) => p.experienceId === id)?.terms;
  return (
    <>
      <Titulo texto="Eventos confirmados" apoio="Experiências publicadas depois da sua confirmação e da aprovação do restaurante. Cada uma só acontece se atingir o mínimo de participantes." />
      {area.eventos.length === 0 ? (
        <p className={`${cartao} text-sm`}>Nenhum evento publicado ainda.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {area.eventos.map((e) => {
            const t = termosDe(e.id);
            return (
              <article key={e.id} className={`${cartao} flex flex-col gap-2`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold">{e.titulo}</h2>
                  <Situacao estado={e.situacao} />
                </div>
                <p className="text-sm text-secundario">
                  {e.restaurante} · {diaCurto(e.inicio)}, {horaCurta(e.inicio)}
                </p>
                <p className="text-sm">
                  {e.participantes} de {e.capacidade} lugares ocupados · mínimo {e.minimo}
                  {t && ` · remuneração a partir de ${reais(faixaDeRemuneracao(t).minima)}`}
                </p>
                <Link href={`/comer-fora/experiencias/${e.ref}`} className="w-fit py-2 text-sm font-bold text-destaque">
                  Ver como o consumidor vê
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
