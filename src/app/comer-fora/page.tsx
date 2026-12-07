import Link from "next/link";
import { botaoPrincipal } from "@/components/estilos";
import { BuscaInteligente } from "@/components/BuscaInteligente";
import { quando } from "@/components/Experiencia";
import { Foto } from "@/components/Foto";
import { Icone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { catalogoDoDia } from "@/domain/catalogo";
import { listarExperiencias, noCatalogo } from "@/domain/experiencias";
import { OCASIOES } from "@/domain/filtros";
import { reais } from "@/domain/formatos";
import { janelaDeDatas } from "@/domain/horarios";
import { destaquesDoInicio, fotoDoRestaurante, imagemDaOcasiao, imagemDoAcervo } from "@/domain/imagens";
import { contarNaoLidas } from "@/domain/notificacoes";
import { comSessao } from "@/server/sessao";

const destaques = ["aroeira", "pitanga", "manaca"];

const atalhos = [
  { href: "/comer-fora/explorar", nome: "Reserva inteligente", texto: "Mesa, pratos e transporte.", icone: "agenda" },
  { href: "/comer-fora/experiencias", nome: "Experiências", texto: "Faça algo diferente.", icone: "balao" },
  { href: "/comer-fora/viagem", nome: "Estou viajando", texto: "Conheça novos sabores.", icone: "mala" },
  { href: "/comer-fora/radar", nome: "Radar", texto: "Avisos por perto (simulado).", icone: "pino" },
] as const;

export default async function InicioDoConsumidor() {
  const agora = new Date();
  const data = janelaDeDatas(agora)[0]!;
  const { catalogo, experiencias, naoLidas } = await comSessao(async (banco, sessao) => ({
    naoLidas: await contarNaoLidas(banco, sessao, "consumidor"),
    catalogo: await catalogoDoDia(banco, sessao, data, agora),
    experiencias: (await listarExperiencias(banco, sessao, agora)).filter((e) => noCatalogo(e, agora)),
  }));
  // As publicadas nesta sessão aparecem primeiro; depois, as mais próximas.
  const emDestaque = [...experiencias]
    .sort((a, b) => Number(b.origem === "partner") - Number(a.origem === "partner"))
    .slice(0, 4);
  const lista = destaques.flatMap((slug) => catalogo.find((i) => i.restaurante.slug === slug) ?? []);
  const { principal, viagem } = destaquesDoInicio;

  return (
    <main className="pb-6">
      <header className="px-5 pt-4">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Trocar de perfil" className="text-destaque">
            <Marca className="text-2xl" />
          </Link>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-sm font-semibold text-secundario">
              <span className="text-destaque">
                <Icone nome="pino" tamanho={18} />
              </span>
              São Paulo
            </span>
            <Link
              href="/comer-fora/notificacoes"
              aria-label={naoLidas > 0 ? `Notificações, ${naoLidas} nova(s)` : "Notificações"}
              className="relative flex size-11 items-center justify-center text-destaque"
            >
              <Icone nome="sino" />
              {naoLidas > 0 && (
                <span className="absolute right-1 top-1 flex min-w-5 items-center justify-center rounded-full bg-destaque px-1 text-[0.6875rem] font-bold text-white">
                  {naoLidas}
                </span>
              )}
            </Link>
          </span>
        </div>
        <div className="mt-3">
          <BuscaInteligente restaurantes={catalogo.map((i) => ({ slug: i.restaurante.slug, name: i.restaurante.name, neighborhood: i.restaurante.neighborhood }))} />
        </div>
      </header>

      <div className="px-5 pt-4">
        <Link href={principal.destino} className="block overflow-hidden rounded-2xl">
          <span className="relative block aspect-[2/1] bg-linha">
            <Foto src={principal.imagem.src} sizes="(min-width: 1024px) 632px, 100vw" prioridade />
          </span>
          <h1 className="fundo-marca px-4 py-3 text-xl font-extrabold leading-tight text-white">{principal.titulo}</h1>
        </Link>
      </div>

      <nav aria-label="Atalhos" className="grid grid-cols-2 gap-3 px-5 pt-4 sm:grid-cols-4">
        {atalhos.map((a) => (
          <Link key={a.nome} href={a.href} className="flex flex-col gap-1.5 rounded-2xl border border-linha bg-fundo p-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-rosa text-destaque">
              <Icone nome={a.icone} />
            </span>
            <span className="text-sm font-bold leading-tight">{a.nome}</span>
            <span className="text-xs leading-snug text-secundario">{a.texto}</span>
          </Link>
        ))}
      </nav>

      <section className="px-5 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Experiências para você</h2>
          <Link href="/comer-fora/experiencias" className="py-2 text-sm font-bold text-destaque">
            Ver todas
          </Link>
        </div>
        <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-4">
          {emDestaque.map((e) => (
            <li key={e.ref}>
              <Link href={`/comer-fora/experiencias/${e.ref}`} className="block">
                <span className="relative block aspect-[3/2] overflow-hidden rounded-2xl bg-linha">
                  <Foto src={imagemDoAcervo(e.imagem)} sizes="(min-width: 1024px) 310px, 50vw" />
                </span>
                <span className="mt-2 block text-sm font-bold leading-tight">{e.titulo}</span>
                <span className="mt-0.5 block text-xs text-secundario">
                  {reais(e.precoCents)} · {quando(e).split(" às ")[0]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Restaurantes em destaque</h2>
          <Link href="/comer-fora/explorar" className="py-2 text-sm font-bold text-destaque">
            Ver todos
          </Link>
        </div>
        <ul className="mt-1 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {lista.map(({ restaurante: r }, i) => (
            <li key={r.id} className={i === 2 ? "hidden lg:block" : ""}>
              <Link href={`/comer-fora/restaurantes/${r.slug}`} className="block">
                <span className="relative block aspect-square overflow-hidden rounded-2xl bg-linha">
                  <Foto src={fotoDoRestaurante(r)} sizes="(min-width: 1024px) 205px, 50vw" />
                </span>
                <span className="mt-2 block text-sm font-bold leading-tight">{r.name}</span>
                <span className="mt-0.5 block text-xs text-secundario">{reais(r.pricePerPersonCents)} por pessoa</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 pt-6">
        <h2 className="text-lg font-bold">Está viajando?</h2>
        <Link href={viagem.destino} className="mt-2 block">
          <span className="relative block aspect-[2/1] overflow-hidden rounded-2xl bg-linha">
            <Foto src={viagem.imagem.src} sizes="(min-width: 1024px) 632px, 100vw" />
          </span>
          <span className="mt-2 block font-bold">{viagem.titulo}</span>
        </Link>
      </section>

      <section className="px-5 pt-6">
        <h2 className="text-lg font-bold">Qual é a ocasião?</h2>
        <ul className="mt-3 flex justify-between gap-2">
          {Object.entries(OCASIOES).map(([chave, nome]) => (
            <li key={chave} className="flex-1">
              <Link href={`/comer-fora/explorar?ocasiao=${chave}`} className="flex flex-col items-center gap-2 text-center text-xs font-semibold">
                <span className="relative block size-16 overflow-hidden rounded-full shadow-[0_5px_16px_rgba(80,0,15,0.14)]">
                  <Foto src={imagemDaOcasiao[chave] ?? null} sizes="64px" />
                </span>
                {nome}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 pt-6">
        <div className="flex flex-col gap-3 rounded-2xl bg-rosa p-5">
          <h2 className="text-lg font-bold text-destaque-escuro">Não achou o que queria?</h2>
          <p className="text-sm">Conte o que gostaria de viver. O pedido entra na demanda do restaurante.</p>
          <Link href="/comer-fora/interesses/novo" className={botaoPrincipal}>
            Registrar interesse
          </Link>
          <Link href="/comer-fora/interesses" className="py-1 text-center text-sm font-bold text-destaque-escuro underline">
            Meus interesses
          </Link>
        </div>
      </section>
    </main>
  );
}
