import Link from "next/link";
import { diaDaData, hora, reais } from "@/domain/formatos";
import { ehOciosa, JANELAS, ocupacaoHabitual } from "@/domain/janelas";
import type { EmCartaz, Oportunidade, Viabilidade } from "@/domain/propostas";
import { gerarPropostaPorModelo } from "@/domain/propostas";
import { DIAS_DA_SEMANA, PERIODOS } from "@/domain/vocabulario";

export const cartao = "rounded-2xl border border-linha bg-white p-5";
export const botaoCompacto =
  "fundo-marca inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-bold text-white";
export const botaoCompactoSecundario =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-linha bg-white px-5 text-sm font-bold text-destaque";

export function Titulo({ texto, apoio }: { texto: string; apoio?: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold">{texto}</h1>
      {apoio && <p className="mt-1 text-sm text-secundario">{apoio}</p>}
    </div>
  );
}

export function Indicador({ nome, valor, nota }: { nome: string; valor: React.ReactNode; nota: string }) {
  return (
    <div className={cartao}>
      <p className="text-xs font-bold text-secundario">{nome}</p>
      <p className="mt-1 text-3xl font-extrabold">{valor}</p>
      <p className="mt-1 text-xs text-secundario">{nota}</p>
    </div>
  );
}

// Escala sequencial de um único tom; o número aparece em todas as células.
const tom = (v: number) =>
  v < 30 ? "bg-[#fdebee]" : v < 50 ? "bg-[#f9cdd3]" : v <= 60 ? "bg-[#f2a7b1]" : v <= 80 ? "bg-[#c0283e] text-white" : "bg-[#7c0014] text-white";
const COLUNAS = [1, 2, 3, 4, 5, 6, 0];

