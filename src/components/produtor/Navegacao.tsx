"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/produtor", nome: "Visão geral" },
  { href: "/produtor/perfil", nome: "Meu perfil" },
  { href: "/produtor/convites", nome: "Oportunidades", contador: "convites" },
  { href: "/produtor/aprovacao", nome: "Aguardando aprovação", contador: "aprovacao" },
  { href: "/produtor/eventos", nome: "Eventos" },
  { href: "/produtor/agenda", nome: "Agenda" },
  { href: "/produtor/ganhos", nome: "Ganhos estimados" },
] as const;

export function NavegacaoDoProdutor({ contadores }: { contadores: { convites: number; aprovacao: number } }) {
  const rota = usePathname();
  return (
    <nav aria-label="Área do produtor" className="flex gap-1 overflow-x-auto">
      {itens.map((i) => {
        const atual = i.href === "/produtor" ? rota === i.href : rota.startsWith(i.href);
        const n = "contador" in i ? contadores[i.contador] : 0;
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-11 items-center gap-1.5 whitespace-nowrap border-b-4 px-2 text-[0.8125rem] font-bold sm:px-4 sm:text-sm ${atual ? "border-destaque text-destaque" : "border-transparent text-secundario"}`}
          >
            {i.nome}
            {n > 0 && <span className="flex min-w-5 items-center justify-center rounded-full bg-destaque px-1.5 text-[0.6875rem] text-white">{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
