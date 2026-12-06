// Mensagens de retorno das telas de propostas recebidas. Texto fixo escolhido por código; a URL nunca é exibida.
const AVISOS: Record<string, [string, "ok" | "atencao"]> = {
  aguardando_produtor: ["Proposta aprovada. Agora falta a confirmação definitiva do produtor; só então a experiência é publicada.", "ok"],
  reaprovacao_do_produtor: ["Termos alterados. Como mudam o que o produtor aceitou, ele precisa aprovar de novo antes da publicação.", "ok"],
  recusada_pelo_restaurante: ["Proposta recusada. O produtor foi dispensado e o sistema pode convidar outro.", "ok"],
  publicada: ["Experiência publicada. Ela já aparece para os consumidores.", "ok"],
  simulado: ["Resposta do produtor simulada (produtor da base sintética). A proposta abaixo aguarda a sua análise.", "ok"],
  ajuste_decidido: ["Decisão sobre o pedido de ajuste registrada.", "ok"],
  bloqueada: ["A publicação foi bloqueada na revalidação (capacidade, agenda ou finanças mudaram). Veja o motivo na proposta.", "atencao"],
  estado_invalido: ["Esta proposta já não aceita essa ação.", "atencao"],
  ja_respondido: ["Este convite já foi respondido.", "atencao"],
  inviavel: ["Os valores informados não fecham: o mínimo não cobre o custo, passa da capacidade do produtor ou das vagas livres.", "atencao"],
  dados_invalidos: ["Valores inválidos. Confira os campos.", "atencao"],
  termos_mudaram: ["Os termos mudaram. Recarregue e revise antes de confirmar.", "atencao"],
  nao_encontrada: ["Proposta não encontrada nesta sessão.", "atencao"],
  nao_encontrado: ["Convite não encontrado nesta sessão.", "atencao"],
  sem_permissao: ["Ação não permitida.", "atencao"],
  expirado: ["O convite expirou (validade de 48 horas simuladas).", "atencao"],
  recusado: ["O produtor recusou.", "atencao"],
};
const IA: Record<string, [string, "ok" | "atencao"]> = {
  gerada: ["Texto elaborado por IA a partir dos termos já calculados. Revise antes de aprovar.", "ok"],
  reaproveitada: ["Texto da IA reaproveitado: os termos não mudaram, então nenhuma chamada nova foi feita.", "ok"],
  desabilitada: ["A IA está indisponível agora. Mantivemos o texto por regras.", "atencao"],
  tempo_esgotado: ["A IA demorou demais. Mantivemos o texto por regras. Tente de novo.", "atencao"],
  falha_api: ["A IA falhou. Mantivemos o texto por regras. Tente de novo em instantes.", "atencao"],
  recusada: ["A IA recusou o pedido. Mantivemos o texto por regras.", "atencao"],
  truncada: ["A resposta da IA veio incompleta e foi descartada. Mantivemos o texto por regras.", "atencao"],
  limite_da_sessao: ["Limite de textos por IA desta sessão atingido. Mantivemos o texto por regras.", "atencao"],
  limite_de_gasto: ["Limite de gasto da demonstração atingido. Mantivemos o texto por regras.", "atencao"],
  nao_aplicavel: ["Esta proposta já não aceita novo texto.", "atencao"],
};

export function AvisoDePropostas({ aviso, ia, radar }: { aviso?: string; ia?: string; radar?: string }) {
  const itens: { texto: string; tom: string }[] = [];
  const a = aviso ? AVISOS[aviso] : undefined;
  if (a) itens.push({ texto: a[0], tom: a[1] });
  const i = ia ? (IA[ia] ?? ["A IA não pôde escrever agora. Mantivemos o texto por regras.", "atencao" as const]) : undefined;
  if (i) itens.push({ texto: i[0], tom: i[1] });
  if (radar !== undefined)
    itens.push({
      texto: Number(radar) > 0 ? `${radar} convite(s) novo(s) enviado(s) a produtores.` : "Nenhuma oportunidade nova agora: tudo o que era compatível já foi tratado.",
      tom: "ok",
    });
  return (
    <>
      {itens.map((x) => (
        <p key={x.texto} role="status" className={`rounded-xl p-3 text-sm font-semibold ${x.tom === "ok" ? "bg-sucesso-fundo text-sucesso" : "bg-atencao-fundo text-atencao"}`}>
          {x.texto}
        </p>
      ))}
    </>
  );
}
