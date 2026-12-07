// Lógica de verificar, gravar e reverter com um cliente SQL simulado em memória.
// O simulado reproduz o comportamento das três instruções do módulo (ler, inserir com "on conflict do nothing",
// remover por ids) e de transações com desfazer. Ele NÃO valida a sintaxe do SQL: isso é feito pelo "explain" do
// --verificar contra o esquema real (somente leitura) e, depois da autorização, em banco real isolado.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import {
  diagnosticar,
  distribuir,
  ErroDeDemanda,
  gravar,
  IDS_NOVOS,
  LINHAS_NOVAS,
  LINHAS_ORIGINAIS,
  reverter,
  SQL,
  verificar,
  type ClienteSql,
} from "../scripts/demanda/operacoes.mjs";

type Linha = Record<string, unknown>;

class BancoSimulado implements ClienteSql {
  linhas = new Map<string, Linha>();
  comandos: string[] = [];
  escritas = 0;
  private pilha: Map<string, Linha>[] = [];
  private somenteLeitura = false;
  falhaNoExplain = false;
  derrubarAposInserir = false;

  constructor(inicial: Linha[] = LINHAS_ORIGINAIS) {
    for (const l of inicial) this.linhas.set(String(l.id), { ...l });
  }

  private copia = () => new Map([...this.linhas].map(([k, v]) => [k, { ...v }]));

  async query(texto: string, parametros: unknown[] = []) {
    this.comandos.push(texto);
    const t = texto.trim();
    if (t.startsWith("begin")) {
      this.pilha.push(this.copia());
      this.somenteLeitura = t.includes("read only");
      return { rows: [] };
    }
    if (t === "commit") {
      this.pilha.pop();
      this.somenteLeitura = false;
      return { rows: [] };
    }
    if (t === "rollback") {
      this.linhas = this.pilha.pop()!;
      this.somenteLeitura = false;
      return { rows: [] };
    }
    if (t.startsWith("savepoint") || t.startsWith("rollback to savepoint")) return { rows: [] };
    if (t.startsWith("explain")) {
      if (this.falhaNoExplain) throw new Error("relation inexistente");
      return { rows: [] };
    }
    if (t === SQL.lerTodos) return { rows: [...this.linhas.values()].map((l) => ({ ...l })) };
    if (t === SQL.inserir.trim()) {
      if (this.somenteLeitura) throw new Error("cannot execute INSERT in a read-only transaction");
      const recebidas = JSON.parse(String(parametros[0])) as Linha[];
      const inseridas: Linha[] = [];
      for (const l of recebidas) {
        if (this.linhas.has(String(l.id))) continue;
        this.linhas.set(String(l.id), { ...l });
        inseridas.push({ id: l.id });
      }
      this.escritas += inseridas.length;
      if (this.derrubarAposInserir) this.linhas.delete(String(recebidas[0]!.id));
      return { rows: inseridas };
    }
    if (t === SQL.remover) {
      if (this.somenteLeitura) throw new Error("cannot execute DELETE in a read-only transaction");
      // Como o SQL real: só remove a linha cujo conteúdo inteiro ainda é o declarado.
      const declaradas = JSON.parse(String(parametros[0])) as Linha[];
      const igual = (a: Linha, b: Linha) => Object.keys(b).every((c) => String(a[c]) === String(b[c]));
      const removidas = declaradas
        .filter((d) => {
          const atual = this.linhas.get(String(d.id));
          return atual !== undefined && igual(atual, d) && this.linhas.delete(String(d.id));
        })
        .map((d) => ({ id: d.id }));
      this.escritas += removidas.length;
      return { rows: removidas };
    }
    throw new Error(`instrução inesperada: ${t.slice(0, 60)}`);
  }
}

const estadoDoBanco = (b: BancoSimulado) => JSON.stringify([...b.linhas.values()].sort((x, y) => String(x.id).localeCompare(String(y.id))));

