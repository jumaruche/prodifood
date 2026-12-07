import { cartao, CartaoDeOportunidade, oportunidadesViaveis, Titulo } from "@/components/parceiro/Blocos";
import { SeletorDeCasa } from "@/components/parceiro/Navegacao";
import type { Parametros } from "@/domain/filtros";
import { carregarPainel } from "@/domain/painel";
import { comSessao } from "@/server/sessao";

export default async function Oportunidades({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { casa } = await searchParams;
  const p = await comSessao((banco, sessao) =>
    carregarPainel(banco, sessao, typeof casa === "string" ? casa : undefined, new Date()),
  );

  const viaveis = oportunidadesViaveis(p.oportunidades);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo texto="Oportunidades" apoio="Experiências que podem ser publicadas na sua casa, com produtor e horário já escolhidos." />
        <SeletorDeCasa casas={p.restaurantes} atual={p.restaurante.slug} />
      </div>
      {viaveis.length === 0 ? (
        <p className={`${cartao} text-sm`}>
          Nenhuma oportunidade viável para {p.restaurante.name} agora. Quando houver interessados no seu bairro e um
          horário livre, ela aparece aqui.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {viaveis.map((o) => (
            <CartaoDeOportunidade key={o.demanda.atividade} casa={p.restaurante} o={o} />
          ))}
        </div>
      )}
    </>
  );
}
