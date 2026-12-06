import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { nomeDoModelo } from "@/ia/config";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { BarraDeParticipantes, composicao, quando, SituacaoDaExperiencia } from "@/components/Experiencia";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { impedimentoDeReserva, prazoEncerrado } from "@/domain/eventos";
import { buscarExperiencia, listarParticipantes } from "@/domain/experiencias";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, reais } from "@/domain/formatos";
import { dataLocal } from "@/domain/horarios";
import { acaoDoRestaurante } from "@/server/acoes-experiencias";
import { comSessao } from "@/server/sessao";

const avisos: Record<string, string> = {
  publicada: "Experiência publicada. Ela já aparece no catálogo do consumidor desta sessão.",
  simulada: "Reserva simulada registrada, sob as mesmas regras de uma reserva comum.",
  cancelada: "Experiência cancelada. Reservas canceladas e vagas liberadas.",
  ja_cancelada: "Esta experiência já estava cancelada.",
  nao_permitido: "A ação não é permitida depois do início.",
  prazo_confirmada: "Fim do prazo simulado: o grupo está confirmado e segue aberto enquanto houver vagas.",
  prazo_cancelada: "Fim do prazo simulado: o mínimo não foi atingido e a experiência foi cancelada.",
  sem_vagas: "Não há mais vagas.",
  prazo_encerrado: "O prazo terminou e o grupo não fechou.",
  evento_cancelado: "A experiência está cancelada.",
  horario_passado: "A experiência já começou.",
  data_mudou: "A data demonstrativa mudou. Abra a experiência novamente.",
  dados_invalidos: "Não foi possível validar a ação.",
  nao_encontrada: "Experiência não encontrada nesta sessão.",
};

export default async function GerenciarExperiencia({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { ref } = await params;
  const { aviso } = await searchParams;
  const agora = new Date();
  const { e, participantes } = await comSessao(async (banco, sessao) => {
    const e = await buscarExperiencia(banco, sessao, ref, agora);
    return { e, participantes: e?.id ? await listarParticipantes(banco, sessao, e.id) : [] };
  });
  if (!e) notFound();
  const futura = e.situacao !== "cancelled" && e.inicio > agora;
  const encerrado = prazoEncerrado(e, agora);
  const podeSimular = impedimentoDeReserva(e, 1, agora) === null;
  const situacaoDe = (status: string) =>
    status === "cancelled" || e.situacao === "cancelled" ? "Cancelada" : e.situacao === "confirmed" ? "Confirmada" : "Pendente";

  const acao = (nome: string, texto: string, estilo: string) => (
    <form action={acaoDoRestaurante}>
      <input type="hidden" name="ref" value={e.ref} />
      <input type="hidden" name="casa" value={e.restauranteSlug} />
      <input type="hidden" name="data" value={dataLocal(e.inicio)} />
      <input type="hidden" name="acao" value={nome} />
      <input type="hidden" name="chave" value={randomUUID()} />
      <BotaoEnvio className={`${estilo} cursor-pointer`}>{texto}</BotaoEnvio>
    </form>
  );

  return (
    <>
      <Titulo texto={e.titulo} apoio={`${e.restaurante} · ${quando(e)} · ${e.produtor}${e.apoioIa ? " · texto com apoio de IA (" + nomeDoModelo(e.apoioIa.modelo) + ", " + e.apoioIa.versao + ")" : ""}`} />
      {typeof aviso === "string" && avisos[aviso] && (
        <p role="status" className="rounded-xl bg-rosa p-3 text-sm font-semibold">
          {avisos[aviso]}
        </p>
      )}
      {e.alerta && (
        <p role="alert" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
          Confirmada, mas abaixo do mínimo depois do prazo. A experiência segue confirmada; avalie como conduzir.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className={`${cartao} flex flex-col gap-4 lg:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SituacaoDaExperiencia situacao={e.situacao} />
            <span className="text-sm font-bold">{reais(e.precoCents)} por pessoa · pago no local</span>
          </div>
          <BarraDeParticipantes participantes={e.participantes} minimo={e.minimo} capacidade={e.capacidade} />
          <p className="text-xs text-secundario">
            Lugares ocupados: {composicao(e)}. Reservas simuladas e grupo inicial não indicam adesão comercial.
          </p>
          <p className="text-sm text-secundario">
            {e.situacao === "cancelled"
              ? e.motivoDoCancelamento === "prazo"
                ? "Cancelada por não atingir o mínimo no prazo."
                : "Cancelada pelo restaurante."
              : `Prazo de confirmação: ${diaCurto(e.prazo)} às ${horaCurta(e.prazo)}${e.prazoSimulado ? " (encerrado por simulação; a data registrada foi preservada)" : ""}.`}
          </p>
          <h2 className="text-lg font-extrabold">Participantes</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="text-xs text-secundario">
                <tr>
                  {["Reserva", "Pessoas", "Origem", "Situação"].map((c) => (
                    <th key={c} scope="col" className="border-b border-linha py-2 font-bold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {e.participantesBase > 0 && (
                  <tr className="border-b border-linha">
                    <td className="py-2 font-bold">Grupo demonstrativo inicial</td>
                    <td>{e.participantesBase}</td>
                    <td>Base sintética</td>
                    <td>{situacaoDe("active")}</td>
                  </tr>
                )}
                {participantes.map((x) => (
                  <tr key={x.id} className="border-b border-linha">
                    <td className="py-2 font-bold">{x.label}</td>
                    <td>{x.partySize}</td>
                    <td>{x.origin === "consumer" ? "Esta sessão" : "Simulação"}</td>
                    <td>{situacaoDe(x.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {participantes.length === 0 && e.participantesBase === 0 && (
              <p className="py-3 text-sm text-secundario">Ainda não há reservas.</p>
            )}
          </div>
        </section>
        <aside className={`${cartao} flex h-fit flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Ações</h2>
          {!futura && <p className="text-sm text-secundario">Não há ações disponíveis para esta experiência.</p>}
          {futura && podeSimular && (
            <>
              <p className="rounded-lg bg-[#e5eefb] p-2 text-xs font-bold text-[#1d4f91]">
                Simulação: reservas fictícias, para demonstrar a formação do grupo.
              </p>
              {acao("simular_reserva", "Simular outras reservas", botaoCompacto)}
            </>
          )}
          {futura && !encerrado && acao("encerrar_prazo", "Simular fim do prazo", botaoCompactoSecundario)}
          {futura && (
            <details>
              <summary className={`${botaoCompactoSecundario} w-full cursor-pointer list-none`}>Cancelar experiência</summary>
              <div className="mt-2 flex flex-col gap-2 rounded-xl border border-linha p-3">
                <p className="text-sm">As reservas serão canceladas e as vagas liberadas. Não há como desfazer.</p>
                {acao("cancelar", "Confirmar cancelamento", botaoCompacto)}
              </div>
            </details>
          )}
          <Link href={`/comer-fora/experiencias/${e.ref}`} className={botaoCompactoSecundario}>
            Ver como o consumidor
          </Link>
          <Link href={`/parceiro/experiencias?casa=${e.restauranteSlug}`} className="py-2 text-center text-sm font-bold underline">
            Voltar às experiências
          </Link>
        </aside>
      </div>
    </>
  );
}