describe("demanda ampliada: verificar", () => {
  it("não grava nada, roda em transação somente leitura e informa o que faria", async () => {
    const b = new BancoSimulado();
    const antes = estadoDoBanco(b);
    const r = await verificar(b);
    expect(estadoDoBanco(b)).toBe(antes);
    expect(b.escritas).toBe(0);
    expect(b.comandos[0]).toBe("begin read only");
    expect(r.aInserir).toBe(128);
    expect(r.diagnostico).toMatchObject({ totalNoBanco: 58, outros: 0, originais: { presentes: 58, ausentes: 0 }, novos: { presentes: 0, ausentes: 128 } });
    expect(r.planoDoSql).toEqual({ inserir: "ok", remover: "ok" });
  });

  it("relata falha do SQL planejado sem derrubar a verificação", async () => {
    const b = new BancoSimulado();
    b.falhaNoExplain = true;
    const r = await verificar(b);
    expect(r.planoDoSql.inserir).toMatch(/^falhou/);
    expect(b.escritas).toBe(0);
  });
});

describe("demanda ampliada: gravar", () => {
  it("insere os 128 sinais novos e preserva os 58 originais", async () => {
    const b = new BancoSimulado();
    const r = await gravar(b);
    expect(r.inseridos).toBe(128);
    expect(b.linhas.size).toBe(186);
    expect(r.depois).toMatchObject({ originais: { presentes: 58, diferentes: [] }, novos: { presentes: 128, diferentes: [] }, outros: 0 });
    for (const o of LINHAS_ORIGINAIS) expect(b.linhas.get(String(o.id))).toEqual(o);
  });

  it("é idempotente: repetir não duplica nem altera nada", async () => {
    const b = new BancoSimulado();
    await gravar(b);
    const depoisDaPrimeira = estadoDoBanco(b);
    const segunda = await gravar(b);
    const terceira = await gravar(b);
    expect(segunda.inseridos).toBe(0);
    expect(terceira.inseridos).toBe(0);
    expect(b.linhas.size).toBe(186);
    expect(estadoDoBanco(b)).toBe(depoisDaPrimeira);
  });

  it("completa uma gravação parcial sem duplicar", async () => {
    const b = new BancoSimulado();
    await gravar(b);
    for (const id of IDS_NOVOS.slice(0, 10)) b.linhas.delete(id);
    const r = await gravar(b);
    expect(r.inseridos).toBe(10);
    expect(b.linhas.size).toBe(186);
  });

  it("aborta sem gravar quando um original falta ou foi alterado", async () => {
    const ausente = new BancoSimulado();
    ausente.linhas.delete(String(LINHAS_ORIGINAIS[0]!.id));
    await expect(gravar(ausente)).rejects.toMatchObject({ codigo: "originais_alterados" });
    expect(ausente.linhas.size).toBe(57);

    const alterado = new BancoSimulado();
    alterado.linhas.set(String(LINHAS_ORIGINAIS[3]!.id), { ...LINHAS_ORIGINAIS[3]!, budget_cents: 1 });
    await expect(gravar(alterado)).rejects.toBeInstanceOf(ErroDeDemanda);
    expect([...alterado.linhas.keys()].filter((id) => IDS_NOVOS.includes(id))).toEqual([]);
  });

  it("não sobrescreve um id novo que alguém alterou", async () => {
    const b = new BancoSimulado();
    b.linhas.set(IDS_NOVOS[5]!, { ...LINHAS_NOVAS[5]!, people: 7 });
    await expect(gravar(b)).rejects.toMatchObject({ codigo: "novos_divergentes" });
    expect(b.linhas.get(IDS_NOVOS[5]!)).toMatchObject({ people: 7 });
    expect(b.linhas.size).toBe(59);
  });

  it("desfaz tudo quando a conferência final falha", async () => {
    const b = new BancoSimulado();
    b.derrubarAposInserir = true;
    await expect(gravar(b)).rejects.toMatchObject({ codigo: "verificacao_final" });
    expect(b.linhas.size).toBe(58);
    expect(b.comandos).toContain("rollback");
  });
});

