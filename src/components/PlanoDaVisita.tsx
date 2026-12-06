"use client";

import { useState } from "react";
import { reservar } from "@/server/acoes";
import { BotaoEnvio } from "./BotaoEnvio";
import { botaoPrincipal } from "./estilos";
import { Foto } from "./Foto";
import { horaCurta, reais } from "@/domain/formatos";
import {
  estimarTransporte,
  MAX_POR_PRATO,
  NOME_DO_TRANSPORTE,
  planejar,
  quantidadeDePratos,
  totalDosPratos,
  type Pagamento,
  type Transporte,
} from "@/domain/visita";

export interface PratoDoCardapio {
  id: string;
  nome: string;
  precoCents: number;
  preparoMin: number;
  disponivel: boolean;
  foto: string | null;
}

interface Props {
  restaurante: { slug: string; nome: string };
  data: string;
  hora: string;
  pessoas: number;
  /** Instante do horário reservado, em ISO. */
  inicio: string;
  chave: string;
  pratos: PratoDoCardapio[];
  /** Escolhas anteriores, quando o servidor devolve a tela com um aviso. */
  inicial: { quantidades: Record<string, number>; pagamento: Pagamento; transporte: Transporte };
  livre: boolean;
}

const chip =
  "flex min-h-12 cursor-pointer items-center rounded-xl border border-linha px-3 text-sm font-bold has-[:checked]:border-destaque has-[:checked]:bg-rosa has-[:checked]:text-destaque-escuro has-[:focus-visible]:outline-3";

