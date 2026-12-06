import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";
import { Situacao } from "@/components/Situacao";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, pessoas, reais } from "@/domain/formatos";
import { ehUuid, listarReservas } from "@/domain/reservas";
import {
  ATRASOS,
  ETAPAS_DO_PREPARO,
  NOME_DO_PAGAMENTO,
  NOME_DO_TRANSPORTE,
  planejar,
  quantidadeDePratos,
  totalDosPratos,
} from "@/domain/visita";
import { carregarVisita } from "@/domain/visitas";
import { cancelar } from "@/server/acoes";
import { avaliar, avisarAtraso } from "@/server/acoes-visita";
import { comSessao } from "@/server/sessao";

const avisos: Record<string, string> = {
  cancelada: "Reserva cancelada. As vagas voltaram a ficar disponíveis.",
  ja_cancelada: "Esta reserva já estava cancelada.",
  nao_permitido: "Não é possível cancelar depois do horário reservado.",
  atraso: "Atraso registrado. A programação foi atualizada e o restaurante foi avisado.",
  atraso_recusado: "Não foi possível registrar o atraso nesta reserva.",
  avaliada: "Avaliação registrada. Obrigado!",
  avaliacao_recusada: "Não foi possível registrar a avaliação.",
};

const caixa = {
  ok: "bg-sucesso-fundo text-sucesso",
  aviso: "bg-atencao-fundo text-atencao",
  neutro: "bg-fundo",
} as const;

