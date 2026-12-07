import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifesto from "@/dados/manifesto-imagens.json";
import { imagemDaExperiencia, MODELOS, modeloPorSlug } from "@/domain/catalogoExperiencias";
import { IMAGEM_DA_ATIVIDADE } from "@/domain/experiencias";
import { OCASIOES } from "@/domain/filtros";
import { destaquesDoInicio, fotoDoPrato, fotoDoRestaurante, imagemDaOcasiao } from "@/domain/imagens";
import { pratos, restaurantes } from "../scripts/dados/catalogo.mjs";

const existe = (src: string) => existsSync(`public${src}`);

describe("acervo ilustrativo", () => {
  it("tem os 60 arquivos do manifesto, todos identificados como gerados por IA", () => {
    expect(manifesto.assets).toHaveLength(60);
    expect(new Set(manifesto.assets.map((a) => a.id)).size).toBe(60);
    for (const a of manifesto.assets) {
      expect(existe(a.arquivo), a.arquivo).toBe(true);
      expect(a.origem).toContain("gerada por IA");
    }
    const copiados = readdirSync("public/fotos/acervo", { recursive: true }).map(String);
    expect(copiados.filter((n) => n.endsWith(".webp"))).toHaveLength(60);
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

// Largura e altura reais de um WebP, lidas do cabeçalho (VP8, VP8L ou VP8X), sem depender de biblioteca de imagem.
function dimensoesWebp(arquivo: string): { largura: number; altura: number } {
  const b = readFileSync(arquivo);
  expect(b.toString("ascii", 0, 4)).toBe("RIFF");
  expect(b.toString("ascii", 8, 12)).toBe("WEBP");
  const tipo = b.toString("ascii", 12, 16);
  if (tipo === "VP8X") return { largura: 1 + b.readUIntLE(24, 3), altura: 1 + b.readUIntLE(27, 3) };
  if (tipo === "VP8L") {
    const v = b.readUInt32LE(21);
    return { largura: 1 + (v & 0x3fff), altura: 1 + ((v >> 14) & 0x3fff) };
  }
  return { largura: b.readUInt16LE(26) & 0x3fff, altura: b.readUInt16LE(28) & 0x3fff };
}

describe("refinamento visual: lote 1 (banners e experiências)", () => {
  const banners = ["amigos-jantar", "sao-paulo"];
  const experiencias = ["ceramica-cafe", "croche-cafe", "mesa-de-jogos", "degustacao-de-cafes", "jazz", "aula-culinaria", "pintura", "harmonizacao"];
  const porId = (id: string) => manifesto.assets.find((a) => a.id === id)!;

  it.each([
    ...banners.map((id) => [id, 1600, 800] as const),
    ...experiencias.map((id) => [id, 1200, 800] as const),
  ])("%s: WebP %i×%i, e o manifesto registra a dimensão real", (id, largura, altura) => {
    const item = porId(id);
    expect(item.arquivo.endsWith(".webp")).toBe(true);
    expect(dimensoesWebp(`public${item.arquivo}`)).toEqual({ largura, altura });
    expect([item.largura, item.altura]).toEqual([largura, altura]);
    expect(item.origem).toContain("gerada por IA");
  });

  it("os arquivos anteriores do acervo continuam presentes (a integração é incremental)", () => {
    for (const id of ["ceramica-pintura", "mesa-compartilhada", "vinhos-queijos", "pizza-artesanal", "prato-do-dia"]) expect(existe(porId(id).arquivo), id).toBe(true);
  });

  it("cada experiência do catálogo tem uma imagem do acervo, e as três antes sem foto agora têm", () => {
    for (const m of MODELOS) expect(m.imagem && existe(porId(m.imagem).arquivo), m.slug).toBeTruthy();
    const por = (slug: string) => modeloPorSlug(slug)!.imagem;
    expect(por("cafe-e-croche")).toBe("croche-cafe");
    expect(por("mesa-de-jogos")).toBe("mesa-de-jogos");
    expect(por("do-grao-a-xicara")).toBe("degustacao-de-cafes");
    expect(por("brunch-e-pintura")).toBe("pintura");
  });

  it("o mapa de exibição por atividade só aponta para imagens existentes e cobre as atividades do lote", () => {
    for (const id of Object.values(IMAGEM_DA_ATIVIDADE)) expect(existe(porId(id).arquivo), id).toBe(true);
    expect(IMAGEM_DA_ATIVIDADE).toMatchObject({
      Pintura: "pintura",
      Crochê: "croche-cafe",
      Bordado: "croche-cafe",
      Cafés: "degustacao-de-cafes",
      "Jogos de tabuleiro": "mesa-de-jogos",
      "Atividades coletivas": "mesa-de-jogos",
    });
  });

  it("sessões já abertas mostram a imagem vigente do catálogo sem alterar o banco; as demais usam a gravada", () => {
    expect(imagemDaExperiencia("cafe-e-croche", null)).toBe("croche-cafe");
    expect(imagemDaExperiencia("brunch-e-pintura", "ceramica-pintura")).toBe("pintura");
    expect(imagemDaExperiencia(null, "ceramica-cafe")).toBe("ceramica-cafe");
    expect(imagemDaExperiencia("slug-inexistente", "jazz")).toBe("jazz");
    expect(imagemDaExperiencia(null, null)).toBeNull();
  });
});
