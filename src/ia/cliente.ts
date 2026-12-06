import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { FalhaDoProvedor, type Chamador } from "./chamar";

// Uso direto do SDK oficial com a chave do servidor. Sem novas tentativas automáticas: cada
// tentativa seria um gasto que o controle de orçamento não reservou.
export const chamadorDaAnthropic: Chamador = async (pedido, sinal) => {
  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) throw new FalhaDoProvedor("falha_api", false);
  // Chave que não pertence a um workspace exige o identificador dele (não é segredo).
  const workspace = process.env.ANTHROPIC_WORKSPACE_ID;
  const cliente = new Anthropic({
    apiKey: chave,
    maxRetries: 0,
    timeout: pedido.tempoMaximoMs,
    ...(workspace ? { defaultHeaders: { "anthropic-workspace-id": workspace } } : {}),
  });
  try {
    const r = await cliente.messages.create(
      {
        model: pedido.modelo,
        max_tokens: pedido.maxTokens,
        system: pedido.sistema,
        messages: [{ role: "user", content: pedido.usuario }],
        output_config: {
          effort: pedido.esforco,
          format: { type: "json_schema", schema: pedido.esquema as Record<string, unknown> },
        },
      },
      { signal: sinal },
    );
    const bloco = r.content.find((b) => b.type === "text");
    return {
      texto: bloco && bloco.type === "text" ? bloco.text : null,
      motivoDeParada: r.stop_reason,
      entradaTokens: r.usage.input_tokens,
      saidaTokens: r.usage.output_tokens,
    };
  } catch (erro) {
    if (erro instanceof Anthropic.APIUserAbortError || erro instanceof Anthropic.APIConnectionTimeoutError)
      throw new FalhaDoProvedor("tempo_esgotado", true);
    // Erros 4xx são recusas do pedido antes do processamento (exceto 429/408, tratados como incertos).
    const status = erro instanceof Anthropic.APIError ? erro.status : undefined;
    const semConsumo = typeof status === "number" && status >= 400 && status < 500 && status !== 408 && status !== 429;
    throw new FalhaDoProvedor("falha_api", !semConsumo);
  }
};