export function MapaDeOcupacao({ slug }: { slug: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[34rem] table-fixed border-separate border-spacing-1 text-center text-xs">
        <caption className="pb-2 text-left text-xs text-secundario">
          Ocupação habitual ilustrativa (%). Borda tracejada: janela ociosa, com pelo menos 40% de vagas livres
          (hipótese sem validação). A disponibilidade de cada data é conferida na publicação.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-20 text-left font-bold text-secundario">
              Horário
            </th>
            {COLUNAS.map((d) => (
              <th key={d} scope="col" className="font-bold capitalize text-secundario">
                {DIAS_DA_SEMANA[d]!.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {JANELAS.map((j) => (
            <tr key={j.inicio}>
              <th scope="row" className="text-left font-bold text-secundario">
                {hora(j.inicio)}
              </th>
              {COLUNAS.map((d) => {
                const v = ocupacaoHabitual(slug, d, j.inicio);
                return (
                  <td key={d} className={`h-11 rounded-lg font-bold ${tom(v)} ${ehOciosa(v) ? "outline-2 -outline-offset-3 outline-dashed outline-texto/60" : ""}`}>
                    {v}
                    {ehOciosa(v) && <span className="sr-only"> ociosa</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const viabilidades: Record<Viabilidade, [string, string]> = {
  viavel: ["Viável no cenário sugerido", "bg-sucesso-fundo text-sucesso"],
  apertada: ["Margem apertada", "bg-atencao-fundo text-atencao"],
  inviavel: ["Inviável nos valores sugeridos", "bg-rosa text-destaque-escuro"],
  sem_produtor: ["Sem produtor compatível", "bg-rosa text-destaque-escuro"],
  produtor_ocupado: ["Produtor compatível ocupado nas próximas semanas", "bg-rosa text-destaque-escuro"],
  sem_espaco: ["Sem vagas na data sugerida", "bg-rosa text-destaque-escuro"],
  em_cartaz: ["Já em cartaz", "bg-[#e5eefb] text-[#1d4f91]"],
};

const quandoEmCartaz = (c: EmCartaz) => `${diaDaData(c.data)}, ${hora(c.janela.inicio)}`;
const quemOferta = (c: EmCartaz) =>
  c.origem === "partner" ? "Publicada por esta casa" : "Experiência inicial do catálogo";

export const parametrosDaOportunidade = (casa: string, o: Oportunidade) =>
  new URLSearchParams({ casa, atividade: o.demanda.atividade, data: o.sugestao.data, janela: o.sugestao.janela.inicio });

export function CartaoDeOportunidade({
  casa,
  o,
}: {
  casa: { slug: string; name: string; neighborhood: string };
  o: Oportunidade;
}) {
  const titulo = o.escolhido ? gerarPropostaPorModelo(casa, o, o.escolhido.produtor).titulo : o.demanda.atividade;
  const [rotulo, cor] = viabilidades[o.viabilidade];
  const base = parametrosDaOportunidade(casa.slug, o);
  const compativeis = o.produtores.filter((p) => p.situacao !== "rejeitado").length;
  const comProduto = new URLSearchParams(base);
  if (o.escolhido) comProduto.set("produtor", o.escolhido.produtor.slug);
  const atual = o.emCartaz[0];
  if (o.viabilidade === "em_cartaz" && atual)
    return (
      <article className={`${cartao} flex flex-col gap-3`}>
        <div>
          <h3 className="text-lg font-extrabold">{atual.titulo}</h3>
          <p className="text-sm text-secundario">
            {quemOferta(atual)} · {quandoEmCartaz(atual)}
          </p>
        </div>
        <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${cor}`}>{rotulo}</span>
        <p className="text-sm">
          {o.demanda.interesses === 1 ? "O interesse" : `Os ${o.demanda.interesses} interesses`} em {o.demanda.atividade} {o.demanda.interesses === 1 ? "continua" : "continuam"} no radar. Nenhum outro horário ocioso
          tem interesse ainda sem oferta.
        </p>
        <Link
          href={`/parceiro/experiencias/${atual.ref}?casa=${casa.slug}`}
          className={`${botaoCompactoSecundario} mt-auto w-fit`}
        >
          Abrir experiência
        </Link>
      </article>
    );
  return (
    <article className={`${cartao} flex flex-col gap-3`}>
      <div>
        <h3 className="text-lg font-extrabold">{titulo}</h3>
        <p className="text-sm text-secundario">
          {diaDaData(o.sugestao.data)} · {hora(o.sugestao.janela.inicio)} às {hora(o.sugestao.janela.fim)} ·{" "}
          {PERIODOS[o.sugestao.janela.periodo].toLowerCase()}
        </p>
      </div>
      <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${cor}`}>
        {rotulo}
        {o.minimo !== null && o.viabilidade !== "inviavel" ? ` · mínimo ${o.minimo}` : ""}
      </span>
      {atual && (
        <p className="rounded-xl bg-[#e5eefb] p-3 text-xs font-semibold text-[#1d4f91]">
          Outro horário: “{atual.titulo}” já está em cartaz ({quandoEmCartaz(atual)}). Esta sugestão considera os{" "}
          {o.semOferta} interesses de horários ainda sem oferta.
        </p>
      )}
      <ul className="flex flex-col gap-1 text-sm">
        <li>
          <strong>{o.sugestao.ocupacao}%</strong> de ocupação habitual na janela
        </li>
        <li>
          {o.sugestao.interessesNaJanela} de {atual ? o.semOferta : o.demanda.interesses} interesses
          {atual ? " sem oferta" : ""} cabem na janela
          {o.demanda.novos > 0 && ` (${o.demanda.novos} ${o.demanda.novos === 1 ? "registrado" : "registrados"} nesta sessão na atividade)`}
        </li>
        <li>{o.disponibilidade.livres} vagas livres na data durante toda a duração</li>
        <li>
          {compativeis} de {o.produtores.length} produtores compatíveis · mediana {reais(o.demanda.medianaCents)}
        </li>
      </ul>
      <div className="mt-auto flex flex-wrap gap-2">
        {o.escolhido && o.disponibilidade.livres > 0 && (
          <Link href={`/parceiro/proposta?${comProduto}`} className={botaoCompacto}>
            Analisar proposta
          </Link>
        )}
        <Link href={`/parceiro/produtores?${base}`} className={botaoCompactoSecundario}>
          Ver produtores
        </Link>
      </div>
    </article>
  );
}
