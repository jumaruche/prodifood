import Link from "next/link";
import { redirect } from "next/navigation";
import { Foto } from "@/components/Foto";
import { botaoCompacto, botaoCompactoSecundario, cartao, Titulo } from "@/components/parceiro/Blocos";
import type { Parametros } from "@/domain/filtros";
import { diaDaData, hora, reais } from "@/domain/formatos";
import { diaDaSemana, ehData } from "@/domain/horarios";
import { imagemDoAcervo } from "@/domain/imagens";
import { janelaPorInicio } from "@/domain/janelas";
import { carregarPainel } from "@/domain/painel";
import { combinarProdutores, type SituacaoDoProdutor } from "@/domain/produtores";
import { alimentacaoSugerida, TAXA_HIPOTETICA_BPS } from "@/domain/propostas";
import { comSessao } from "@/server/sessao";

const selos: Record<SituacaoDoProdutor, [string, string]> = {
  compativel: ["Compatível · fornece os materiais", "bg-sucesso-fundo text-sucesso"],
  ressalva: ["Compatível com ressalva", "bg-atencao-fundo text-atencao"],
  rejeitado: ["Rejeitado", "bg-rosa text-destaque-escuro"],
};
const motivos = { regiao: "região", disponibilidade: "disponibilidade", capacidade: "capacidade", contribuicao: "contribuição", indisponivel: "indisponível" };

export default async function Produtores({ searchParams }: { searchParams: Promise<Parametros> }) {
  const q = await searchParams;
  const um = (n: string) => (typeof q[n] === "string" ? (q[n] as string) : "");
  const p = await comSessao((banco, sessao) => carregarPainel(banco, sessao, um("casa"), new Date()));
  const r = p.restaurante;
  const demanda = p.demanda.atividades.find((d) => d.atividade === um("atividade"));
  const janela = janelaPorInicio(um("janela"));
  const data = um("data");
  if (!demanda || !janela || !ehData(data)) redirect(`/parceiro/oportunidades?casa=${r.slug}`);

  const { disponibilidade, produtoresOcupados } = p.janelaEm(data, janela);
  const avaliacoes = combinarProdutores(p.produtores, {
    atividade: demanda.atividade,
    regiao: r.neighborhood,
    diaSemana: diaDaSemana(data),
    periodo: janela.periodo,
    precoCents: demanda.medianaCents,
    alimentacaoCents: alimentacaoSugerida(demanda.categoria),
    taxaBps: TAXA_HIPOTETICA_BPS,
  });
  const somenteFornece = um("todos") !== "1";
  const visiveis = avaliacoes.filter((a) => !(somenteFornece && a.situacao === "ressalva"));
  const ocultos = avaliacoes.length - visiveis.length;
  const base = new URLSearchParams({ casa: r.slug, atividade: demanda.atividade, data, janela: janela.inicio });

  return (
    <>
      <Titulo
        texto={`Produtores · ${demanda.atividade}`}
        apoio={`${r.name} · ${diaDaData(data)}, ${hora(janela.inicio)} às ${hora(janela.fim)} · ${disponibilidade.livres} vagas livres · preço de referência ${reais(demanda.medianaCents)} (mediana dos orçamentos)`}
      />
      <div className="flex flex-wrap gap-2">
        <Link href={`/parceiro/produtores?${base}${somenteFornece ? "&todos=1" : ""}`} className={botaoCompactoSecundario}>
          {somenteFornece ? "Mostrar também quem não fornece materiais" : "Mostrar somente quem fornece materiais"}
        </Link>
        {ocultos > 0 && <span className="self-center text-xs text-secundario">{ocultos} oculto(s) pelo filtro</span>}
      </div>
      {avaliacoes.length === 0 && <p className={cartao}>Nenhum produtor cadastrado oferece esta atividade.</p>}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visiveis.map((a) => {
          const ocupado = produtoresOcupados.has(a.produtor.id);
          const [rotulo, cor] = ocupado ? ["Rejeitado: já tem evento no horário", selos.rejeitado[1]] : selos[a.situacao];
          const proposta = new URLSearchParams(base);
          proposta.set("produtor", a.produtor.slug);
          return (
            <article key={a.produtor.id} className={`${cartao} flex flex-col gap-3`}>
              <div className="flex items-center gap-3">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-linha">
                  <Foto src={imagemDoAcervo(a.produtor.photo)} sizes="64px" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold leading-tight">{a.produtor.name}</h2>
                  <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-bold ${cor}`}>
                    {rotulo}
                    {!ocupado && a.motivo ? `: ${motivos[a.motivo]}` : ""}
                  </span>
                </div>
              </div>
              <ul className="flex flex-col gap-1 text-sm">
                {a.regras.map((regra) => (
                  <li key={regra.texto} className="flex gap-2">
                    <span aria-hidden="true" className={`font-extrabold ${regra.ok ? "text-sucesso" : "text-destaque"}`}>
                      {regra.ok ? "✓" : "✕"}
                    </span>
                    <span>
                      <span className="sr-only">{regra.ok ? "Atende: " : "Não atende: "}</span>
                      {regra.texto}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-sm font-bold">
                Cachê {reais(a.produtor.feeCents)} · complexidade para a casa: {a.produtor.suppliesMaterials ? "baixa" : "alta"}
              </p>
              {a.situacao !== "rejeitado" && !ocupado && (
                <Link href={`/parceiro/proposta?${proposta}`} className={`${botaoCompacto} mt-auto`}>
                  Gerar proposta por modelo
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
