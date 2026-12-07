import Link from "next/link";
import { diaDaData, hora } from "@/domain/formatos";
import { ehOciosa, JANELAS, ocupacaoHabitual } from "@/domain/janelas";
import type { Oportunidade } from "@/domain/propostas";
import { gerarPropostaPorModelo } from "@/domain/propostas";
import { DIAS_DA_SEMANA } from "@/domain/vocabulario";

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

export const parametrosDaOportunidade = (casa: string, o: Oportunidade) =>
  new URLSearchParams({ casa, atividade: o.demanda.atividade, data: o.sugestao.data, janela: o.sugestao.janela.inicio });

// Para o parceiro só interessa o que dá para publicar: cenário viável, com produtor e vagas.
export const oportunidadesViaveis = (os: Oportunidade[]) =>
  os.filter((o) => o.viabilidade === "viavel" && o.escolhido !== null && o.disponibilidade.livres > 0);

export function CartaoDeOportunidade({
  casa,
  o,
}: {
  casa: { slug: string; name: string; neighborhood: string };
  o: Oportunidade;
}) {
  if (!o.escolhido) return null;
  const titulo = gerarPropostaPorModelo(casa, o, o.escolhido.produtor).titulo;
  const interessados = o.sugestao.interessesNaJanela;
  const comProdutor = new URLSearchParams(parametrosDaOportunidade(casa.slug, o));
  comProdutor.set("produtor", o.escolhido.produtor.slug);
  return (
    <article className={`${cartao} flex flex-col gap-3`}>
      <div>
        <h3 className="text-lg font-extrabold">{titulo}</h3>
        <p className="text-sm text-secundario">
          {diaDaData(o.sugestao.data)} · {hora(o.sugestao.janela.inicio)} às {hora(o.sugestao.janela.fim)}
        </p>
      </div>
      <ul className="flex flex-col gap-1 text-sm">
        <li>
          <strong>{interessados}</strong> {interessados === 1 ? "pessoa quer" : "pessoas querem"} {o.demanda.atividade.toLowerCase()} nesse horário
        </li>
        <li>
          Com <strong>{o.escolhido.produtor.name}</strong>
        </li>
      </ul>
      <Link href={`/parceiro/proposta?${comProdutor}`} className={`${botaoCompacto} mt-auto w-fit`}>
        Ver proposta
      </Link>
    </article>
  );
}
