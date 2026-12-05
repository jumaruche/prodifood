import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config, { cabecalhos } from "../next.config";

const regras = readFileSync(".vercelignore", "utf8")
  .split(/\r?\n/)
  .map((linha) => linha.trim())
  .filter((linha) => linha && !linha.startsWith("#"));

describe("proteção da publicação", () => {
  it("usa lista de permissão na Vercel", () => {
    expect(regras[0]).toBe("/*");
    expect(regras.slice(1).every((regra) => regra.startsWith("!/"))).toBe(true);
  });

  it("não libera documentação, prompts, testes, scripts ou segredos", () => {
    const liberados = regras.slice(1).map((regra) => regra.slice(2));
    for (const proibido of ["docs", "prompts", "README.md", "tests", "scripts", ".env", ".env.local"]) {
      expect(liberados).not.toContain(proibido);
    }
    expect(liberados.some((item) => item.includes("*"))).toBe(false);
  });

  it("não coloca documentos ou variáveis de ambiente na pasta pública", () => {
    const arquivos = existsSync("public") ? readdirSync("public", { recursive: true }).map(String) : [];
    expect(arquivos.filter((nome) => /\.(md|env|sql)$|(^|[\\/])\.env/i.test(nome))).toEqual([]);
  });

  it("pede não indexação em todas as rotas", async () => {
    expect(cabecalhos).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    expect((await config.headers!())[0]?.source).toBe("/:path*");
  });
});
