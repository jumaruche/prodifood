import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";
import { Situacao } from "@/components/Situacao";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, pessoas, reais } from "@/domain/formatos";
import { ehUuid, listarReservas } from "@/domain/reservas";
import { cancelar } from "@/server/acoes";
import { comSessao } from "@/server/sessao";

const avisos: Record<string, string> = {
  cancelada: "Reserva cancelada. As vagas voltaram a ficar disponíveis.",
  ja_cancelada: "Esta reserva já estava cancelada.",
  nao_permitido: "Não é possível cancelar depois do horário reservado.",
};

export default async function Reserva({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const [r] = await comSessao((banco, sessao) => listarReservas(banco, sessao, id));
  if (!r) notFound();
  const { aviso } = await searchParams;
  const mensagem = typeof aviso === "string" ? avisos[aviso] : undefined;
  const podeCancelar = r.status === "confirmed" && r.inicio > new Date();

  const linhas = [
    ["Região", r.bairro],
    ["Data", diaCurto(r.inicio)],
    ["Horário", horaCurta(r.inicio)],
    ["Grupo", pessoas(r.pessoas)],
    ["Estimativa de consumo", reais(r.precoCents * r.pessoas)],
  ];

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
          <h2 className="text-xl font-extrabold">{r.restaurante}</h2>
        </div>
        <dl className="rounded-2xl border border-linha px-4">
          {linhas.map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-4 border-b border-linha py-3 text-sm last:border-0">
              <dt className="text-secundario">{nome}</dt>
              <dd className="text-right font-bold">{valor}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-col gap-3">
          <Link href="/comer-fora" className={botaoPrincipal}>
            Voltar ao início
          </Link>
          {podeCancelar && (
            <details>
              <summary className={`${botaoSecundario} cursor-pointer list-none`}>Cancelar reserva</summary>
              <form action={cancelar} className="mt-3 rounded-2xl border border-linha p-4">
                <input type="hidden" name="id" value={r.id} />
                <p className="mb-3 text-sm">Confirma o cancelamento? Essa ação não pode ser desfeita.</p>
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
