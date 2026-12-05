const estilos = {
  pending: ["Pendente", "bg-atencao-fundo text-atencao"],
  confirmed: ["Confirmada", "bg-sucesso-fundo text-sucesso"],
  cancelled: ["Cancelada", "bg-linha text-texto"],
  completed: ["Concluída", "bg-sucesso-fundo text-sucesso"],
} as const;

export function Situacao({ estado }: { estado: keyof typeof estilos }) {
  const [nome, cor] = estilos[estado];
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${cor}`}>{nome}</span>;
}
