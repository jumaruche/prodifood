const caminhos = {
  voltar: <path d="M15 5l-7 7 7 7" />,
  ir: <path d="M9 5l7 7-7 7" />,
  pessoa: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c1-5 13-5 14 0z" />,
  loja: (
    <path d="M4 10l2-6h12l2 6M5 10v10h14V10M4 10c0 3 5 3 5 0 0 3 6 3 6 0 0 3 5 3 5 0M10 20v-5h4v5" />
  ),
  casa: <path d="M4 11l8-7 8 7v9H4z" />,
  busca: <path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4" />,
  agenda: <path d="M4 5h16v15H4zM4 10h16M9 3v4M15 3v4" />,
  pino: <path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />,
  relogio: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2" />,
  talheres: <path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-4 2-4 10 0 11" />,
  balao: <path d="M9 13a5 5 0 100-10 5 5 0 000 10zM16 14a4 4 0 100-8M9 13c0 4 3 4 2 8" />,
  mala: <path d="M4 8h16v12H4zM9 8V5h6v3M9 8v12M15 8v12" />,
  grupo: <path d="M9 12.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 19c1-5 11-5 12 0M17 12.5a2.5 2.5 0 100-5M16 15c3 0 5 1 5 4" />,
  sino: <path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21h4" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
} as const;

export type NomeIcone = keyof typeof caminhos;

export function Icone({ nome, tamanho = 22 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {caminhos[nome]}
    </svg>
  );
}
