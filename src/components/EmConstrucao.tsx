import Link from "next/link";
import { Cabecalho } from "./Cabecalho";

export function EmConstrucao({ titulo, previsto }: { titulo: string; previsto: string[] }) {
  return (
    <>
      <Cabecalho titulo={titulo} voltar="/" />
      <main className="mx-auto w-full max-w-md px-5 py-8">
        <p className="rounded-2xl bg-atencao-fundo p-4 font-semibold text-atencao">
          Em construção: nada aqui está disponível ainda.
        </p>
        <h2 className="mt-6 text-lg font-bold">Previsto</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-secundario">
          {previsto.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <Link
          href="/"
          className="mt-8 flex min-h-12 items-center justify-center rounded-xl border border-linha bg-white font-bold text-destaque"
        >
          Voltar ao início
        </Link>
      </main>
    </>
  );
}
