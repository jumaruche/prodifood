import { MODELOS, type ModeloId } from "./config";

// Margem para o que não está no texto enviado (estrutura da mensagem e do esquema de saída).
const SOBRA_DE_ENTRADA = 600;

// Pior caso de uma chamada: um token por caractere (mais do que o real, mesmo para o tokenizador
// do Haiku 5.5, que conta cerca de 30% mais tokens que os anteriores) e todo o limite de saída usado.
export function custoMaximoNano(modelo: ModeloId, caracteresDeEntrada: number, maxTokens: number): number {
  const m = MODELOS[modelo];
  return (caracteresDeEntrada + SOBRA_DE_ENTRADA) * m.entradaNano + maxTokens * m.saidaNano;
}

// Custo efetivo a partir do `usage` informado pela API.
export function custoRealNano(modelo: ModeloId, entradaTokens: number, saidaTokens: number): number {
  const m = MODELOS[modelo];
  return entradaTokens * m.entradaNano + saidaTokens * m.saidaNano;
}
