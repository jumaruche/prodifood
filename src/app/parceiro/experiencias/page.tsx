import Link from "next/link";
import { composicao, quando, SituacaoDaExperiencia } from "@/components/Experiencia";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import { SeletorDeCasa } from "@/components/parceiro/Navegacao";
import type { Experiencia } from "@/domain/experiencias";
import type { Parametros } from "@/domain/filtros";
import { diaCurto, horaCurta, reais } from "@/domain/formatos";
import { carregarPainel } from "@/domain/painel";
import { comSessao } from "@/server/sessao";

export default async function ExperienciasDoRestaurante({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { casa } = await searchParams;
  const p = await comSessao((banco, sessao) =>
    carregarPainel(banco, sessao, typeof casa === "string" ? casa : undefined, new Date()),
  );
  const r = p.restaurante;
  const registrados = (atividade: string) =>
    p.sinais.filter((s) => s.daSessao && s.regiao === r.neighborhood && s.atividade === atividade).length;
  const origemDa = (e: Experiencia) => {
    if (e.origem === "catalog") return "Experiência inicial do catálogo, não veio de demanda desta sessão.";
    const n = registrados(e.atividade);
    return n === 0
      ? "Publicada a partir de interesses sintéticos iniciais."
      : `Publicada a partir da demanda: ${n} ${n === 1 ? "interesse registrado" : "interesses registrados"} nesta sessão na atividade.`;
  };

  const bloco = (titulo: string, lista: Experiencia[], vazio: React.ReactNode) => (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-extrabold">{titulo}</h2>
      {lista.length === 0 ? (
        vazio
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {lista.map((e) => (
            <li key={e.ref} className={`${cartao} flex flex-col gap-2`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold">{e.titulo}</h3>
                  <p className="text-sm text-secundario">{quando(e)}</p>
                </div>
                <SituacaoDaExperiencia situacao={e.situacao} />
              </div>
              <p className="text-sm">
                {e.participantes} participantes de {e.capacidade} · mínimo {e.minimo} · {reais(e.precoCents)} · {e.produtor}
              </p>
              <p className="text-xs text-secundario">
                {composicao(e)}. {origemDa(e)}
              </p>
              {e.situacao === "pending" && (
                <p className="text-xs text-secundario">
                  Prazo: {diaCurto(e.prazo)} às {horaCurta(e.prazo)}
                </p>
              )}
              {e.alerta && (
                <p className="rounded-lg bg-atencao-fundo p-2 text-xs font-bold text-atencao">Abaixo do mínimo depois do prazo</p>
              )}
              <Link href={`/parceiro/experiencias/${e.ref}?casa=${r.slug}`} className={`${botaoCompactoSecundario} w-fit`}>
                Gerenciar
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo texto="Experiências" apoio="Depois de publicar não há edição nesta versão." />
        <SeletorDeCasa casas={p.restaurantes} atual={r.slug} />
      </div>
      {bloco(
        "Publicadas nesta sessão",
        p.experiencias.filter((e) => e.origem === "partner"),
        <div className={`${cartao} flex flex-col items-start gap-3`}>
          <p className="text-sm">Nenhuma experiência publicada por {r.name}.</p>
          <Link href={`/parceiro/oportunidades?casa=${r.slug}`} className={botaoCompacto}>
            Ver oportunidades
          </Link>
        </div>,
      )}
      {bloco(
        "Catálogo demonstrativo inicial",
        p.experiencias.filter((e) => e.origem === "catalog"),
        <p className="text-sm text-secundario">Este restaurante não tem experiências iniciais.</p>,
      )}
    </>
  );
}
