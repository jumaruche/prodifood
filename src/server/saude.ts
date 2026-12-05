export type EstadoBanco = "conectado" | "nao_configurado" | "indisponivel";

// Recebe a consulta por parâmetro para ser testável sem banco.
export async function avaliarBanco(
  consulta: (() => Promise<unknown>) | null,
  limiteMs = 8000,
): Promise<EstadoBanco> {
  if (!consulta) return "nao_configurado";
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      consulta(),
      new Promise((_, rejeitar) => {
        temporizador = setTimeout(() => rejeitar(new Error("tempo esgotado")), limiteMs);
      }),
    ]);
    return "conectado";
  } catch (erro) {
    // Registra só o tipo do erro: a mensagem pode conter o endereço do banco.
    console.error("falha na verificação do banco:", erro instanceof Error ? erro.name : "desconhecido");
    return "indisponivel";
  } finally {
    clearTimeout(temporizador);
  }
}
