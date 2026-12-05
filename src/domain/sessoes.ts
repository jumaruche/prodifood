import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { consumers, workspaces } from "@/db/schema";

export const DIAS_DE_SESSAO = 7;

export const hashDoToken = (token: string) => createHash("sha256").update(token).digest("hex");

export interface Sessao {
  workspaceId: string;
  consumerId: string;
}

export async function criarSessao(banco: Banco, agora: Date) {
  const token = randomBytes(32).toString("base64url");
  const expiraEm = new Date(agora.getTime() + DIAS_DE_SESSAO * 86_400_000);
  const sessao = await banco.transaction(async (tx) => {
    const [w] = await tx
      .insert(workspaces)
      .values({ tokenHash: hashDoToken(token), expiresAt: expiraEm })
      .returning({ id: workspaces.id });
    const [c] = await tx
      .insert(consumers)
      .values({ workspaceId: w!.id, alias: "Consumidor demo" })
      .returning({ id: consumers.id });
    return { workspaceId: w!.id, consumerId: c!.id };
  });
  return { token, expiraEm, ...sessao };
}

export async function buscarSessao(banco: Banco, token: string, agora: Date): Promise<Sessao | null> {
  const [linha] = await banco
    .select({ workspaceId: workspaces.id, consumerId: consumers.id })
    .from(workspaces)
    .innerJoin(consumers, eq(consumers.workspaceId, workspaces.id))
    .where(and(eq(workspaces.tokenHash, hashDoToken(token)), gt(workspaces.expiresAt, agora)))
    .limit(1);
  return linha ?? null;
}
