import Link from "next/link";
import { Icone } from "./Icone";

export function Cabecalho({ titulo, voltar }: { titulo: string; voltar: string }) {
  return (
    <header className="fundo-marca text-white">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-3 py-3">
        <Link href={voltar} aria-label="Voltar" className="flex size-11 items-center justify-center">
          <Icone nome="voltar" tamanho={26} />
        </Link>
        <h1 className="flex-1 text-center text-lg font-bold">{titulo}</h1>
        <span aria-hidden="true" className="size-11" />
      </div>
    </header>
  );
}
