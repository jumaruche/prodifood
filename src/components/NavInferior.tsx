"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "./Icone";

const itens: { href: string; nome: string; icone: NomeIcone }[] = [
  { href: "/comer-fora", nome: "Início", icone: "casa" },
  { href: "/comer-fora/explorar", nome: "Explorar", icone: "busca" },
  { href: "/comer-fora/reservas", nome: "Reservas", icone: "agenda" },
];

export function NavInferior() {
  const rota = usePathname();
  return (
    <nav aria-label="Principal" className="sticky bottom-0 z-10 flex border-t border-linha bg-white">
      {itens.map((item) => {
        const tambem = item.href === "/comer-fora/explorar" ? ["/comer-fora/experiencias", "/comer-fora/interesses", "/comer-fora/viagem"] : [];
        const atual =
          item.href === "/comer-fora"
            ? rota === item.href
            : [item.href, ...tambem].some((base) => rota.startsWith(base));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs ${atual ? "font-bold text-destaque" : "font-medium text-secundario"}`}
          >
            <Icone nome={item.icone} />
            {item.nome}
          </Link>
        );
      })}
    </nav>
  );
}
