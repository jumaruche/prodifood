import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { comBanco, type Banco } from "@/db/cliente";
import { buscarSessao, type Sessao } from "@/domain/sessoes";

export const COOKIE = "cf_sessao";

// Toda leitura e escrita de sessão passa por aqui: o workspace vem do cookie validado no servidor.
export async function comSessao<T>(operacao: (banco: Banco, sessao: Sessao) => Promise<T>): Promise<T> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect("/");
  const resultado = await comBanco(async (banco) => {
    const sessao = await buscarSessao(banco, token, new Date());
    return sessao ? { valor: await operacao(banco, sessao) } : null;
  });
  if (!resultado) redirect("/");
  return resultado.valor;
}
