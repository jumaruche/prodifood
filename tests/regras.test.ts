import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aplicarFiltros, BAIRROS, lerFiltros, OCASIOES } from "@/domain/filtros";
import {
  aceitaReserva,
  dataLocal,
  inicioDoHorario,
  janelaDeDatas,
  montarHorarios,
  ocupacaoBase,
} from "@/domain/horarios";
import { validarPedido } from "@/domain/reservas";
import { pratos, restaurantes } from "../scripts/dados/catalogo.mjs";

// Sábado, 05/12/2026, 11h em São Paulo.
const agora = new Date("2026-12-05T14:00:00Z");
const chave = "3f0e2a52-9d1c-4a57-9c53-2b8c4b1f7a10";

describe("datas e horários", () => {
  it("usa o fuso de São Paulo", () => {
    expect(dataLocal(new Date("2026-12-06T02:00:00Z"))).toBe("2026-12-05");
    expect(inicioDoHorario("2026-12-05", "12:00").toISOString()).toBe("2026-12-05T15:00:00.000Z");
  });

  it("oferece 14 dias e retira o dia sem horário futuro", () => {
    expect(janelaDeDatas(agora)).toHaveLength(14);
    expect(janelaDeDatas(agora)[0]).toBe("2026-12-05");
    expect(janelaDeDatas(new Date("2026-12-06T00:00:00Z"))[0]).toBe("2026-12-06");
  });

  it("gera ocupação sintética reproduzível e dentro da capacidade", () => {
    for (const data of janelaDeDatas(agora)) {
      const valor = ocupacaoBase("aroeira", data, "12:30", 40);
      expect(valor).toBe(ocupacaoBase("aroeira", data, "12:30", 40));
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThanOrEqual(40);
    }
  });

  it("prevalece o registro da sessão e desconta vagas alocadas a experiências", () => {
    const [primeiro] = montarHorarios({ slug: "aroeira", slotCapacity: 40 }, "2026-12-11", [
      {
        startsAt: inicioDoHorario("2026-12-11", "12:00"),
        capacity: 40,
        baseBooked: 10,
        reservedSeats: 6,
        allocatedSeats: 20,
      },
    ]);
    expect(primeiro?.livres).toBe(4);
    expect(aceitaReserva(primeiro!, 4, agora)).toBe(true);
    expect(aceitaReserva(primeiro!, 5, agora)).toBe(false);
  });
});

describe("filtros obrigatórios", () => {
  const itens = restaurantes.map((restaurante) => ({
    restaurante,
    horarios: montarHorarios(restaurante, "2026-12-11", []),
  }));

  it("devolve apenas o que cabe na região, no orçamento, no período e no grupo", () => {
    const filtros = lerFiltros(
      { data: "2026-12-11", bairro: "Pinheiros", orcamento: "50", periodo: "almoco", pessoas: "4" },
      agora,
    );
    const resultado = aplicarFiltros(itens, filtros, agora);
    expect(resultado.length).toBeGreaterThan(0);
    for (const { restaurante, horarios } of resultado) {
      expect(restaurante.neighborhood).toBe("Pinheiros");
      expect(restaurante.pricePerPersonCents).toBeLessThanOrEqual(5000);
      expect(horarios.every((h) => h.hora < "17:00" && h.livres >= 4)).toBe(true);
    }
  });

  it("descarta valores inválidos vindos da URL", () => {
    expect(
      lerFiltros(
        { data: "2020-01-01", pessoas: "999", bairro: "Outro", orcamento: "abc", ocasiao: "toString" },
        agora,
      ),
    ).toEqual({ data: "2026-12-05", pessoas: 2 });
  });
});

describe("validação do pedido de reserva", () => {
  const pedido = { restaurante: "aroeira", data: "2026-12-11", hora: "12:30", pessoas: 2, chave };

  it("aceita um pedido válido", () => expect(validarPedido(pedido, agora)).toBeNull());

  it.each([
    [{ pessoas: 0 }, "dados_invalidos"],
    [{ pessoas: 9 }, "dados_invalidos"],
    [{ pessoas: 1.5 }, "dados_invalidos"],
    [{ hora: "03:00" }, "dados_invalidos"],
    [{ chave: "x" }, "dados_invalidos"],
    [{ data: "2027-03-01" }, "dados_invalidos"],
    [{ data: "2026-12-04" }, "horario_passado"],
  ])("recusa %o", (mudanca, erro) => {
    expect(validarPedido({ ...pedido, ...mudanca }, agora)).toBe(erro);
  });
});

describe("dataset sintético", () => {
  it("é coerente com os filtros e identifica tudo como fictício", () => {
    expect(restaurantes).toHaveLength(15);
    expect(new Set(restaurantes.map((r) => r.slug)).size).toBe(15);
    expect(new Set(pratos.map((p) => p.id)).size).toBe(pratos.length);
    expect(new Set(restaurantes.map((r) => r.neighborhood))).toEqual(new Set(BAIRROS));
    for (const r of restaurantes) {
      expect(r.name).toContain("Demo");
      expect(r.synthetic).toBe(true);
      expect(r.kitchenLimit).toBeLessThanOrEqual(r.slotCapacity);
      expect(r.tags.every((t) => t in OCASIOES)).toBe(true);
      expect(existsSync(`public/fotos/${r.photo}.webp`)).toBe(true);
    }
    for (const p of pratos) {
      expect(p.priceCents).toBeGreaterThan(0);
      expect(p.prepMinutes).toBeGreaterThan(0);
      if (p.photo) expect(existsSync(`public/fotos/${p.photo}.webp`)).toBe(true);
    }
  });
});
