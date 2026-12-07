import { BotaoEnvio } from "@/components/BotaoEnvio";
import { botaoCompactoSecundario } from "@/components/parceiro/Blocos";
import { carregarExemplo } from "@/server/acoes-orquestracao";

// Só para a demonstração: cria um produtor fictício com convites, propostas, evento e agenda nesta sessão.
export function BotaoDeExemplo() {
  return (
    <form action={carregarExemplo} className="flex flex-col gap-1">
      <BotaoEnvio className={`${botaoCompactoSecundario} w-fit`} enviando="Carregando exemplo…">
        Ver com dados de exemplo
      </BotaoEnvio>
      <span className="text-xs text-secundario">Cria um produtor fictício só nesta sessão, com oportunidades, propostas, evento e agenda.</span>
    </form>
  );
}