describe("demanda ampliada: reverter", () => {
  it("remove exclusivamente os 128 ids novos e devolve o banco ao estado original", async () => {
    const b = new BancoSimulado();
    await gravar(b);
    const r = await reverter(b);
    expect(r.removidos).toBe(128);
    expect(b.linhas.size).toBe(58);
    expect(estadoDoBanco(b)).toBe(estadoDoBanco(new BancoSimulado()));
    expect(r.depois).toMatchObject({ originais: { presentes: 58, diferentes: [] }, novos: { presentes: 0 } });
  });

  it("não remove linhas desconhecidas (por exemplo, sinais criados por outra pessoa)", async () => {
    const b = new BancoSimulado();
    await gravar(b);
    const alheia = { ...LINHAS_ORIGINAIS[0]!, id: "00000000-0000-5000-8000-000000000001", region: "Moema" };
    b.linhas.set(String(alheia.id), alheia);
    const r = await reverter(b);
    expect(r.removidos).toBe(128);
    expect(b.linhas.get(String(alheia.id))).toEqual(alheia);
    expect(b.linhas.size).toBe(59);
  });

  it("não apaga um sinal novo que foi alterado depois da gravação: preserva e informa", async () => {
    const b = new BancoSimulado();
    await gravar(b);
    b.linhas.set(IDS_NOVOS[7]!, { ...LINHAS_NOVAS[7]!, budget_cents: 99900 });
    b.linhas.set(IDS_NOVOS[20]!, { ...LINHAS_NOVAS[20]!, people: 9 });
    const r = await reverter(b);
    expect(r.removidos).toBe(126);
    expect(r.preservadosPorDivergencia.sort()).toEqual([IDS_NOVOS[7]!, IDS_NOVOS[20]!].sort());
    expect(b.linhas.get(IDS_NOVOS[7]!)).toMatchObject({ budget_cents: 99900 });
    expect(b.linhas.get(IDS_NOVOS[20]!)).toMatchObject({ people: 9 });
    expect(b.linhas.size).toBe(60);
    for (const o of LINHAS_ORIGINAIS) expect(b.linhas.get(String(o.id))).toEqual(o);
  });

  it("é idempotente e recusa agir se os originais não estiverem íntegros", async () => {
    const b = new BancoSimulado();
    expect((await reverter(b)).removidos).toBe(0);
    await gravar(b);
    await reverter(b);
    expect((await reverter(b)).removidos).toBe(0);
    b.linhas.delete(String(LINHAS_ORIGINAIS[1]!.id));
    await expect(reverter(b)).rejects.toMatchObject({ codigo: "originais_alterados" });
  });

  it("gravar, reverter e gravar de novo chega ao mesmo estado", async () => {
    const b = new BancoSimulado();
    await gravar(b);
    const cheio = estadoDoBanco(b);
    await reverter(b);
    await gravar(b);
    expect(estadoDoBanco(b)).toBe(cheio);
  });
});

describe("demanda ampliada: isolamento", () => {
  it("só emite instruções sobre demand_signals: nada de sessões, interesses, reservas ou experiências", async () => {
    const b = new BancoSimulado();
    await verificar(b);
    await gravar(b);
    await reverter(b);
    const sql = b.comandos.join("\n");
    expect(sql).toMatch(/demand_signals/);
    for (const tabela of ["workspaces", "consumers", "interests", "experiences", "experience_", "reservations", "restaurant_slots", "restaurants", "producers", "producer_invitations", "experience_proposals", "notifications", "ai_"])
      expect(sql).not.toContain(tabela);
  });

  it("diagnosticar e distribuir são puras", () => {
    const d = diagnosticar([...LINHAS_ORIGINAIS, ...LINHAS_NOVAS]);
    expect(d).toMatchObject({ totalNoBanco: 186, outros: 0 });
    expect(distribuir([...LINHAS_ORIGINAIS, ...LINHAS_NOVAS] as { region: string; activity: string }[]).regiao).toEqual({
      "Vila Madalena": 36, Pinheiros: 38, "Vila Mariana": 36, Moema: 28, "Itaim Bibi": 22, Santana: 26,
    });
  });
});

describe("demanda ampliada: trava do comando contra gravação acidental", () => {
  const rodar = (...args: string[]) =>
    spawnSync(process.execPath, ["scripts/seed-demanda.mjs", ...args], {
      encoding: "utf8",
      // Valores falsos: as travas saem antes de qualquer conexão.
      env: { ...process.env, DATABASE_URL: "postgres://nao-usado", DATABASE_URL_UNPOOLED: "postgres://nao-usado" },
      timeout: 20_000,
    });

  it.each([["--gravar"], ["--reverter"]])("%s sem confirmação sai com erro e não conecta", (acao) => {
    const r = rodar(acao);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("--confirmar-banco-compartilhado");
  });

  it("recusa --gravar junto com --reverter", () => {
    const r = rodar("--gravar", "--reverter", "--confirmar-banco-compartilhado");
    expect(r.status).toBe(2);
  });
});
