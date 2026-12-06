"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { campo, rotulo } from "../estilos";

const itens = [
  { href: "/parceiro", nome: "Painel" },
  { href: "/parceiro/oportunidades", nome: "Oportunidades" },
  { href: "/parceiro/propostas", nome: "Propostas" },
  { href: "/parceiro/experiencias", nome: "Experiências" },
  { href: "/parceiro/reservas", nome: "Reservas" },
  { href: "/parceiro/cozinha", nome: "Cozinha" },
];

export function NavegacaoDoParceiro() {
  const rota = usePathname();
  const casa = useSearchParams().get("casa");
  return (
    <nav aria-label="Área do restaurante" className="flex gap-1 overflow-x-auto">
      {itens.map((i) => {
        const atual =
          i.href === "/parceiro"
            ? rota === i.href
            : rota.startsWith(i.href) ||
              (i.href === "/parceiro/oportunidades" && /\/parceiro\/(produtores|proposta)(\/|$)/.test(rota));
        return (
          <Link
            key={i.href}
            href={casa ? `${i.href}?casa=${casa}` : i.href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-11 items-center whitespace-nowrap border-b-4 px-2 text-[0.8125rem] font-bold sm:px-4 sm:text-sm ${atual ? "border-destaque text-destaque" : "border-transparent text-secundario"}`}
          >
            {i.nome}
          </Link>
        );
      })}
    </nav>
  );
}

export function SeletorDeCasa({
  casas,
  atual,
}: {
  casas: { slug: string; name: string; neighborhood: string }[];
  atual: string;
}) {
  const router = useRouter();
  const rota = usePathname();
  return (
    <label className={`${rotulo} w-full max-w-sm`}>
      Restaurante fictício
      <select value={atual} onChange={(e) => router.push(`${rota}?casa=${e.target.value}`)} className={campo}>
        {casas.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name} · {c.neighborhood}
          </option>
        ))}
      </select>
    </label>
  );
}
