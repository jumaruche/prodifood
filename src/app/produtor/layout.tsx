import Link from "next/link";
import { Marca } from "@/components/Marca";
import { NavegacaoDoProdutor } from "@/components/produtor/Navegacao";
import { carregarAreaDoProdutor } from "@/domain/areaDoProdutor";
import { comSessao } from "@/server/sessao";

export default async function LayoutDoProdutor({ children }: { children: React.ReactNode }) {
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  const contadores = {
    convites: area.convites.filter((c) => c.status === "enviado" || c.status === "visto").length,
    aprovacao: area.propostas.filter((p) => p.status === "aguardando_produtor" || p.status === "reaprovacao_do_produtor" || p.status === "bloqueada").length,
  };
  return (
    <div className="flex flex-1 flex-col">
      <header className="fundo-marca text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-4">
            <Marca className="text-2xl" />
            <span className="border-l border-white/40 pl-4 text-sm font-bold">Área do produtor</span>
          </div>
          <Link href="/" className="py-2 text-sm font-bold underline">
            Trocar perfil
          </Link>
        </div>
      </header>
      <div className="border-b border-linha bg-white">
        <div className="mx-auto w-full max-w-6xl px-2">
          <NavegacaoDoProdutor contadores={contadores} />
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-6">{children}</main>
    </div>
  );
}
