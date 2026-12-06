import Link from "next/link";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { SeletorDeCasa } from "@/components/parceiro/Navegacao";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Situacao } from "@/components/Situacao";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, pessoas, reais } from "@/domain/formatos";
import { escolherCasa } from "@/domain/painel";
import { processarPrazos } from "@/domain/experiencias";
import { ETAPAS_DO_PREPARO, NOME_DO_PAGAMENTO, NOME_DO_TRANSPORTE, planejar, totalDosPratos } from "@/domain/visita";
import { listarVisitasDaCasa } from "@/domain/visitas";
import { chegada, concluir, decidirEstorno, passoDaCozinha } from "@/server/acoes-visita";
import { comSessao } from "@/server/sessao";

const avisos: Record<string, string> = {
  iniciar: "Início do preparo confirmado.",
  pronto: "Pedido marcado como pronto.",
  entregue: "Pedido marcado como entregue.",
  chegada: "Chegada registrada (simulada).",
  concluida: "Visita concluída (simulada). O consumidor já pode avaliar.",
  estorno_aprovado: "Estorno simulado aprovado.",
  estorno_recusado: "Estorno recusado; o pagamento simulado foi mantido.",
  recusado: "Essa ação não é possível no estado atual da reserva.",
};

const proximoPasso = {
  waiting: { passo: "iniciar", rotulo: "Confirmar início do preparo" },
  preparing: { passo: "pronto", rotulo: "Marcar pronto" },
  ready: { passo: "entregue", rotulo: "Marcar entregue" },
} as const;

function Acao({
  acao,
  id,
  casa,
  rotulo,
  campos,
  secundario,
}: {
  acao: (dados: FormData) => Promise<void>;
  id: string;
  casa: string;
  rotulo: string;
  campos?: Record<string, string>;
  secundario?: boolean;
}) {
  return (
    <form action={acao}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="casa" value={casa} />
      {Object.entries(campos ?? {}).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}
      <BotaoEnvio className={`${secundario ? botaoCompactoSecundario : botaoCompacto} cursor-pointer`} enviando="Aguarde…">
        {rotulo}
      </BotaoEnvio>
    </form>
  );
}

