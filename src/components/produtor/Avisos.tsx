// Mensagens de retorno das ações (parâmetro ?aviso= / ?erro=). Texto fixo: nada do que vem na URL é exibido.
const AVISOS: Record<string, [string, "ok" | "atencao"]> = {
  salvo: ["Perfil salvo. Se houver demanda compatível, convites aparecem em Oportunidades.", "ok"],
  interesse: ["Interesse registrado. A proposta segue para o restaurante e só vira evento se ele aprovar e você confirmar.", "ok"],
  recusado: ["Convite recusado. O restaurante pode convidar outro produtor.", "ok"],
  ajuste: ["Pedido de ajuste enviado ao restaurante. Ele decide se aceita; nada muda sem a decisão dele.", "ok"],
  publicada: ["Participação confirmada e experiência publicada. Ela já aparece para consumidores.", "ok"],
  bloqueada: ["Não foi possível publicar: alguma condição mudou. Veja o motivo abaixo.", "atencao"],
  termos_mudaram: ["Os termos mudaram enquanto você olhava. Revise a versão atual antes de confirmar.", "atencao"],
  ja_respondido: ["Este convite já foi respondido.", "atencao"],
  expirado: ["Este convite expirou (validade de 48 horas simuladas).", "atencao"],
  estado_invalido: ["Esta proposta já não aceita essa ação.", "atencao"],
  dados_invalidos: ["Valor inválido. Confira o campo e tente de novo.", "atencao"],
  nao_encontrado: ["Convite não encontrado nesta sessão.", "atencao"],
  nao_encontrada: ["Proposta não encontrada nesta sessão.", "atencao"],
  sem_permissao: ["Ação não permitida para este perfil.", "atencao"],
};
export const ERROS_DO_PERFIL: Record<string, string> = {
  nome: "Informe um nome de 3 a 60 caracteres (descrição de até 300).",
  atividades: "Escolha pelo menos uma atividade da lista.",
  regioes: "Escolha pelo menos uma região de atuação.",
  agenda: "Escolha pelo menos um dia da semana e um período.",
  duracao: "A duração deve ficar entre 30 e 120 minutos (as janelas têm 2 horas).",
  participantes: "O mínimo deve ser pelo menos 1 e não pode passar do máximo (até 200).",
  valores: "Cachê e custo variável devem ser valores entre R$ 0 e R$ 50.000.",
  infraestrutura: "Até 8 itens de infraestrutura, de 2 a 60 caracteres cada.",
};

export function Aviso({ codigo, erro }: { codigo?: string; erro?: string }) {
  const texto = erro ? ERROS_DO_PERFIL[erro] : codigo ? AVISOS[codigo]?.[0] : undefined;
  if (!texto) return null;
  const tom = erro || (codigo && AVISOS[codigo]?.[1] === "atencao") ? "bg-atencao-fundo text-atencao" : "bg-sucesso-fundo text-sucesso";
  return (
    <p role="status" className={`rounded-xl p-3 text-sm font-semibold ${tom}`}>
      {texto}
    </p>
  );
}
