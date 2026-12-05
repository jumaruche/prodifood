import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";
import { quando } from "@/components/Experiencia";
import { listarExperiencias, noCatalogo } from "@/domain/experiencias";
import type { Parametros } from "@/domain/filtros";
import { diaDaData, pessoas, reais } from "@/domain/formatos";
import { dataLocal } from "@/domain/horarios";
import { experienciaCompativel, interesseVencido, listarInteresses } from "@/domain/interesses";
import { PERIODOS, type Periodo } from "@/domain/vocabulario";
import { comSessao } from "@/server/sessao";

const avisos: Record<string, string> = {
  registrado: "Interesse registrado. Ele já conta na demanda do restaurante nesta sessão.",
  repetido: "Você já tinha registrado exatamente este interesse. Ele não é contado duas vezes.",
};

export default async function MeusInteresses({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { aviso } = await searchParams;
  const agora = new Date();
  const { interesses, catalogo } = await comSessao(async (banco, sessao) => ({
    interesses: await listarInteresses(banco, sessao),
    catalogo: (await listarExperiencias(banco, sessao, agora)).filter((e) => noCatalogo(e, agora)),
  }));

  return (
    <>
      <Cabecalho titulo="Meus interesses" voltar="/comer-fora" />
      <main className="flex flex-col gap-4 px-5 py-5">
        {typeof aviso === "string" && avisos[aviso] && (
          <p role="status" className="rounded-xl bg-sucesso-fundo p-3 text-sm font-semibold text-sucesso">
            {avisos[aviso]}
          </p>
        )}
        {interesses.length === 0 && <p className="text-secundario">Você ainda não registrou interesses nesta sessão.</p>}
        <ul className="flex flex-col gap-3">
          {interesses.map((i) => {
            const vencido = interesseVencido(i.desiredDate, agora);
            const compativeis = vencido
              ? []
              : catalogo.filter((e) =>
                  experienciaCompativel(
                    { atividade: i.activity, regiao: i.region, orcamentoCents: i.budgetCents, pessoas: i.people },
                    { ...e, regiao: e.bairro, data: dataLocal(e.inicio) },
                  ),
                );
            return (
              <li key={i.id} className="flex flex-col gap-1 rounded-2xl border border-linha p-4">
                <span className="font-bold">
                  {i.activity} · {i.region}
                </span>
                <span className="text-xs text-secundario">
                  {diaDaData(i.desiredDate)} · {PERIODOS[i.period as Periodo]} · {pessoas(i.people)} · até{" "}
                  {reais(i.budgetCents)} por pessoa
                </span>
                {vencido ? (
                  <span className="text-xs font-bold text-secundario">Data passada: fora da demanda atual.</span>
                ) : compativeis.length === 0 ? (
                  <span className="text-xs font-bold text-atencao">Aguardando uma experiência compatível.</span>
                ) : (
                  compativeis.map((e) => (
                    <Link key={e.ref} href={`/comer-fora/experiencias/${e.ref}`} className="mt-1 rounded-xl bg-sucesso-fundo p-3 text-sm">
                      <span className="block font-bold text-sucesso">Experiência compatível: {e.titulo}</span>
                      <span className="block text-xs">
                        {quando(e)} · {reais(e.precoCents)}
                        {dataLocal(e.inicio) !== i.desiredDate && " · em data diferente da que você pediu"}
                      </span>
                    </Link>
                  ))
                )}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-secundario">Não enviamos notificações: a indicação aparece quando você abre esta tela.</p>
        <Link href="/comer-fora/interesses/novo" className={botaoPrincipal}>
          Registrar novo interesse
        </Link>
        <Link href="/comer-fora/experiencias" className={botaoSecundario}>
          Explorar experiências
        </Link>
      </main>
    </>
  );
}
