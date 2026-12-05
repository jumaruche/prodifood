import Link from "next/link";

export function EmConstrucao({ titulo, previsto }: { titulo: string; previsto: string[] }) {
  return (
    <>
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <p className="mt-2 font-medium text-atencao">Em construção: nada aqui está disponível ainda.</p>
      <h2 className="mt-6 text-sm font-semibold uppercase text-secundario">Previsto</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {previsto.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Link href="/" className="mt-8 inline-block py-2 font-semibold text-destaque-escuro underline">
        Voltar ao início
      </Link>
    </>
  );
}
