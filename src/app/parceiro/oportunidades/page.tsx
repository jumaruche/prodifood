import { cartao, CartaoDeOportunidade, Titulo } from "@/components/parceiro/Blocos";
import { SeletorDeCasa } from "@/components/parceiro/Navegacao";
import type { Parametros } from "@/domain/filtros";
import { carregarPainel } from "@/domain/painel";
import { comSessao } from "@/server/sessao";

export default async function Oportunidades({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { casa } = await searchParams;
  const p = await comSessao((banco, sessao) =>
    carregarPainel(banco, sessao, typeof casa === "string" ? casa : undefined, new Date()),
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo texto="Oportunidades" apoio="Calculadas por regras: demanda da região, janelas ociosas, vagas na data e produtores cadastrados." />
        <SeletorDeCasa casas={p.restaurantes} atual={p.restaurante.slug} />
      </div>
      {p.oportunidades.length === 0 ? (
        <p className={`${cartao} text-sm`}>
          Sem demanda registrada em {p.restaurante.neighborhood}. Um interesse registrado nesta região, no perfil de
          consumidor, passa a aparecer aqui.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {p.oportunidades.map((o) => (
            <CartaoDeOportunidade key={o.demanda.atividade} casa={p.restaurante} o={o} />
          ))}
        </div>
      )}
    </>
  );
}
