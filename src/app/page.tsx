import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Icone, type NomeIcone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { estadoBanco } from "@/server/estado-banco";

const acessos: { href: string; icone: NomeIcone; titulo: string; texto: string }[] = [
  {
    href: "/comer-fora",
    icone: "pessoa",
    titulo: "Sou consumidor",
    texto: "Quero descobrir e reservar experiências e restaurantes.",
  },
  {
    href: "/parceiro",
    icone: "loja",
    titulo: "Sou restaurante",
    texto: "Quero publicar experiências, organizar a cozinha e receber mais clientes.",
  },
];

const rotuloBanco = {
  conectado: { texto: "Banco de dados conectado", cor: "text-sucesso" },
  nao_configurado: { texto: "Banco de dados não configurado", cor: "text-atencao" },
  indisponivel: { texto: "Banco de dados indisponível no momento", cor: "text-atencao" },
};

export default async function Inicio() {
  await connection();
  const banco = rotuloBanco[await estadoBanco()];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col lg:max-w-6xl lg:flex-row lg:items-center lg:gap-10 lg:px-8 lg:py-10">
      <section className="fundo-marca overflow-hidden rounded-b-[2.25rem] px-8 pb-8 pt-10 text-white lg:flex-1 lg:rounded-[2.25rem] lg:px-14 lg:py-14">
        <Marca className="text-5xl" />
        <div className="flex justify-end">
          <Image
            src="/fotos/sobremesa.webp"
            alt="Sobremesa com frutas vermelhas"
            width={404}
            height={248}
            priority
            className="-mr-6 mt-2 w-56 [mask-image:radial-gradient(ellipse_at_center,#000_52%,transparent_72%)] lg:w-80"
          />
        </div>
        <h1 className="max-w-sm text-3xl leading-tight lg:max-w-xl lg:text-5xl lg:leading-tight">
          Viva experiências gastronômicas que vão além da refeição.
        </h1>
      </section>

      <section className="flex flex-col gap-4 px-5 py-6 lg:w-[26rem] lg:px-0">
        {acessos.map((acesso) => (
          <Link
            key={acesso.href}
            href={acesso.href}
            className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_4px_18px_rgba(80,0,15,0.10)]"
          >
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-rosa text-destaque">
              <Icone nome={acesso.icone} tamanho={28} />
            </span>
            <span className="flex-1">
              <span className="block text-lg font-bold">{acesso.titulo}</span>
              <span className="mt-0.5 block text-sm leading-snug text-secundario">{acesso.texto}</span>
            </span>
            <span className="text-destaque">
              <Icone nome="ir" />
            </span>
          </Link>
        ))}
        <p className="text-center text-xs text-secundario">
          Os dois ambientes compartilharão dados somente nesta sessão, neste navegador. Versão
          inicial: os fluxos ainda estão em construção.
        </p>
        <p role="status" className={`text-center text-xs font-semibold ${banco.cor}`}>
          {banco.texto}
        </p>
      </section>
    </main>
  );
}