export default async function Cozinha({ searchParams }: { searchParams: Promise<Parametros> }) {
  const parametros = await searchParams;
  const casa = typeof parametros.casa === "string" ? parametros.casa : undefined;
  const aviso = typeof parametros.aviso === "string" ? avisos[parametros.aviso] : undefined;
  const { restaurantes, restaurante: r, visitas } = await comSessao(async (banco, sessao) => {
    await processarPrazos(banco, sessao, new Date());
    const escolhida = await escolherCasa(banco, casa);
    return { ...escolhida, visitas: await listarVisitasDaCasa(banco, sessao, escolhida.restaurante.slug) };
  });

  const comPedido = visitas.filter((v) => v.itens.length > 0 && v.status !== "cancelled");
  const contagem = (estado: string) => comPedido.filter((v) => v.plano.prepState === estado).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo
          texto="Cozinha e chegadas"
          apoio="Pedidos antecipados e visitas planejadas pelo consumidor. Pagamento, transporte e chegada são simulados."
        />
        <SeletorDeCasa casas={restaurantes} atual={r.slug} />
      </div>
      {aviso && (
        <p role="status" className="rounded-xl bg-rosa p-3 text-sm font-semibold">
          {aviso}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {ETAPAS_DO_PREPARO.map((e) => (
          <li key={e.estado} className={cartao}>
            <p className="text-xs font-bold text-secundario">{e.nome}</p>
            <p className="mt-1 text-3xl font-extrabold">{contagem(e.estado)}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-secundario">
        Capacidade da cozinha deste restaurante: {r.kitchenLimit} pratos por horário. O início sugerido assume pratos em
        paralelo e não considera quantidade nem fila; não garante comida pronta. O preparo só começa quando você confirma.
      </p>

      {visitas.length === 0 ? (
        <div className={`${cartao} flex flex-col items-start gap-3`}>
          <p className="text-sm">
            Nenhuma visita planejada em {r.name}. No perfil de consumidor, escolha o restaurante, inclua pratos e transporte e
            confirme a saída.
          </p>
          <Link href="/comer-fora" className={botaoCompacto}>
            Ir para o consumidor
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visitas.map((v) => {
            const p = v.plano;
            const itens = v.itens.map((i) => ({ quantidade: i.quantity, precoCents: i.priceCents, preparoMin: i.prepMinutes }));
            const calculo = planejar({
              horarioReservado: v.inicio,
              atrasoMin: p.delayMinutes,
              transporteMin: p.transportMode === "scheduled" ? p.transportMinutes : null,
              itens,
              inicioConfirmado: p.prepPlannedStartAt,
            });
            const mudou =
              !!calculo.inicioOriginal &&
              !!calculo.inicioAtualizado &&
              calculo.inicioOriginal.getTime() !== calculo.inicioAtualizado.getTime();
            const ativa = v.status === "confirmed";
            const proximo = ativa && v.itens.length > 0 && p.prepState in proximoPasso ? proximoPasso[p.prepState as keyof typeof proximoPasso] : null;
            const entregue = v.itens.length === 0 || p.prepState === "delivered";
            return (
              <li key={v.id} className={`${cartao} flex flex-col gap-3`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold">
                      {diaCurto(v.inicio)} · {horaCurta(v.inicio)} · {pessoas(v.pessoas)}
                    </h2>
                    <p className="text-sm text-secundario">
                      Chegada prevista {horaCurta(calculo.chegadaPrevista)}
                      {p.delayMinutes > 0 && ` (+${p.delayMinutes} min; horário reservado ${horaCurta(v.inicio)})`}
                      {" · "}
                      {p.transportMode === "scheduled"
                        ? `${NOME_DO_TRANSPORTE[p.transportCategory as "uberx" | "comfort"]} simulado, saída sugerida original ${horaCurta(calculo.saidaSugerida!)} (sem novo agendamento)`
                        : "vai por conta própria"}
                    </p>
                  </div>
                  <Situacao estado={v.status} />
                </div>

                {v.itens.length > 0 ? (
                  <div className="rounded-xl bg-fundo p-3 text-sm">
                    <ul>
                      {v.itens.map((i) => (
                        <li key={i.id} className="flex justify-between gap-3 py-0.5">
                          <span>
                            {i.quantity}× {i.name} <span className="text-xs text-secundario">({i.prepMinutes} min)</span>
                          </span>
                          <span className="font-bold">{reais(i.quantity * i.priceCents)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-secundario">
                      {totalDosPratos(itens) > 0 && `Total ${reais(totalDosPratos(itens))} · `}
                      Pagamento: {NOME_DO_PAGAMENTO[p.paymentState]} · pratos neste horário: {v.pratosNaFaixa} de {v.limite}
                    </p>
                    {calculo.inicioAtualizado && p.prepState === "waiting" && ativa && (
                      <p className="mt-1 text-sm font-bold">
                        Início sugerido do preparo: {horaCurta(calculo.inicioAtualizado)}
                        {mudou && (
                          <span className="font-normal text-secundario"> (planejamento original {horaCurta(calculo.inicioOriginal!)})</span>
                        )}
                      </p>
                    )}
                    <p className="mt-1 text-sm">
                      Situação do preparo:{" "}
                      <strong>
                        {p.prepState === "cancelled" ? "Cancelado" : ETAPAS_DO_PREPARO.find((e) => e.estado === p.prepState)?.nome}
                      </strong>
                    </p>
                    {p.prepStartedAt && (
                      <p className="mt-1 text-xs text-secundario">
                        Preparo confirmado conforme o planejamento vigente das{" "}
                        {calculo.inicioConfirmado ? horaCurta(calculo.inicioConfirmado) : "(horário não registrado)"}
                        {mudou && calculo.inicioConfirmado && calculo.inicioConfirmado.getTime() !== calculo.inicioOriginal!.getTime()
                          ? `, atualizado a partir do original das ${horaCurta(calculo.inicioOriginal!)}`
                          : ""}
                        . Ação registrada às {horaCurta(p.prepStartedAt)} (relógio da demonstração).
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-secundario">Sem pedido antecipado; o consumidor escolhe os pratos ao chegar.</p>
                )}

                {p.delayAfterStart && ativa && (
                  <p className="rounded-lg bg-atencao-fundo p-2 text-sm font-bold text-atencao">
                    Atraso informado depois do início do preparo: nova chegada prevista às {horaCurta(calculo.chegadaPrevista)}. O
                    preparo foi iniciado conforme o planejamento vigente das{" "}
                    {calculo.inicioConfirmado ? horaCurta(calculo.inicioConfirmado) : "(não registrado)"}, que atrasos posteriores
                    não alteram. Avalie se mantém o preparo ou ajusta a cozinha.
                  </p>
                )}
                {p.paymentState === "refund_review" && (
                  <p className="rounded-lg bg-atencao-fundo p-2 text-sm font-bold text-atencao">
                    O consumidor cancelou depois do início do preparo. Você decide sobre o estorno simulado.
                  </p>
                )}
                {p.arrivedAt && <p className="text-sm">Chegada registrada às {horaCurta(p.arrivedAt)} (simulada).</p>}
                {v.status === "completed" && (
                  <p className="text-sm">
                    Visita concluída. Avaliação do consumidor: {p.rating ? `${p.rating} de 5` : "ainda não enviada"}.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {proximo && (
                    <Acao acao={passoDaCozinha} id={v.id} casa={r.slug} rotulo={proximo.rotulo} campos={{ passo: proximo.passo }} />
                  )}
                  {ativa && !p.arrivedAt && (
                    <Acao acao={chegada} id={v.id} casa={r.slug} rotulo="Registrar chegada (simulado)" secundario />
                  )}
                  {ativa && p.arrivedAt && entregue && (
                    <Acao acao={concluir} id={v.id} casa={r.slug} rotulo="Concluir visita (simulado)" />
                  )}
                  {ativa && p.arrivedAt && !entregue && (
                    <p className="text-xs text-secundario">Entregue o pedido para concluir a visita.</p>
                  )}
                  {p.paymentState === "refund_review" && (
                    <>
                      <Acao acao={decidirEstorno} id={v.id} casa={r.slug} rotulo="Aprovar estorno" campos={{ decisao: "aprovar" }} />
                      <Acao acao={decidirEstorno} id={v.id} casa={r.slug} rotulo="Recusar estorno" campos={{ decisao: "recusar" }} secundario />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
