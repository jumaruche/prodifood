import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "@/components/estilos";
import { AbasDeExplorar, CartaoDeExperiencia, OpcoesDeTema } from "@/components/Experiencia";
import { listarExperiencias, noCatalogo } from "@/domain/experiencias";
import { BAIRROS, opcoesDeOrcamento, type Parametros } from "@/domain/filtros";
import { filtrarExperiencias, lerFiltrosDeExperiencia } from "@/domain/filtrosDeExperiencia";
import { pessoas } from "@/domain/formatos";
import { dataLocal, MAX_PESSOAS, somarDias } from "@/domain/horarios";
import { experienciaCompativel, interesseVencido, listarInteresses } from "@/domain/interesses";
import { ATIVIDADES, PERIODOS } from "@/domain/vocabulario";
import { comSessao } from "@/server/sessao";

export default async function Experiencias({ searchParams }: { searchParams: Promise<Parametros> }) {
  const agora = new Date();
  const filtros = lerFiltrosDeExperiencia(await searchParams);
  const { catalogo, interesses } = await comSessao(async (banco, sessao) => ({
    catalogo: (await listarExperiencias(banco, sessao, agora)).filter((e) => noCatalogo(e, agora)),
    interesses: await listarInteresses(banco, sessao),
  }));
  const resultado = filtrarExperiencias(catalogo, filtros);
  const vigentes = interesses.filter((i) => !interesseVencido(i.desiredDate, agora));
  // Experiências publicadas na sessão que atendem a um interesse registrado vêm destacadas.
  const compativeis = new Set(
    resultado
      .filter(
        (e) =>
          e.origem === "partner" &&
          vigentes.some((i) =>
            experienciaCompativel(
              { atividade: i.activity, regiao: i.region, orcamentoCents: i.budgetCents, pessoas: i.people },
              { ...e, regiao: e.bairro, data: dataLocal(e.inicio) },
            ),
          ),
      )
      .map((e) => e.ref),
  );
  const ordenado = [...resultado].sort((a, b) => Number(compativeis.has(b.ref)) - Number(compativeis.has(a.ref)));

  const interesse = new URLSearchParams();
  if (filtros.tema && ATIVIDADES.includes(filtros.tema)) interesse.set("atividade", filtros.tema);
  if (filtros.bairro) interesse.set("regiao", filtros.bairro);
  if (filtros.orcamento) interesse.set("orcamento", String(filtros.orcamento));
  if (filtros.data) interesse.set("data", filtros.data);
  if (filtros.periodo) interesse.set("periodo", filtros.periodo);
  interesse.set("pessoas", String(filtros.pessoas));
  const registrar = `/comer-fora/interesses/novo?${interesse}`;
  const hoje = dataLocal(agora);

  return (
    <>
      <Cabecalho titulo="Explorar" voltar="/comer-fora" />
      <main className="flex flex-col gap-5 px-5 py-5">
        <AbasDeExplorar atual="experiencias" />
        <form key={JSON.stringify(filtros)} className="grid grid-cols-2 gap-3">
          <label className={`${rotulo} col-span-2`}>
            O que você quer viver
            <select name="tema" defaultValue={filtros.tema ?? ""} className={campo}>
              <option value="">Qualquer experiência</option>
              <OpcoesDeTema />
            </select>
          </label>
          <label className={rotulo}>
            Região
            <select name="bairro" defaultValue={filtros.bairro ?? ""} className={campo}>
              <option value="">Todas</option>
              {BAIRROS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Orçamento por pessoa
            <select name="orcamento" defaultValue={filtros.orcamento ?? ""} className={campo}>
              <option value="">Sem limite</option>
              {opcoesDeOrcamento(filtros.orcamento).map((v) => (
                <option key={v} value={v}>
                  Até R$ {v}
                </option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Data (opcional)
            <input type="date" name="data" min={hoje} max={somarDias(hoje, 60)} defaultValue={filtros.data ?? ""} className={campo} />
          </label>
          <label className={rotulo}>
            Período
            <select name="periodo" defaultValue={filtros.periodo ?? ""} className={campo}>
              <option value="">Qualquer</option>
              {Object.entries(PERIODOS).map(([v, nome]) => (
                <option key={v} value={v}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className={`${rotulo} col-span-2`}>
            Pessoas
            <select name="pessoas" defaultValue={filtros.pessoas} className={campo}>
              {Array.from({ length: MAX_PESSOAS }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {pessoas(i + 1)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${botaoPrincipal} col-span-2 cursor-pointer`}>
            Aplicar filtros
          </button>
        </form>

        <p role="status" className="text-sm text-secundario">
          {ordenado.length === 1 ? "1 experiência" : `${ordenado.length} experiências`} com vaga para{" "}
          {pessoas(filtros.pessoas)}.
        </p>

        {ordenado.length === 0 ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-rosa p-5">
            <h2 className="text-lg font-bold text-destaque-escuro">Ainda não há experiência assim.</h2>
            <p className="text-sm">
              Conte o que você gostaria de viver. O pedido entra na demanda que o restaurante enxerga.
            </p>
            <Link href={registrar} className={botaoPrincipal}>
              Registrar meu interesse
            </Link>
            <Link href="/comer-fora/experiencias" className={botaoSecundario}>
              Limpar filtros
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {ordenado.map((e) => (
              <li key={e.ref}>
                <CartaoDeExperiencia e={e} destaque={compativeis.has(e.ref) ? "Compatível com seu interesse" : undefined} />
              </li>
            ))}
          </ul>
        )}

        {ordenado.length > 0 && (
          <div className="flex flex-col gap-2 rounded-2xl bg-rosa p-4">
            <p className="text-sm font-bold text-destaque-escuro">Nenhuma é exatamente o que você quer?</p>
            <Link href={registrar} className={botaoSecundario}>
              Registrar meu interesse
            </Link>
          </div>
        )}
        <Link href="/comer-fora/interesses" className="py-2 text-center text-sm font-bold text-destaque underline">
          Ver meus interesses
        </Link>
      </main>
    </>
  );
}
