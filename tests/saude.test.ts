import { afterEach, describe, expect, it, vi } from "vitest";
import { avaliarBanco } from "@/server/saude";

afterEach(() => vi.restoreAllMocks());

describe("avaliarBanco", () => {
  it("informa quando não há banco configurado", async () => {
    expect(await avaliarBanco(null)).toBe("nao_configurado");
  });

  it("informa conexão quando a consulta responde", async () => {
    expect(await avaliarBanco(async () => [])).toBe("conectado");
  });

  it("informa indisponibilidade sem registrar a mensagem do erro", async () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});
    const estado = await avaliarBanco(async () => {
      throw new Error("postgres://usuario:senha@host/banco");
    });
    expect(estado).toBe("indisponivel");
    expect(JSON.stringify(registro.mock.calls)).not.toContain("senha");
  });

  it("não espera indefinidamente", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await avaliarBanco(() => new Promise(() => {}), 20)).toBe("indisponivel");
  });
});
