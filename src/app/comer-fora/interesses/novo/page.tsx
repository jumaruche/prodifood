import Link from "next/link";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoPrincipal, botaoSecundario, campo, rotulo } from "@/components/estilos";
import { BAIRROS, ehOrcamento, opcoesDeOrcamento, type Parametros } from "@/domain/filtros";
import { pessoas } from "@/domain/formatos";
import { dataLocal, ehData, MAX_PESSOAS, somarDias } from "@/domain/horarios";
import { DIAS_PARA_INTERESSE } from "@/domain/interesses";
import { ATIVIDADES, CATEGORIAS, ehPeriodo, PERIODOS } from "@/domain/vocabulario";
import { enviarInteresse } from "@/server/acoes-experiencias";
import { comSessao } from "@/server/sessao";

const mensagens: Record<string, string> = {
  dados_invalidos: "Escolha atividade, região, orçamento, período e quantidade de pessoas.",
  data_invalida: `Escolha uma data entre hoje e os próximos ${DIAS_PARA_INTERESSE} dias.`,
  sem_confirmacao: "Marque a confirmação para registrar o interesse.",
};

export default async function NovoInteresse({ searchParams }: { searchParams: Promise<Parametros> }) {
  // Exige sessão válida antes de mostrar o formulário.
  await comSessao(async () => null);
  const p = await searchParams;
  const um = (nome: string) => (typeof p[nome] === "string" ? (p[nome] as string) : "");
  const hoje = dataLocal(new Date());
  const erro = mensagens[um("erro")];

  return (
    <>
      <Cabecalho titulo="Registrar interesse" voltar="/comer-fora/experiencias" />
      <main className="flex flex-col gap-4 px-5 py-5">
        <p className="text-sm">
          Conte o que você gostaria de viver. O interesse entra na demanda que o restaurante vê nesta sessão. Não é
          reserva nem compromisso de compra.
        </p>
        {erro && (
          <p role="alert" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
            {erro}
          </p>
        )}
        <form action={enviarInteresse} className="grid grid-cols-2 gap-3">
          <label className={`${rotulo} col-span-2`}>
            Atividade
            <select name="atividade" required defaultValue={ATIVIDADES.includes(um("atividade")) ? um("atividade") : ""} className={campo}>
              <option value="" disabled>
                Escolha
              </option>
              {Object.entries(CATEGORIAS).map(([categoria, atividades]) => (
                <optgroup key={categoria} label={categoria}>
                  {atividades.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Região
            <select name="regiao" required defaultValue={BAIRROS.includes(um("regiao")) ? um("regiao") : ""} className={campo}>
              <option value="" disabled>
                Escolha
              </option>
              {BAIRROS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Orçamento por pessoa
            <select name="orcamento" defaultValue={ehOrcamento(Number(um("orcamento"))) ? um("orcamento") : "130"} className={campo}>
              {opcoesDeOrcamento(Number(um("orcamento"))).map((v) => (
                <option key={v} value={v}>
                  Até R$ {v}
                </option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Data desejada
            <input
              type="date"
              name="data"
              required
              min={hoje}
              max={somarDias(hoje, DIAS_PARA_INTERESSE)}
              defaultValue={ehData(um("data")) ? um("data") : somarDias(hoje, 10)}
              className={campo}
            />
          </label>
          <label className={rotulo}>
            Período
            <select name="periodo" defaultValue={ehPeriodo(um("periodo")) ? um("periodo") : "tarde"} className={campo}>
              {Object.entries(PERIODOS).map(([v, nome]) => (
                <option key={v} value={v}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className={`${rotulo} col-span-2`}>
            Pessoas
            <select name="pessoas" defaultValue={um("pessoas") || "2"} className={campo}>
              {Array.from({ length: MAX_PESSOAS }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {pessoas(i + 1)}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 flex items-start gap-3 rounded-2xl border border-linha p-4 text-sm">
            <input type="checkbox" name="confirmado" value="sim" required className="mt-0.5 size-5 accent-destaque" />
            Quero registrar este interesse para que o restaurante possa vê-lo de forma agregada.
          </label>
          <div className="col-span-2 flex flex-col gap-3">
            <BotaoEnvio className={`${botaoPrincipal} cursor-pointer`} enviando="Registrando…">
              Registrar interesse
            </BotaoEnvio>
            <Link href="/comer-fora/interesses" className={botaoSecundario}>
              Ver meus interesses
            </Link>
          </div>
        </form>
      </main>
    </>
  );
}
