import Link from "next/link";
import { botaoPrincipal } from "@/components/estilos";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 py-12">
      <h1 className="text-2xl font-extrabold">Página não encontrada.</h1>
      <p className="text-secundario">O endereço não existe ou pertence a outra sessão demonstrativa.</p>
      <Link href="/" className={botaoPrincipal}>
        Voltar ao início
      </Link>
    </main>
  );
}
