import { Pool } from "@neondatabase/serverless";
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, describe, expect, it } from "vitest";
import type { Banco } from "@/db/cliente";
import * as schema from "@/db/schema";
import { carregarAreaDoProdutor } from "@/domain/areaDoProdutor";
import { produtorDaSessao } from "@/domain/produtorDaSessao";
import { carregarProdutorDeExemplo } from "@/domain/produtorDeExemplo";
import { buscarSessao, criarSessao, type Sessao } from "@/domain/sessoes";

const agora = new Date();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
const banco: Banco = drizzle(pool, { schema });
const criadas: string[] = [];

async function novaSessao() {
  const s = await criarSessao(banco, agora);
  criadas.push(s.workspaceId);
  return (await buscarSessao(banco, s.token, agora)) as Sessao;
}
afterAll(async () => {
  if (criadas.length) await banco.delete(schema.workspaces).where(inArray(schema.workspaces.id, criadas));
  await pool.end();
});

describe("produtor de exemplo", () => {
  it("cria o perfil e deixa convites novos, proposta aguardando o restaurante, aguardando a confirmação e evento publicado", async () => {
    const sessao = await novaSessao();
    const r = await carregarProdutorDeExemplo(banco, sessao, agora);
    expect(r.ok).toBe(true);
    const area = await carregarAreaDoProdutor(banco, sessao, agora);
    expect(area.produtor?.name).toContain("exemplo");
    const status = area.propostas.map((p) => p.status);
    expect(status).toContain("aguardando_restaurante");
    expect(status).toContain("aguardando_produtor");
    expect(status).toContain("publicada");
    expect(area.convites.filter((c) => c.status === "enviado" || c.status === "visto").length).toBeGreaterThanOrEqual(1);
    if (r.ok) {
      expect(r.resultado.publicados).toBe(1);
      expect(r.resultado.aguardandoConfirmacao).toBe(1);
      expect(r.resultado.aguardandoRestaurante).toBe(1);
    }
    const publicada = area.propostas.find((p) => p.status === "publicada");
    expect(publicada?.experienceId).toBeTruthy();
  });

  it("não sobrescreve um perfil existente e repetir não duplica nada", async () => {
    const sessao = await novaSessao();
    expect((await carregarProdutorDeExemplo(banco, sessao, agora)).ok).toBe(true);
    const antes = await carregarAreaDoProdutor(banco, sessao, agora);
    expect(await carregarProdutorDeExemplo(banco, sessao, agora)).toEqual({ ok: false, erro: "ja_tem_perfil" });
    const depois = await carregarAreaDoProdutor(banco, sessao, agora);
    expect(depois.convites).toHaveLength(antes.convites.length);
    expect(depois.propostas).toHaveLength(antes.propostas.length);
  });

  it("não aparece para outra sessão", async () => {
    const a = await novaSessao();
    await carregarProdutorDeExemplo(banco, a, agora);
    const b = await novaSessao();
    expect(await produtorDaSessao(banco, b)).toBeNull();
    const area = await carregarAreaDoProdutor(banco, b, agora);
    expect(area.convites).toHaveLength(0);
    expect(area.propostas).toHaveLength(0);
  });
});
