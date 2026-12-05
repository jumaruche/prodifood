// Nome da proposta escrito em texto; não reproduz o arquivo de logotipo oficial.
export function Marca({ className = "text-3xl" }: { className?: string }) {
  return (
    <span className={`inline-flex flex-col font-extrabold leading-[0.92] tracking-tight ${className}`}>
      <span className="text-[0.6em]">iFood</span>
      <span className="whitespace-nowrap">
        comer <span className="font-light italic">fora</span>
      </span>
    </span>
  );
}
