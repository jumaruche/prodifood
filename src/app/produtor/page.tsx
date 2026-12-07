import Link from "next/link";
import { botaoCompacto, botaoCompactoSecundario, cartao, Indicador, Titulo } from "@/components/parceiro/Blocos";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { BotaoDeExemplo } from "@/components/produtor/BotaoDeExemplo";
import { carregarAreaDoProdutor, faixaDeRemuneracao } from "@/domain/areaDoProdutor";
import { reais } from "@/domain/formatos";
import { rodarDeteccao } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

export default async function VisaoGeral({ searchParams }: { searchParams: Promise<{ radar?: string; exemplo?: string }> }) {
  const { radar, exemplo } = await searchParams;
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  if (!area.produtor)
    return (
      <>
        <Titulo texto="Receba oportunidades de restaurantes" apoio="Cadastre o seu perfil de produtor de experiências. Dados sintéticos: nada aqui é contrato nem pagamento." />
        <div className={`${cartao} flex flex-col gap-3`}>
          <p className="text-sm">
            Com o perfil pronto, o sistema compara a demanda de consumidores da região e as janelas ociosas dos restaurantes com a sua
            agenda, e envia convites quando há compatibilidade.
          </p>
          <div className="flex flex-wrap items-start gap-4">
            <Link href="/produtor/perfil" className={`${botaoCompacto} w-fit`}>
              Cadastrar meu perfil
            </Link>
            <BotaoDeExemplo />
          </div>
          {exemplo === "erro" && (
            <p role="alert" className="rounded-xl bg-rosa p-3 text-sm font-semibold text-destaque-escuro">
              Não foi possível carregar o exemplo agora. Tente de novo.
            </p>
          )}
        </div>
      </>
    );
  const novos = area.convites.filter((c) => c.status === "enviado" || c.status === "visto");
  const aguardando = area.propostas.filter((p) => ["aguardando_restaurante", "aguardando_produtor", "reaprovacao_do_produtor", "bloqueada"].includes(p.status));
  const publicadas = area.propostas.filter((p) => p.status === "publicada");
  const ganho = publicadas.reduce((s, p) => s + faixaDeRemuneracao(p.terms).minima, 0);
  return (
    <>
      <Titulo texto={`Olá, ${area.produtor.name}`} apoio="Convites, propostas e eventos que dependem de você, em um só lugar." />
      {exemplo === "1" && (
        <p role="status" className="rounded-xl bg-sucesso-fundo p-3 text-sm font-semibold text-sucesso">
          Produtor de exemplo carregado: veja Oportunidades, Aguardando aprovação, Eventos e Agenda.
        </p>
      )}
      {radar !== undefined && (
        <p role="status" className="rounded-xl bg-sucesso-fundo p-3 text-sm font-semibold text-sucesso">
          {Number(radar) > 0 ? `${radar} novo(s) convite(s) encontrado(s).` : "Nenhuma oportunidade nova agora. O sistema procura de novo quando há interesse novo ou mudança no seu perfil."}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador nome="Oportunidades novas" valor={novos.length} nota="aguardando sua resposta" />
        <Indicador nome="Em andamento" valor={aguardando.length} nota="propostas até a confirmação" />
        <Indicador nome="Eventos publicados" valor={publicadas.length} nota="confirmados por todos" />
        <Indicador nome="Ganho estimado" valor={<span className="text-2xl">{reais(ganho)}</span>} nota="no mínimo de participantes, simulado" />
      </div>
      {!area.produtor.acceptsProposals && (
        <p className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
          Você está com “receber propostas” desligado: nenhum convite novo chega. Ligue em Meu perfil.
        </p>
      )}
      <div className={`${cartao} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Procurar oportunidades agora</h2>
        <p className="text-sm text-secundario">
          A busca é por regras (demanda da região, janelas ociosas, sua agenda) e roda sozinha quando um consumidor registra interesse ou você
          muda o perfil. Este botão a executa quando você quiser.
        </p>
        <form action={rodarDeteccao} className="flex flex-wrap gap-2">
          <input type="hidden" name="volta" value="produtor" />
          <BotaoEnvio className={botaoCompacto} enviando="Procurando…">
            Rodar busca de oportunidades
          </BotaoEnvio>
          <Link href="/produtor/convites" className={botaoCompactoSecundario}>
            Ver oportunidades
          </Link>
        </form>
      </div>
    </>
  );
}
