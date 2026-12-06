import Link from "next/link";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "@/components/estilos";
import { BAIRROS } from "@/domain/filtros";
import { diaDaData } from "@/domain/formatos";
import { HORAS_SIMULADAS, lerRadar, MAX_AVISOS_POR_DIA, NOMES_DAS_MODALIDADES, RAIO_EM_KM, rodarRadar, diaSimulado } from "@/domain/radar";
import { ajustarRadar, simularChegada } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

const SITUACOES = {
  enviada: ["Aviso enviado", "bg-sucesso-fundo text-sucesso"],
  ja_enviada: ["Já avisado hoje", "bg-[#efecee] text-texto"],
  limite_diario: ["Fora do limite do dia", "bg-atencao-fundo text-atencao"],
} as const;

export default async function Radar({ searchParams }: { searchParams: Promise<{ resultado?: string; novas?: string; erro?: string }> }) {
  const { resultado, novas, erro } = await searchParams;
  const agora = new Date();
  const { cfg, rodada } = await comSessao(async (banco, sessao) => {
    const cfg = await lerRadar(banco, sessao);
    // A simulação já rodou na ação; aqui só se descreve o que ela enviou (modo leitura, sem criar avisos).
    return { cfg, rodada: resultado ? await rodarRadar(banco, sessao, agora, { leitura: true, novas: (novas ?? "").split(",").filter((m) => m in NOMES_DAS_MODALIDADES) }) : null };
  });
  return (
    <>
      <Cabecalho titulo="Radar Comer Fora" voltar="/comer-fora" />
      <main className="flex flex-col gap-4 px-5 py-4">
        <p role="note" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
          Simulação. Não usamos a sua localização real, não há notificação push nem processo em segundo plano. Você escolhe o bairro e o horário e vê o que o radar avisaria.
        </p>
        {erro && <p role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">Escolha um bairro e um horário da lista.</p>}
        <form action={ajustarRadar} className="flex flex-col gap-3 rounded-2xl border border-linha bg-fundo p-4">
          <h1 className="text-lg font-extrabold">Seu radar</h1>
          <label className={rotulo}>
            Estado
            <select name="ligado" defaultValue={cfg.ligado ? "sim" : "nao"} className={campo}>
              <option value="sim">Ligado</option>
              <option value="nao">Desligado</option>
            </select>
          </label>
          <label className={rotulo}>
            Onde você está (simulado)
            <select name="regiao" defaultValue={cfg.regiao} className={campo}>
              {BAIRROS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Que horas são (simulado, amanhã)
            <select name="hora" defaultValue={cfg.hora} className={campo}>
              {HORAS_SIMULADAS.map((h) => (
                <option key={h.valor} value={h.valor}>
                  {h.nome} · {h.valor.replace(":", "h")}
                </option>
              ))}
            </select>
          </label>
          <BotaoEnvio className={botaoSecundario}>Salvar ajustes</BotaoEnvio>
        </form>
        <form action={simularChegada} className="flex flex-col gap-2">
          <input type="hidden" name="regiao" value={cfg.regiao} />
          <input type="hidden" name="hora" value={cfg.hora} />
          <input type="hidden" name="ligado" value={cfg.ligado ? "sim" : "nao"} />
          <BotaoEnvio className={botaoPrincipal} enviando="Procurando…">
            Simular chegada em {cfg.regiao}
          </BotaoEnvio>
          <p className="text-xs text-secundario">
            Considera restaurantes a até {RAIO_EM_KM} km (distância estimada entre bairros), no máximo {MAX_AVISOS_POR_DIA} avisos por dia simulado e um aviso por alvo.
          </p>
        </form>
        {rodada?.estado === "desligado" && (
          <p role="status" className="rounded-2xl border border-linha p-4 text-sm">O radar está desligado. Ligue-o e simule de novo.</p>
        )}
        {rodada?.estado === "ok" && (
          <section aria-label="Resultado da simulação" className="flex flex-col gap-2">
            <h2 className="text-lg font-extrabold">
              {diaDaData(rodada.dia)}, {rodada.hora.replace(":", "h")} · {rodada.regiao}
            </h2>
            <p className="text-sm text-secundario">
              {rodada.enviadasHoje} de {rodada.limite} avisos do dia usados.
            </p>
            {rodada.avisos.length === 0 && (
              <p className="rounded-2xl border border-linha p-4 text-sm">Nada compatível por perto neste momento. O radar não inventa sugestões: sem oferta real, sem aviso.</p>
            )}
            {rodada.avisos.map((a) => (
              <article key={a.modalidade + a.link} className="flex flex-col gap-1 rounded-2xl border border-linha bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{a.titulo}</h3>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${SITUACOES[a.situacao][1]}`}>{SITUACOES[a.situacao][0]}</span>
                </div>
                <p className="text-sm">{a.texto}</p>
                <Link href={a.link} className="w-fit py-2 text-sm font-bold text-destaque">
                  Abrir
                </Link>
              </article>
            ))}
            <Link href="/comer-fora/notificacoes" className="w-fit py-2 text-sm font-bold text-destaque">
              Ver notificações
            </Link>
          </section>
        )}
        <p className="text-xs text-secundario">Dia simulado: {diaDaData(diaSimulado(agora))}.</p>
      </main>
    </>
  );
}
