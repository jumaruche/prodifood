import Link from "next/link";
import { botaoCompacto, cartao, CartaoDeOportunidade, Indicador, MapaDeOcupacao, Titulo } from "@/components/parceiro/Blocos";
import { SeletorDeCasa } from "@/components/parceiro/Navegacao";
import type { Parametros } from "@/domain/filtros";
import { reais } from "@/domain/formatos";
import { carregarPainel } from "@/domain/painel";
import { DIAS_DA_SEMANA, PERIODOS } from "@/domain/vocabulario";
import { comSessao } from "@/server/sessao";

export default async function Painel({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { casa } = await searchParams;
  const agora = new Date();
  const p = await comSessao((banco, sessao) =>
    carregarPainel(banco, sessao, typeof casa === "string" ? casa : undefined, agora),
  );
  const { restaurante: r, demanda } = p;
  const publicadas = p.experiencias.filter((e) => e.origem === "partner" && e.situacao !== "cancelled" && e.inicio > agora);
  const ativas = p.reservas.filter((x) => x.status === "active");
  const lugares = (origem: "consumer" | "simulation") =>
    ativas.filter((x) => x.origem === origem).reduce((t, x) => t + x.pessoas, 0);
  const confirmadas = publicadas.filter((e) => e.situacao === "confirmed");
  const soComSimulacao = confirmadas.filter((e) => e.participantes - e.simulados < e.minimo).length;
  const iniciais = p.experiencias.filter((e) => e.origem === "catalog" && e.situacao !== "cancelled" && e.inicio > agora);
  const emCartaz = p.oportunidades.filter((o) => o.emCartaz.length > 0).length;
  const viaveis = p.oportunidades.filter((o) => o.viabilidade === "viavel" || o.viabilidade === "apertada").length;
  const alertas = p.experiencias.filter((e) => e.alerta || (e.origem === "partner" && e.motivoDoCancelamento === "prazo"));
  const maior = demanda.atividades[0]?.interesses ?? 1;

  const origemDosInteresses = `${demanda.totais.base} sintéticos iniciais · ${demanda.totais.novos} ${demanda.totais.novos === 1 ? "registrado" : "registrados"} nesta sessão`;
  const funil = [
    ["Interesses na região", demanda.totais.interesses, origemDosInteresses],
    ["Novas oportunidades viáveis", viaveis, `${emCartaz} ${emCartaz === 1 ? "atividade já está" : "atividades já estão"} em cartaz`],
    [
      "Experiências publicadas a partir da demanda",
      publicadas.length,
      iniciais.length > 0 ? `À parte: ${iniciais.length} do catálogo inicial` : "Sem experiências iniciais nesta casa",
    ],
    ["Lugares reservados pelo consumidor", lugares("consumer"), `À parte: ${lugares("simulation")} simulados, que não são adesão`],
    [
      "Grupos confirmados nas publicações",
      confirmadas.length,
      soComSimulacao > 0 ? `${soComSimulacao} só ${soComSimulacao === 1 ? "fechou" : "fecharam"} com reservas simuladas` : "Sem depender de simulação",
    ],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo texto="Painel" apoio={`${r.name} · dados sintéticos somados ao que acontece nesta sessão`} />
        <SeletorDeCasa casas={p.restaurantes} atual={r.slug} />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-rosa p-5">
          <p className="font-extrabold text-destaque-escuro">Novas oportunidades</p>
          <p className="mt-1 text-sm">Interesses não atendidos cruzados com os horários em que a casa costuma ficar vazia.</p>
        </div>
        <div className="rounded-2xl bg-rosa p-5">
          <p className="font-extrabold text-destaque-escuro">Decisão com números</p>
          <p className="mt-1 text-sm">Produtor, custos, mínimo de participantes e prazo conferidos antes de publicar.</p>
        </div>
      </div>

      {alertas.length > 0 && (
        <ul className="flex flex-col gap-2">
          {alertas.map((e) => (
            <li key={e.ref} role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
              {e.alerta
                ? `${e.titulo}: confirmada, mas abaixo do mínimo depois do prazo.`
                : `${e.titulo}: cancelada porque não atingiu o mínimo no prazo. As vagas foram liberadas.`}{" "}
              <Link href={`/parceiro/experiencias/${e.ref}?casa=${r.slug}`} className="underline">
                Abrir
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador
          nome="Interesses na região"
          valor={demanda.totais.interesses}
          nota={origemDosInteresses}
        />
        <Indicador nome="Consumidores únicos" valor={demanda.totais.consumidores} nota="Quem registrou interesse na região" />
        <Indicador nome="Participantes potenciais" valor={demanda.totais.potencial} nota="Soma dos grupos; interesse não é venda" />
        <Indicador
          nome="Lugares reservados pelo consumidor"
          valor={lugares("consumer")}
          nota={`À parte: ${lugares("simulation")} simulados para demonstração, que não são adesão`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <section className={`${cartao} lg:col-span-3`}>
          <h2 className="mb-3 text-lg font-extrabold">Mapa de ocupação</h2>
          <MapaDeOcupacao slug={r.slug} />
        </section>
        <section className={`${cartao} lg:col-span-2`}>
          <h2 className="mb-3 text-lg font-extrabold">Do interesse à reserva</h2>
          <ol className="flex flex-col gap-2">
            {funil.map(([nome, n, detalhe], i) => (
              <li key={nome} className="flex items-center justify-between gap-3 rounded-xl bg-fundo px-4 py-3" style={{ marginInline: `${i * 0.5}rem` }}>
                <span className="text-sm">
                  {nome}
                  <span className="block text-xs text-secundario">{detalhe}</span>
                </span>
                <strong className="text-xl">{n}</strong>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-secundario">Contagens de naturezas diferentes: não são uma taxa de conversão.</p>
        </section>
      </div>

      <section className={cartao}>
        <h2 className="mb-3 text-lg font-extrabold">Radar de demanda · {r.neighborhood}</h2>
        {demanda.atividades.length === 0 ? (
          <p className="text-sm text-secundario">
            Ainda não há interesses nesta região. Registre um no perfil de consumidor para vê-lo aqui.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="text-xs text-secundario">
                <tr>
                  {["Atividade", "Interesses", "Consumidores", "Potencial", "Mediana", "Preferência"].map((c) => (
                    <th key={c} scope="col" className="border-b border-linha px-2 py-2 font-bold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {demanda.atividades.map((d) => (
                  <tr key={d.atividade} className="border-b border-linha last:border-0">
                    <th scope="row" className="px-2 py-2.5">
                      {d.atividade}
                      <span className="block text-xs font-normal text-secundario">{d.categoria}</span>
                    </th>
                    <td className="w-56 px-2">
                      <span className="flex items-center gap-2">
                        <span aria-hidden="true" className="h-2.5 rounded-r bg-destaque" style={{ width: `${(d.interesses / maior) * 8}rem` }} />
                        <strong>{d.interesses}</strong>
                        {d.novos > 0 && <span className="whitespace-nowrap rounded-full bg-sucesso-fundo px-2 text-xs font-bold text-sucesso">
                            +{d.novos} {d.novos === 1 ? "novo" : "novos"}
                          </span>}
                      </span>
                    </td>
                    <td className="px-2">{d.consumidores}</td>
                    <td className="px-2">{d.potencial}</td>
                    <td className="px-2">{reais(d.medianaCents)}</td>
                    <td className="px-2">
                      {DIAS_DA_SEMANA[d.preferencia.diaSemana]}, {PERIODOS[d.preferencia.periodo].toLowerCase()} ({d.preferencia.quantidade})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {p.oportunidades.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Oportunidades em destaque</h2>
            <Link href={`/parceiro/oportunidades?casa=${r.slug}`} className={botaoCompacto}>
              Ver todas ({p.oportunidades.length})
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {p.oportunidades.slice(0, 3).map((o) => (
              <CartaoDeOportunidade key={o.demanda.atividade} casa={r} o={o} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
