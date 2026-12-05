import Link from "next/link";
import { connection } from "next/server";
import { estadoBanco } from "@/server/estado-banco";

const acessos = [
  {
    href: "/comer-fora",
    titulo: "Entrar como consumidor",
    texto: "Descobrir experiências e planejar a refeição.",
  },
  {
    href: "/parceiro",
    titulo: "Entrar como restaurante",
    texto: "Acompanhar demanda, publicar experiências e organizar a cozinha.",
  },
];

const rotuloBanco = {
  conectado: { texto: "Banco de dados conectado", cor: "text-sucesso", marca: "✓" },
  nao_configurado: { texto: "Banco de dados não configurado", cor: "text-atencao", marca: "!" },
  indisponivel: { texto: "Banco de dados indisponível no momento", cor: "text-atencao", marca: "!" },
};

export default async function Inicio() {
  await connection();
  const banco = rotuloBanco[await estadoBanco()];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <h1 className="text-3xl font-bold">
        iFood <span className="text-destaque">Comer Fora</span>
      </h1>
      <p className="mt-3 text-secundario">
        Descobrir, planejar e crescer: uma proposta para levar mais gente à mesa.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {acessos.map((acesso) => (
          <li key={acesso.href}>
            <Link
              href={acesso.href}
              className="block h-full rounded-2xl border border-neutral-200 bg-white p-5 hover:border-destaque"
            >
              <span className="block text-lg font-semibold">{acesso.titulo}</span>
              <span className="mt-1 block text-sm text-secundario">{acesso.texto}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-secundario">
        Os dois ambientes compartilharão dados somente dentro da mesma sessão demonstrativa, neste
        navegador. Versão inicial: os fluxos ainda estão em construção.
      </p>
      <p role="status" className={`mt-4 text-sm font-medium ${banco.cor}`}>
        <span aria-hidden="true">{banco.marca} </span>
        {banco.texto}
      </p>
    </main>
  );
}
