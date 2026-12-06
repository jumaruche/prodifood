import Image from "next/image";
import { connection } from "next/server";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Icone, type NomeIcone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { entrar } from "@/server/acoes";
import { estadoBanco } from "@/server/estado-banco";

const acessos: { destino: string; icone: NomeIcone; titulo: string; texto: string }[] = [
  {
    destino: "/comer-fora",
    icone: "pessoa",
    titulo: "Sou consumidor",
    texto: "Quero descobrir restaurantes e reservar uma mesa.",
  },
  {
    destino: "/parceiro",
    icone: "loja",
    titulo: "Sou restaurante",
    texto: "Quero ver demanda, publicar experiências e acompanhar reservas.",
  },
  {
    destino: "/produtor",
    icone: "grupo",
    titulo: "Sou produtor de experiências",
    texto: "Quero receber propostas de restaurantes e confirmar eventos.",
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
          <form key={acesso.destino} action={entrar}>
            <input type="hidden" name="destino" value={acesso.destino} />
            <BotaoEnvio
              className="flex w-full cursor-pointer items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-[0_4px_18px_rgba(80,0,15,0.10)]"
              enviando={<span className="flex min-h-14 items-center font-bold">Abrindo…</span>}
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
            </BotaoEnvio>
          </form>
        ))}
        <p className="text-center text-xs text-secundario">
          Ao entrar, criamos uma sessão demonstrativa anônima neste navegador, válida por 7 dias. Os
          três perfis compartilham dados somente nela.
        </p>
        <p role="status" className={`text-center text-xs font-semibold ${banco.cor}`}>
          {banco.texto}
        </p>
      </section>
    </main>
  );
}
