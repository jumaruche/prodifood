import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";
import { quando, situacaoDaMinhaReserva, SeloDaMinhaReserva } from "@/components/Experiencia";
import { listarReservasDeExperiencia, processarPrazos } from "@/domain/experiencias";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, pessoas, reais } from "@/domain/formatos";
import { ehUuid } from "@/domain/reservas";
import { desistirDaExperiencia } from "@/server/acoes-experiencias";
import { comSessao } from "@/server/sessao";

const avisos: Record<string, string> = {
  cancelada: "Reserva cancelada. As vagas voltaram a ficar disponíveis.",
  ja_cancelada: "Esta reserva já estava cancelada.",
  nao_permitido: "Não é possível cancelar depois do início da experiência.",
};

export default async function ReservaDeExperiencia({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const agora = new Date();
  const [r] = await comSessao(async (banco, sessao) => {
    await processarPrazos(banco, sessao, agora);
    return listarReservasDeExperiencia(banco, sessao, id);
  });
  if (!r) notFound();
  const { aviso } = await searchParams;
  const mensagem = typeof aviso === "string" ? avisos[aviso] : undefined;
  const estado = situacaoDaMinhaReserva(r);
  const podeCancelar = r.status === "active" && r.inicio > agora;

  const explicacao = {
    pendente: `${r.participantes} de ${r.minimo} participantes necessários. O grupo precisa fechar até ${diaCurto(r.prazo)} às ${horaCurta(r.prazo)}.`,
    confirmada: "O grupo atingiu o mínimo. Pagamento no local.",
    cancelada_por_voce: "Você cancelou esta reserva.",
    cancelada_prazo: "A experiência foi cancelada porque o grupo não fechou no prazo. Nada foi cobrado.",
    cancelada_restaurante: "O restaurante cancelou a experiência. Nada foi cobrado.",
  }[estado];

  const linhas = [
    ["Onde", `${r.restaurante} · ${r.bairro}`],
    ["Quando", quando(r)],
    ["Grupo", pessoas(r.pessoas)],
    ["Total, pago no local", reais(r.precoCents * r.pessoas)],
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
          <SeloDaMinhaReserva estado={estado} />
          <h2 className="text-xl font-extrabold">{r.titulo}</h2>
          <p className="text-sm">{explicacao}</p>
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
          <Link href={`/comer-fora/experiencias/${r.experienciaId}`} className={botaoPrincipal}>
            Ver a experiência
          </Link>
          {podeCancelar && (
            <details>
              <summary className={`${botaoSecundario} cursor-pointer list-none`}>Cancelar reserva</summary>
              <form action={desistirDaExperiencia} className="mt-3 rounded-2xl border border-linha p-4">
                <input type="hidden" name="id" value={r.id} />
                <p className="mb-3 text-sm">Confirma o cancelamento? As vagas voltam para a experiência.</p>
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
