"use client";

import Link from "next/link";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 py-12">
      <h1 className="text-2xl font-extrabold">Não foi possível carregar esta página.</h1>
      <p className="text-secundario">
        Pode ter sido uma falha de conexão com o banco. Nada foi confirmado por engano: confira suas
        reservas antes de repetir um pedido.
      </p>
      <button type="button" onClick={reset} className={`${botaoPrincipal} cursor-pointer`}>
        Tentar novamente
      </button>
      <Link href="/" className={botaoSecundario}>
        Voltar ao início
      </Link>
    </main>
  );
}
