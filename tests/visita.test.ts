import { describe, expect, it } from "vitest";
import { estimarTransporte, lerPratos, planejar, quantidadeDePratos, totalDosPratos } from "@/domain/visita";

const reservado = new Date("2026-12-12T19:30:00-03:00");
const hm = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(d) : null;

describe("transporte simulado", () => {
  it("é reproduzível, fictício e dentro da faixa prevista", () => {
    for (const slug of ["aroeira", "jatoba", "pitanga", "sapucaia"]) {
      const a = estimarTransporte(slug, "uberx");
      expect(estimarTransporte(slug, "uberx")).toEqual(a);
      expect(a.minutos).toBeGreaterThanOrEqual(12);
      expect(a.minutos).toBeLessThanOrEqual(35);
      expect(Number.isInteger(a.custoCents)).toBe(true);
      expect(estimarTransporte(slug, "comfort").custoCents).toBeGreaterThan(a.custoCents);
      expect(estimarTransporte(slug, "comfort").minutos).toBe(a.minutos);
    }
  });
});

describe("planejamento da visita", () => {
  const itens = [
    { quantidade: 2, precoCents: 5800, preparoMin: 22 },
    { quantidade: 1, precoCents: 2600, preparoMin: 5 },
  ];

  it("saída = reservado − duração; chegada = reservado + atraso; início = chegada − maior preparo", () => {
    const p = planejar({ horarioReservado: reservado, atrasoMin: 0, transporteMin: 30, itens });
    expect(hm(p.saidaSugerida)).toBe("19:00");
    expect(hm(p.chegadaPrevista)).toBe("19:30");
    expect(hm(p.inicioSugerido)).toBe("19:08");
  });

  it("o atraso desloca a chegada e o início sem apagar o horário original", () => {
    const p = planejar({ horarioReservado: reservado, atrasoMin: 20, transporteMin: 30, itens });
    expect(hm(p.horarioReservado)).toBe("19:30");
    expect(hm(p.saidaSugerida)).toBe("19:00");
    expect(hm(p.chegadaPrevista)).toBe("19:50");
    expect(hm(p.inicioSugerido)).toBe("19:28");
    expect(hm(p.inicioOriginal)).toBe("19:08");
  });

  it("distingue original, atualizado e confirmado; depois da confirmação o vigente não muda", () => {
    const antes = planejar({ horarioReservado: reservado, atrasoMin: 20, transporteMin: 30, itens });
    expect(hm(antes.inicioOriginal)).toBe("19:08");
    expect(hm(antes.inicioAtualizado)).toBe("19:28");
    expect(antes.inicioConfirmado).toBeNull();
    expect(hm(antes.inicioVigente)).toBe("19:28");
    // O restaurante confirma com o planejamento de 19:28; um novo atraso de 30 min chega depois.
    const depois = planejar({ horarioReservado: reservado, atrasoMin: 30, transporteMin: 30, itens, inicioConfirmado: antes.inicioAtualizado });
    expect(hm(depois.chegadaPrevista)).toBe("20:00");
    expect(hm(depois.inicioOriginal)).toBe("19:08");
    expect(hm(depois.inicioAtualizado)).toBe("19:38");
    expect(hm(depois.inicioConfirmado)).toBe("19:28");
    expect(hm(depois.inicioVigente)).toBe("19:28");
    expect(hm(depois.saidaSugerida)).toBe("19:00"); // a saída original não é remarcada
  });

  it("sem pedido não há início de preparo; sem transporte não há saída sugerida", () => {
    const p = planejar({ horarioReservado: reservado, atrasoMin: 10, transporteMin: null, itens: [] });
    expect(p.inicioSugerido).toBeNull();
    expect(p.saidaSugerida).toBeNull();
    expect(hm(p.chegadaPrevista)).toBe("19:40");
  });

  it("totaliza em centavos", () => {
    expect(totalDosPratos(itens)).toBe(2 * 5800 + 2600);
    expect(quantidadeDePratos(itens)).toBe(3);
  });
});

describe("leitura dos pratos do formulário", () => {
  it("aceita id:quantidade e vazio", () => {
    expect(lerPratos([])).toEqual([]);
    expect(lerPratos(["a:2", "b:8"])).toEqual([
      { prato: "a", quantidade: 2 },
      { prato: "b", quantidade: 8 },
    ]);
  });

  it("recusa quantidade inválida, prato repetido e formato estranho", () => {
    for (const ruim of [["a:0"], ["a:9"], ["a:-1"], ["a:1.5"], ["a:x"], ["a"], ["a:1:2"], [":3"], ["a:1", "a:2"]])
      expect(lerPratos(ruim)).toBeNull();
  });
});