export function PlanoDaVisita({ restaurante, data, hora, pessoas, inicio, chave, pratos, inicial, livre }: Props) {
  const [quantidades, setQuantidades] = useState(inicial.quantidades);
  const [pagamento, setPagamento] = useState<Pagamento>(inicial.pagamento);
  const [transporte, setTransporte] = useState<Transporte>(inicial.transporte);

  const escolhidos = pratos
    .filter((p) => (quantidades[p.id] ?? 0) > 0)
    .map((p) => ({ ...p, quantidade: quantidades[p.id]!, precoCents: p.precoCents, preparoMin: p.preparoMin }));
  const temPedido = escolhidos.length > 0;
  const paga = temPedido && pagamento === "antecipado";
  const agendado = transporte !== "proprio";
  const estimativa = agendado ? estimarTransporte(restaurante.slug, transporte as "uberx" | "comfort") : null;
  const comida = totalDosPratos(escolhidos);
  const custo = estimativa?.custoCents ?? 0;
  const plano = planejar({
    horarioReservado: new Date(inicio),
    atrasoMin: 0,
    transporteMin: estimativa?.minutos ?? null,
    itens: escolhidos,
  });

  const mudar = (id: string, delta: number) =>
    setQuantidades((atual) => ({
      ...atual,
      [id]: Math.max(0, Math.min(MAX_POR_PRATO, (atual[id] ?? 0) + delta)),
    }));

  const marcos: { hora: Date; texto: string }[] = [];
  if (plano.saidaSugerida) marcos.push({ hora: plano.saidaSugerida, texto: "Saída sugerida · transporte simulado" });
  if (plano.inicioSugerido) marcos.push({ hora: plano.inicioSugerido, texto: "Início sugerido do preparo" });
  marcos.push({ hora: plano.chegadaPrevista, texto: "Chegada prevista, no horário da mesa" });
  marcos.sort((a, b) => a.hora.getTime() - b.hora.getTime());

  return (
    <form action={reservar} className="flex flex-col gap-5">
      <input type="hidden" name="restaurante" value={restaurante.slug} />
      <input type="hidden" name="data" value={data} />
      <input type="hidden" name="hora" value={hora} />
      <input type="hidden" name="pessoas" value={pessoas} />
      <input type="hidden" name="chave" value={chave} />
      <input type="hidden" name="modo" value="completo" />
      {escolhidos.map((p) => (
        <input key={p.id} type="hidden" name="prato" value={`${p.id}:${p.quantidade}`} />
      ))}

      <section>
        <h2 className="text-lg font-extrabold">O que vamos preparar para você?</h2>
        <p className="text-xs text-secundario">Opcional: você também pode pedir ao chegar.</p>
        <ul className="mt-2">
          {pratos.map((p) => {
            const q = quantidades[p.id] ?? 0;
            return (
              <li key={p.id} className="flex items-center gap-3 border-b border-linha py-3">
                <span className="relative aspect-[3/2] w-24 shrink-0 overflow-hidden rounded-lg">
                  <Foto src={p.foto} sizes="96px" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-bold">{p.nome}</span>
                  <span className="block text-xs text-secundario">
                    {p.disponivel ? `${reais(p.precoCents)} · preparo ${p.preparoMin} min` : "Indisponível no momento"}
                  </span>
                </span>
                {p.disponivel && (
                  <span className="flex items-center gap-2" role="group" aria-label={`Quantidade de ${p.nome}`}>
                    <button
                      type="button"
                      onClick={() => mudar(p.id, -1)}
                      disabled={q === 0}
                      aria-label={`Menos um ${p.nome}`}
                      className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-linha text-lg font-bold disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-sm font-extrabold" aria-live="polite">
                      {q}
                    </span>
                    <button
                      type="button"
                      onClick={() => mudar(p.id, 1)}
                      disabled={q >= MAX_POR_PRATO}
                      aria-label={`Mais um ${p.nome}`}
                      className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-linha text-lg font-bold text-destaque disabled:opacity-40"
                    >
                      +
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-extrabold">Como você prefere pagar?</legend>
        {temPedido ? (
          <>
            <label className={chip}>
              <input type="radio" name="pagamento" value="antecipado" checked={pagamento === "antecipado"} onChange={() => setPagamento("antecipado")} className="sr-only" />
              Pagar antecipadamente · simulação
            </label>
            <label className={chip}>
              <input type="radio" name="pagamento" value="local" checked={pagamento === "local"} onChange={() => setPagamento("local")} className="sr-only" />
              Pagar no restaurante
            </label>
            {paga && (
              <p className="rounded-xl bg-sucesso-fundo p-3 text-sm text-sucesso">
                <strong>Pagamento simulado.</strong> Nenhum cartão é pedido e nada é cobrado. Guardamos apenas o estado do
                pagamento.
              </p>
            )}
          </>
        ) : (
          <>
            <input type="hidden" name="pagamento" value="local" />
            <p className="text-sm text-secundario">
              Sem pratos escolhidos, a conta é no restaurante. A mesa não tem cobrança.
            </p>
          </>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-extrabold">Como você vai chegar?</legend>
        <label className={chip}>
          <input type="radio" name="transporte" value="proprio" checked={transporte === "proprio"} onChange={() => setTransporte("proprio")} className="sr-only" />
          Vou por conta própria
        </label>
        {(["uberx", "comfort"] as const).map((categoria) => {
          const e = estimarTransporte(restaurante.slug, categoria);
          return (
            <label key={categoria} className={chip}>
              <input type="radio" name="transporte" value={categoria} checked={transporte === categoria} onChange={() => setTransporte(categoria)} className="sr-only" />
              Agendar {NOME_DO_TRANSPORTE[categoria]} · {e.minutos} min · {reais(e.custoCents)} estimados
            </label>
          );
        })}
        {agendado && (
          <p className="rounded-xl bg-fundo p-3 text-sm">
            <strong>Agendamento simulado.</strong> Origem e destino são demonstrativos; nenhuma corrida real é solicitada e
            sua localização não é pedida. Duração e custo são hipóteses fictícias.
          </p>
        )}
      </fieldset>

      <section className="rounded-2xl border border-linha p-4">
        <h2 className="font-extrabold">Seu planejamento</h2>
        <ol className="mt-1">
          {marcos.map((m) => (
            <li key={m.texto} className="flex gap-3 py-1.5 text-sm">
              <span className="w-14 shrink-0 font-extrabold text-destaque">{horaCurta(m.hora)}</span>
              <span>{m.texto}</span>
            </li>
          ))}
        </ol>
        <p className="mt-1 text-xs text-secundario">
          Horários estimados, sem garantia. O cálculo considera os pratos preparados em paralelo e não considera quantidade
          nem fila na cozinha. O restaurante confirma o início do preparo.
        </p>
      </section>

      <dl className="flex flex-col gap-2 rounded-2xl bg-fundo p-4 text-sm">
        <div className="flex justify-between">
          <dt>Alimentação · {quantidadeDePratos(escolhidos)} {quantidadeDePratos(escolhidos) === 1 ? "prato" : "pratos"}</dt>
          <dd className="font-bold">{reais(comida)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Transporte estimado, cobrado à parte</dt>
          <dd className="font-bold">{reais(custo)}</dd>
        </div>
        <div className="flex justify-between border-t border-linha pt-2 text-base font-extrabold">
          <dt>Total previsto da saída</dt>
          <dd>{reais(comida + custo)}</dd>
        </div>
      </dl>

      {livre ? (
        <BotaoEnvio className={`${botaoPrincipal} cursor-pointer`} enviando="Confirmando…">
          {paga ? "Confirmar a saída e simular pagamento" : "Confirmar a saída"}
        </BotaoEnvio>
      ) : (
        <p role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
          Este horário não tem mais vagas para o grupo.
        </p>
      )}
    </form>
  );
}