export default async function Reserva({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const dados = await comSessao(async (banco, sessao) => {
    const [reserva] = await listarReservas(banco, sessao, id);
    return reserva ? { reserva, visita: await carregarVisita(banco, sessao, id) } : null;
  });
  if (!dados) notFound();
  const { reserva: r, visita } = dados;
  const { aviso } = await searchParams;
  const mensagem = typeof aviso === "string" ? avisos[aviso] : undefined;
  const agora = new Date();
  const podeCancelar = r.status === "confirmed" && r.inicio > agora;

  const plano = visita?.plano;
  const itens = visita?.itens ?? [];
  const comPedido = itens.length > 0;
  const agendado = plano?.transportMode === "scheduled";
  const calculo = plano
    ? planejar({
        horarioReservado: r.inicio,
        atrasoMin: plano.delayMinutes,
        transporteMin: agendado ? plano.transportMinutes : null,
        itens: itens.map((i) => ({ quantidade: i.quantity, precoCents: i.priceCents, preparoMin: i.prepMinutes })),
        inicioConfirmado: plano.prepPlannedStartAt,
      })
    : null;
  const comida = totalDosPratos(itens.map((i) => ({ quantidade: i.quantity, precoCents: i.priceCents, preparoMin: i.prepMinutes })));
  const andamento = r.status === "confirmed" && plano && !plano.arrivedAt;
  const cancelada = r.status === "cancelled";

  const linhas: [string, string][] = plano
    ? [
        ["Região", r.bairro],
        ["Mesa", `${diaCurto(r.inicio)} · ${horaCurta(r.inicio)} · ${pessoas(r.pessoas)}`],
        [agendado ? "Saída sugerida (original)" : "Saída", calculo?.saidaSugerida ? horaCurta(calculo.saidaSugerida) : "Por sua conta"],
        [
          "Chegada prevista",
          horaCurta(calculo!.chegadaPrevista) + (plano.delayMinutes ? ` (+${plano.delayMinutes} min)` : ""),
        ],
        [
          "Pedido",
          comPedido
            ? `${quantidadeDePratos(itens.map((i) => ({ quantidade: i.quantity, precoCents: 0, preparoMin: 0 })))} ${
                itens.length === 1 && itens[0]!.quantity === 1 ? "prato" : "pratos"
              } · ${reais(comida)}`
            : "Ao chegar",
        ],
        ["Pagamento", comPedido ? NOME_DO_PAGAMENTO[plano.paymentState] : "No restaurante"],
        [
          "Transporte",
          agendado
            ? `${NOME_DO_TRANSPORTE[plano.transportCategory as "uberx" | "comfort"]} simulado · ${plano.transportMinutes} min · ${reais(plano.transportCostCents)}`
            : "Por conta própria",
        ],
      ]
    : [
        ["Região", r.bairro],
        ["Data", diaCurto(r.inicio)],
        ["Horário", horaCurta(r.inicio)],
        ["Grupo", pessoas(r.pessoas)],
        ["Estimativa de consumo", reais(r.precoCents * r.pessoas)],
      ];

  const manchete = !plano
    ? r.restaurante
    : cancelada
      ? "Reserva cancelada"
      : r.status === "completed"
        ? "Visita concluída"
        : plano.prepState === "delivered"
          ? "Seu pedido foi entregue"
          : plano.prepState === "ready"
            ? "Seu pedido está pronto"
            : plano.prepState === "preparing"
              ? "A cozinha começou seu pedido"
              : "Está tudo organizado";

  const marcos: { hora: string; texto: string }[] = [];
  if (calculo?.saidaSugerida)
    marcos.push({
      hora: horaCurta(calculo.saidaSugerida),
      texto:
        plano!.delayMinutes > 0
          ? "Saída sugerida original (simulada, sem novo agendamento de transporte)"
          : "Saída sugerida · transporte simulado",
    });
  if (comPedido && calculo?.inicioAtualizado) {
    marcos.push(
      plano?.prepStartedAt
        ? {
            hora: horaCurta(calculo.inicioConfirmado ?? calculo.inicioOriginal ?? calculo.inicioAtualizado),
            texto: "Preparo confirmado pelo restaurante, conforme este planejamento",
          }
        : { hora: horaCurta(calculo.inicioAtualizado), texto: "Início sugerido do preparo, a confirmar pelo restaurante" },
    );
  }
  if (calculo) marcos.push({ hora: horaCurta(calculo.chegadaPrevista), texto: plano!.delayMinutes ? "Nova chegada prevista" : "Chegada prevista" });

  const estorno =
    plano?.paymentState === "refunded"
      ? `Estorno simulado de ${reais(comida)}.`
      : plano?.paymentState === "refund_review"
        ? "Como o preparo já tinha começado, o restaurante decide sobre o estorno."
        : plano?.paymentState === "refund_denied"
          ? "O restaurante recusou o estorno. O pagamento simulado foi mantido."
          : "Nada havia sido cobrado.";

  return (
    <>
      <Cabecalho titulo="Sua reserva" voltar="/comer-fora/reservas" />
      <main className="flex flex-1 flex-col gap-4 px-5 py-5">
        {mensagem && (
          <p role="status" className="rounded-xl bg-rosa p-3 text-sm font-semibold">
            {mensagem}
          </p>
        )}
        <div className="flex flex-col items-center gap-2 text-center">
          <Situacao estado={r.status} />
          <h2 className="text-xl font-extrabold">{manchete}</h2>
          {plano && <span className="text-sm text-secundario">{r.restaurante}</span>}
        </div>

        {plano && comPedido && !cancelada && (
          <ol aria-label="Andamento do pedido" className="grid grid-cols-4 gap-1 text-center text-[11px]">
            {ETAPAS_DO_PREPARO.map((e, i) => {
              const atual = ETAPAS_DO_PREPARO.findIndex((x) => x.estado === plano.prepState);
              const feito = i <= atual;
              return (
                <li key={e.estado} aria-current={i === atual ? "step" : undefined}>
                  <span className={`block h-1.5 rounded-full ${feito ? "bg-sucesso" : "bg-linha"}`} />
                  <span className={`mt-1 block ${i === atual ? "font-extrabold" : "text-secundario"}`}>{e.nome}</span>
                </li>
              );
            })}
          </ol>
        )}

        <dl className="rounded-2xl border border-linha px-4">
          {linhas.map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-4 border-b border-linha py-3 text-sm last:border-0">
              <dt className="text-secundario">{nome}</dt>
              <dd className="text-right font-bold">{valor}</dd>
            </div>
          ))}
        </dl>

        {comPedido && (
          <ul className="rounded-2xl border border-linha px-4 text-sm">
            {itens.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 border-b border-linha py-2 last:border-0">
                <span>
                  {i.quantity}× {i.name}
                </span>
                <span className="font-bold">{reais(i.quantity * i.priceCents)}</span>
              </li>
            ))}
          </ul>
        )}

        {plano && !cancelada && marcos.length > 0 && (
          <ol className="rounded-2xl border border-linha px-4 py-2">
            {marcos.map((m) => (
              <li key={m.texto} className="flex gap-3 py-1.5 text-sm">
                <span className="w-14 shrink-0 font-extrabold text-destaque">{m.hora}</span>
                <span>{m.texto}</span>
              </li>
            ))}
          </ol>
        )}
        {plano && !cancelada && (
          <p className="text-xs text-secundario">
            Horários estimados, sem garantia. Transporte, pagamento e atrasos são simulados; nenhuma corrida real é pedida e
            nada é cobrado.
          </p>
        )}

        {plano && plano.delayMinutes > 0 && !cancelada && (
          <p role="status" className={`rounded-xl p-3 text-sm ${plano.delayAfterStart ? caixa.aviso : caixa.ok}`}>
            {plano.delayAfterStart ? (
              <>
                <strong>O preparo já começou</strong>
                {calculo?.inicioConfirmado ? ` conforme o planejamento das ${horaCurta(calculo.inicioConfirmado)}` : ""}. Avisamos
                o restaurante da nova chegada, às {horaCurta(calculo!.chegadaPrevista)}. O planejamento do início não é alterado
                depois da confirmação.
              </>
            ) : (
              <>
                <strong>Programação atualizada.</strong>{" "}
                {comPedido && calculo?.inicioAtualizado && calculo.inicioOriginal
                  ? `Chegada às ${horaCurta(calculo.chegadaPrevista)}. Início sugerido do preparo passa de ${horaCurta(calculo.inicioOriginal)} para ${horaCurta(calculo.inicioAtualizado)}.`
                  : `Chegada prevista às ${horaCurta(calculo!.chegadaPrevista)}. O restaurante foi avisado.`}
              </>
            )}
          </p>
        )}

        {andamento && (
          <form action={avisarAtraso} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={r.id} />
            <h3 className="font-extrabold">Houve algum imprevisto?</h3>
            <div className="grid grid-cols-4 gap-2">
              {ATRASOS.map((minutos) => (
                <button
                  key={minutos}
                  type="submit"
                  name="atraso"
                  value={minutos}
                  aria-pressed={plano.delayMinutes === minutos}
                  className={`min-h-12 cursor-pointer rounded-xl border px-1 text-sm font-bold ${plano.delayMinutes === minutos ? "border-destaque bg-rosa text-destaque-escuro" : "border-linha"}`}
                >
                  {minutos === 0 ? "No horário" : `+${minutos} min`}
                </button>
              ))}
            </div>
          </form>
        )}

        {plano && cancelada && (
          <p role="status" className={`rounded-xl p-3 text-sm ${plano.paymentState === "refund_review" ? caixa.aviso : caixa.neutro}`}>
            <strong>
              {plano.paymentState === "refund_review" ? "Cancelamento enviado para avaliação" : "Reserva cancelada"}
            </strong>{" "}
            {estorno} {agendado && "O transporte agendado (simulado) também foi cancelado."}
          </p>
        )}

        {plano && r.status === "completed" && (
          <section className="flex flex-col items-center gap-3 rounded-2xl border border-linha p-4 text-center">
            <p className="text-sm text-secundario">Visita concluída · registro simulado</p>
            {plano.rating ? (
              <p role="status" className="rounded-xl bg-sucesso-fundo px-4 py-2 text-sm font-bold text-sucesso">
                Sua nota: {plano.rating} de 5. Avaliação registrada. Obrigado!
              </p>
            ) : (
              <form action={avaliar} className="flex flex-col items-center gap-2">
                <input type="hidden" name="id" value={r.id} />
                <h3 className="text-lg font-extrabold">Como foi sua visita?</h3>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="submit"
                      name="nota"
                      value={n}
                      aria-label={`Nota ${n}`}
                      className="size-12 cursor-pointer rounded-xl border border-linha text-lg font-extrabold"
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-secundario">De 1 a 5. Sem campo de texto.</span>
              </form>
            )}
          </section>
        )}

        <div className="mt-auto flex flex-col gap-3">
          {plano && r.status !== "cancelled" && (
            <Link href={`/parceiro/cozinha?casa=${r.slug}`} className={botaoSecundario}>
              Ver como o restaurante
            </Link>
          )}
          <Link href="/comer-fora" className={botaoPrincipal}>
            Voltar ao início
          </Link>
          {podeCancelar && (
            <details>
              <summary className={`${botaoSecundario} cursor-pointer list-none`}>Cancelar reserva</summary>
              <form action={cancelar} className="mt-3 rounded-2xl border border-linha p-4">
                <input type="hidden" name="id" value={r.id} />
                <p className="mb-3 text-sm">
                  Confirma o cancelamento? Essa ação não pode ser desfeita.
                  {plano?.paymentState === "paid" &&
                    (plano.prepState === "waiting"
                      ? " Como o preparo ainda não começou, o pagamento simulado é estornado."
                      : " Como o preparo já começou, o restaurante decide sobre o estorno.")}
                </p>
                <BotaoEnvio className={`${botaoPrincipal} cursor-pointer`} enviando="Cancelando…">
                  Confirmar cancelamento
                </BotaoEnvio>
              </form>
            </details>
          )}
        </div>
      </main>
    </>
  );
}
