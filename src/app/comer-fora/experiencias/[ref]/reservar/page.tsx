import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";
import { quando } from "@/components/Experiencia";
import { impedimentoDeReserva } from "@/domain/eventos";
import { buscarExperiencia } from "@/domain/experiencias";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, pessoas, reais } from "@/domain/formatos";
import { dataLocal } from "@/domain/horarios";
import { confirmarExperiencia } from "@/server/acoes-experiencias";
import { comSessao } from "@/server/sessao";

export default async function RevisarReservaDeExperiencia({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<Parametros>;
}) {
  const { ref } = await params;
  const parametros = await searchParams;
  const agora = new Date();
  const e = await comSessao((banco, sessao) => buscarExperiencia(banco, sessao, ref, agora));
  if (!e) notFound();
  const grupo = Number(parametros.pessoas);
  const detalhe = `/comer-fora/experiencias/${e.ref}`;
  if (!Number.isInteger(grupo) || grupo < 1 || grupo > 8) redirect(detalhe);
  // Não se confirma uma data diferente da que a pessoa viu.
  if (parametros.data !== dataLocal(e.inicio)) redirect(`${detalhe}?erro=data_mudou`);
  const impedimento = impedimentoDeReserva(e, grupo, agora);
  if (impedimento) redirect(`${detalhe}?erro=${impedimento}`);

  const linhas = [
    ["Experiência", e.titulo],
    ["Onde", `${e.restaurante} · ${e.bairro}`],
    ["Quando", quando(e)],
    ["Grupo", pessoas(grupo)],
    ["Total, pago no local", reais(e.precoCents * grupo)],
  ];

  return (
    <>
      <Cabecalho titulo="Revisar reserva" voltar={detalhe} />
      <main className="flex flex-1 flex-col gap-4 px-5 py-5">
        <dl className="rounded-2xl border border-linha px-4">
          {linhas.map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-4 border-b border-linha py-3 text-sm last:border-0">
              <dt className="text-secundario">{nome}</dt>
              <dd className="text-right font-bold">{valor}</dd>
            </div>
          ))}
        </dl>
        {e.situacao === "pending" && (
          <p className="rounded-xl bg-atencao-fundo p-3 text-sm text-atencao">
            A reserva fica pendente até o grupo atingir {e.minimo} participantes. Prazo: {diaCurto(e.prazo)} às{" "}
            {horaCurta(e.prazo)}.
          </p>
        )}
        <p className="text-xs text-secundario">Reserva demonstrativa, sem pagamento antecipado nem dados de cartão.</p>
        <div className="mt-auto flex flex-col gap-3">
          <form action={confirmarExperiencia}>
            <input type="hidden" name="ref" value={e.ref} />
            <input type="hidden" name="data" value={dataLocal(e.inicio)} />
            <input type="hidden" name="pessoas" value={grupo} />
            <input type="hidden" name="chave" value={randomUUID()} />
            <BotaoEnvio className={`${botaoPrincipal} cursor-pointer`} enviando="Confirmando…">
              Confirmar reserva
            </BotaoEnvio>
          </form>
          <Link href={detalhe} className={botaoSecundario}>
            Voltar à experiência
          </Link>
        </div>
      </main>
    </>
  );
}
