import Link from "next/link";
import { Suspense } from "react";
import { Marca } from "@/components/Marca";
import { NavegacaoDoParceiro } from "@/components/parceiro/Navegacao";

export default function LayoutDoParceiro({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="fundo-marca text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-4">
            <Marca className="text-2xl" />
            <span className="border-l border-white/40 pl-4 text-sm font-bold">Área do restaurante</span>
          </div>
          <Link href="/" className="py-2 text-sm font-bold underline">
            Trocar perfil
          </Link>
        </div>
      </header>
      <div className="border-b border-linha bg-white">
        <div className="mx-auto w-full max-w-6xl px-2">
          <Suspense>
            <NavegacaoDoParceiro />
          </Suspense>
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-6">{children}</main>
    </div>
  );
}
