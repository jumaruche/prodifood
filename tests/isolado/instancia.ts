// Um banco isolado por arquivo de teste (cada arquivo roda em seu próprio processo de trabalho).
import type { BancoIsolado } from "./banco";

const CHAVE = "__bancoIsoladoDeComerFora";
type Global = typeof globalThis & { [CHAVE]?: BancoIsolado };

export function definirBancoIsolado(banco: BancoIsolado) {
  (globalThis as Global)[CHAVE] = banco;
}
export function obterBancoIsolado(): BancoIsolado {
  const banco = (globalThis as Global)[CHAVE];
  if (!banco) throw new Error("Banco isolado não preparado: use vitest.isolado.config.ts.");
  return banco;
}
