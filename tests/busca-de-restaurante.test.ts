import { describe, expect, it } from "vitest";
import { restaurantesDoTexto } from "@/domain/buscaDeRestaurante";

const lista = [
  { slug: "pitanga", name: "Casa Demo Pitanga", neighborhood: "Vila Madalena" },
  { slug: "jatoba", name: "Cantina Demo Jatobá", neighborhood: "Pinheiros" },
  { slug: "jucara", name: "Cantina Demo Juçara", neighborhood: "Santana" },
  { slug: "ipe", name: "Café Demo Ipê", neighborhood: "Pinheiros" },
];

describe("busca de restaurante pelo nome", () => {
  it("acha pelo nome completo, ignorando caixa e acentos", () => {
    expect(restaurantesDoTexto("casa demo pitanga", lista).map((r) => r.slug)).toEqual(["pitanga"]);
    expect(restaurantesDoTexto("CAFE DEMO IPE", lista).map((r) => r.slug)).toEqual(["ipe"]);
  });
  it("acha por parte do nome e por palavras fora de ordem", () => {
    expect(restaurantesDoTexto("pitanga", lista).map((r) => r.slug)).toEqual(["pitanga"]);
    expect(restaurantesDoTexto("jatoba cantina", lista).map((r) => r.slug)).toEqual(["jatoba"]);
    expect(restaurantesDoTexto("cantina", lista).map((r) => r.slug)).toEqual(["jatoba", "jucara"]);
  });
  it("não casa com pedidos em frase nem com texto curto", () => {
    expect(restaurantesDoTexto("algo criativo com uma amiga no sábado à tarde, até R$ 130 por pessoa", lista)).toEqual([]);
    expect(restaurantesDoTexto("ca", lista)).toEqual([]);
    expect(restaurantesDoTexto("   ", lista)).toEqual([]);
    expect(restaurantesDoTexto("cerâmica em pinheiros", lista)).toEqual([]);
  });
});
