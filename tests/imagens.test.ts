import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifesto from "@/dados/manifesto-imagens.json";
import { OCASIOES } from "@/domain/filtros";
import { destaquesDoInicio, fotoDoPrato, fotoDoRestaurante, imagemDaOcasiao } from "@/domain/imagens";
import { pratos, restaurantes } from "../scripts/dados/catalogo.mjs";

const existe = (src: string) => existsSync(`public${src}`);

describe("acervo ilustrativo", () => {
  it("tem os 57 arquivos do manifesto, todos identificados como gerados por IA", () => {
    expect(manifesto.assets).toHaveLength(57);
    expect(new Set(manifesto.assets.map((a) => a.id)).size).toBe(57);
    for (const a of manifesto.assets) {
      expect(existe(a.arquivo), a.arquivo).toBe(true);
      expect(a.origem).toContain("gerada por IA");
    }
    const copiados = readdirSync("public/fotos/acervo", { recursive: true }).map(String);
    expect(copiados.filter((n) => n.endsWith(".webp"))).toHaveLength(57);
  });

  it("associa cada prato somente pelo nome exato e deixa os demais sem foto", () => {
    const nomes = [...new Set(pratos.map((p) => p.name))];
    expect(nomes.filter((n) => !(n in manifesto.mapa_pratos))).toEqual([]);
    expect(nomes.filter((n) => fotoDoPrato({ name: n }))).toHaveLength(16);
    for (const name of nomes) {
      const src = fotoDoPrato({ name });
      if (!src) continue;
      const item = manifesto.assets.find((a) => a.arquivo === src);
      expect(item?.descricao).toBe(name);
      expect(item?.categoria).toBe("pratos");
    }
    expect(fotoDoPrato({ name: "Hambúrguer de cogumelo" })).toBeNull();
    expect(fotoDoPrato({ name: "prato do dia" })).toBeNull();
    expect(fotoDoPrato({ name: "toString" })).toBeNull();
  });

  it("dá a todo restaurante uma imagem existente e conserva a anterior sem correspondência", () => {
    for (const r of restaurantes) expect(existe(fotoDoRestaurante(r)), r.slug).toBe(true);
    const mantidos = restaurantes.filter((r) => fotoDoRestaurante(r) === `/fotos/${r.photo}.webp`);
    expect(mantidos.map((r) => r.slug).sort()).toEqual(["buriti", "cedro", "embauba", "jequitiba"]);
  });

  it("cobre as ocasiões existentes e liga os destaques do início a filtros válidos", () => {
    expect(Object.keys(imagemDaOcasiao).sort()).toEqual(Object.keys(OCASIOES).sort());
    for (const src of Object.values(imagemDaOcasiao)) expect(existe(src)).toBe(true);
    for (const b of Object.values(destaquesDoInicio)) {
      expect(existe(b.imagem.src)).toBe(true);
      const ocasiao = new URL(b.destino, "http://local").searchParams.get("ocasiao");
      if (ocasiao) expect(ocasiao in OCASIOES).toBe(true);
    }
  });
});
