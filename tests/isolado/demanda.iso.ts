// Demanda ampliada com SQL REAL em um banco PGlite isolado (migrations 0000..0006 aplicadas pelo migrador do drizzle).
// Não conecta ao banco compartilhado. Complementa tests/demanda-operacoes.test.ts (cliente simulado) e NÃO substitui
// a validação final no Neon (concorrência e transações: ver docs/29-demanda-ampliada.md).
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import type { Banco } from "@/db/cliente";
import { carregarPainel } from "@/domain/painel";
import { criarSessao, type Sessao } from "@/domain/sessoes";
import {
  diagnosticar,
  gravar,
  IDS_NOVOS,
  LINHAS_NOVAS,
  LINHAS_ORIGINAIS,
  reverter,
  SQL,
  verificar,
} from "../../scripts/demanda/operacoes.mjs";
import { COMBINACOES_ORIGINAIS } from "../dados/combinacoes-originais";
import { type BancoIsolado, contagens, criarBancoIsolado } from "./banco";

const AGORA = new Date("2026-12-07T15:00:00Z");
const bancos: BancoIsolado[] = [];
async function novoBanco() {
  const b = await criarBancoIsolado();
  bancos.push(b);
  return b;
}
afterAll(async () => {
  for (const b of bancos) await b.close();
});

type Linha = Record<string, unknown>;
const todas = async (b: BancoIsolado) => (await b.query<Linha>(SQL.lerTodos)).rows;
const ordenar = (ls: Linha[]) => [...ls].sort((x, y) => String(x.id).localeCompare(String(y.id)));
const esperadas = (ls: Linha[]) => ordenar(ls);

// Resumo (md5) de TODAS as tabelas públicas, exceto demand_signals: prova que nada mais foi tocado.
async function impressaoDasOutrasTabelas(b: BancoIsolado) {
  const { rows } = await b.query<{ table_name: string }>(
    `select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' and table_name <> 'demand_signals' order by 1`,
  );
  const saida: Record<string, string> = {};
  for (const { table_name } of rows) {
    const r = await b.query<{ h: string; n: number }>(
      `select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) as h, count(*)::int as n from "${table_name}" t`,
    );
    saida[table_name] = `${r.rows[0]!.n}:${r.rows[0]!.h}`;
  }
  return saida;
}

// Cria dados não relacionados: uma sessão completa (consumidores, interesses, experiências, vagas, produtor).
async function criarDadosNaoRelacionados(b: BancoIsolado) {
  const banco = drizzle(b, { schema }) as unknown as Banco;
  const sessao = await criarSessao(banco, AGORA);
  await carregarPainel(banco, sessao, "aroeira", AGORA);
  return sessao;
}

describe("banco isolado: preparo", () => {
  it("aplica as 7 migrations e carrega catálogo e os 58 sinais originais", async () => {
    const b = await novoBanco();
    const { rows } = await b.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public' order by 1`,
    );
    const tabelas = rows.map((r) => r.table_name);
    for (const t of ["demand_signals", "workspaces", "restaurants", "producers", "experiences", "interests", "producer_invitations", "experience_proposals", "notifications"])
      expect(tabelas).toContain(t);
    const migracoes = await b.query<{ n: number }>(`select count(*)::int as n from drizzle.__drizzle_migrations`);
    expect(migracoes.rows[0]!.n).toBe(7);
    expect(await contagens(b)).toMatchObject({ restaurantes: 15, produtores: 17, sinais: 58 });
    expect(ordenar(await todas(b))).toEqual(esperadas(LINHAS_ORIGINAIS));
  });
});

describe("banco isolado: verificar, gravar, repetir", () => {
  it("--verificar não grava nada e o SQL planejado é aceito pelo esquema", async () => {
    const b = await novoBanco();
    const antes = JSON.stringify(ordenar(await todas(b)));
    const r = await verificar(b);
    expect(r.planoDoSql).toEqual({ inserir: "ok", remover: "ok" });
    expect(r.aInserir).toBe(128);
    expect(JSON.stringify(ordenar(await todas(b)))).toBe(antes);
    // a transação somente leitura recusa escrita de verdade
    await b.query("begin read only");
    await expect(b.query(SQL.inserir, [JSON.stringify(LINHAS_NOVAS)])).rejects.toThrow(/read-only/);
    await b.query("rollback");
    expect((await todas(b)).length).toBe(58);
  });

  it("grava os 128 novos: 186 registros, originais idênticos, novos idênticos ao declarado", async () => {
    const b = await novoBanco();
    const r = await gravar(b);
    expect(r.inseridos).toBe(128);
    const linhas = await todas(b);
    expect(linhas).toHaveLength(186);
    expect(ordenar(linhas)).toEqual(esperadas([...LINHAS_ORIGINAIS, ...LINHAS_NOVAS]));
    expect(diagnosticar(linhas)).toMatchObject({ totalNoBanco: 186, outros: 0, originais: { presentes: 58, diferentes: [] }, novos: { presentes: 128, diferentes: [] } });
    const porRegiao = await b.query<{ region: string; n: number }>(`select region, count(*)::int as n from demand_signals group by 1 order by 1`);
    expect(Object.fromEntries(porRegiao.rows.map((x) => [x.region, x.n]))).toEqual({
      "Itaim Bibi": 22, Moema: 28, Pinheiros: 38, Santana: 26, "Vila Madalena": 36, "Vila Mariana": 36,
    });
  });

  it("reexecutar o seed é idempotente: 0 inseridos, nada muda, sem duplicados", async () => {
    const b = await novoBanco();
    await gravar(b);
    const estado = JSON.stringify(ordenar(await todas(b)));
    for (let i = 0; i < 3; i++) expect((await gravar(b)).inseridos).toBe(0);
    expect(JSON.stringify(ordenar(await todas(b)))).toBe(estado);
    const dup = await b.query<{ n: number }>(`select count(*)::int as n from (select id from demand_signals group by id having count(*) > 1) d`);
    expect(dup.rows[0]!.n).toBe(0);
  });
});

describe("banco isolado: recuperação de inserção parcial", () => {
  it("completa o que falta quando só parte dos novos existe (sem duplicar)", async () => {
    const b = await novoBanco();
    await b.query(SQL.inserir, [JSON.stringify(LINHAS_NOVAS.slice(0, 40))]); // 40 de 128 já gravados
    expect((await todas(b)).length).toBe(98);
    const r = await gravar(b);
    expect(r.inseridos).toBe(88);
    expect(ordenar(await todas(b))).toEqual(esperadas([...LINHAS_ORIGINAIS, ...LINHAS_NOVAS]));
  });

  it("uma falha no meio da gravação desfaz tudo (transação atômica) e a nova tentativa conclui", async () => {
    const b = await novoBanco();
    // Cliente que falha logo depois do INSERT, antes do commit: simula queda da conexão.
    let falhou = false;
    const instavel = {
      query: async (texto: string, p?: unknown[]) => {
        const r = await b.query<Linha>(texto, p);
        if (!falhou && texto.trim().startsWith("insert into demand_signals")) {
          falhou = true;
          throw new Error("conexão perdida");
        }
        return r;
      },
    };
    await expect(gravar(instavel)).rejects.toThrow(/conexão perdida/);
    expect(await todas(b)).toHaveLength(58); // nada ficou pela metade
    expect((await gravar(b)).inseridos).toBe(128);
    expect(await todas(b)).toHaveLength(186);
  });

  it("a conferência final desfaz a transação quando algo interfere (gatilho que apaga uma linha inserida)", async () => {
    const b = await novoBanco();
    await b.exec(`
      create function interferir() returns trigger language plpgsql as $$
      begin delete from demand_signals where id = new.id and profile_key like '%:B0'; return null; end $$;
      create trigger interferir after insert on demand_signals for each row execute function interferir();
    `);
    await expect(gravar(b)).rejects.toMatchObject({ codigo: "verificacao_final" });
    expect(await todas(b)).toHaveLength(58);
    await b.exec(`drop trigger interferir on demand_signals; drop function interferir();`);
    expect((await gravar(b)).inseridos).toBe(128);
  });

  it("recusa gravar se um original foi alterado ou se um id novo existe com outro conteúdo", async () => {
    const a = await novoBanco();
    await a.query(`update demand_signals set budget_cents = 1 where id = $1`, [LINHAS_ORIGINAIS[3]!.id]);
    await expect(gravar(a)).rejects.toMatchObject({ codigo: "originais_alterados" });
    expect(await todas(a)).toHaveLength(58);

    const b = await novoBanco();
    await b.query(SQL.inserir, [JSON.stringify(LINHAS_NOVAS.slice(0, 3))]);
    await b.query(`update demand_signals set people = 9 where id = $1`, [IDS_NOVOS[1]]);
    await expect(gravar(b)).rejects.toMatchObject({ codigo: "novos_divergentes" });
    expect(await todas(b)).toHaveLength(61);
  });
});

describe("banco isolado: reversão exclusiva", () => {
  it("remove somente os 128 novos: 58 originais íntegros e todas as outras tabelas intactas", async () => {
    const b = await novoBanco();
    await criarDadosNaoRelacionados(b);
    const outrasAntes = await impressaoDasOutrasTabelas(b);
    expect(Object.values(outrasAntes).some((v) => !v.startsWith("0:"))).toBe(true);
    await gravar(b);
    expect(await impressaoDasOutrasTabelas(b)).toEqual(outrasAntes); // gravar não toca em mais nada
    const r = await reverter(b);
    expect(r.removidos).toBe(128);
    expect(r.preservadosPorDivergencia).toEqual([]);
    expect(ordenar(await todas(b))).toEqual(esperadas(LINHAS_ORIGINAIS));
    expect(await impressaoDasOutrasTabelas(b)).toEqual(outrasAntes); // reverter também não
    expect(await contagens(b)).toMatchObject({ sinais: 58, sessoes: 1 });
  });

  it("é idempotente e permite gravar de novo, chegando ao mesmo estado", async () => {
    const b = await novoBanco();
    await gravar(b);
    const cheio = JSON.stringify(ordenar(await todas(b)));
    await reverter(b);
    expect((await reverter(b)).removidos).toBe(0);
    expect((await gravar(b)).inseridos).toBe(128);
    expect(JSON.stringify(ordenar(await todas(b)))).toBe(cheio);
  });

  it("não remove linhas alheias (outro id, inclusive na mesma região e atividade)", async () => {
    const b = await novoBanco();
    await gravar(b);
    const alheia = { ...LINHAS_NOVAS[0]!, id: "00000000-0000-5000-8000-0000000000aa", profile_key: "alheia:1" };
    await b.query(SQL.inserir, [JSON.stringify([alheia])]);
    const r = await reverter(b);
    expect(r.removidos).toBe(128);
    const sobra = await todas(b);
    expect(sobra).toHaveLength(59);
    expect(sobra.find((l) => l.id === alheia.id)).toEqual(alheia);
  });

  it("NÃO apaga um sinal novo modificado depois da gravação: preserva e informa", async () => {
    const b = await novoBanco();
    await gravar(b);
    await b.query(`update demand_signals set budget_cents = 99900 where id = $1`, [IDS_NOVOS[10]]);
    await b.query(`update demand_signals set period = 'manha' where id = $1 and period <> 'manha'`, [IDS_NOVOS[60]]);
    const alterados = (await b.query<{ id: string }>(
      `select id from demand_signals where id = any($1::uuid[]) and (budget_cents = 99900 or period = 'manha')`,
      [[IDS_NOVOS[10], IDS_NOVOS[60]]],
    )).rows.length;
    const r = await reverter(b);
    expect(r.preservadosPorDivergencia).toContain(IDS_NOVOS[10]);
    expect(r.removidos).toBe(128 - r.preservadosPorDivergencia.length);
    expect(r.preservadosPorDivergencia.length).toBeGreaterThanOrEqual(1);
    expect(alterados).toBeGreaterThanOrEqual(1);
    const sobra = await todas(b);
    expect(sobra).toHaveLength(58 + r.preservadosPorDivergencia.length);
    expect(sobra.find((l) => l.id === IDS_NOVOS[10])).toMatchObject({ budget_cents: 99900 });
    expect(diagnosticar(sobra).originais).toMatchObject({ presentes: 58, diferentes: [] });
  });

  it("recusa agir se um original estiver alterado e não remove nada", async () => {
    const b = await novoBanco();
    await gravar(b);
    await b.query(`update demand_signals set people = 9 where id = $1`, [LINHAS_ORIGINAIS[0]!.id]);
    await expect(reverter(b)).rejects.toMatchObject({ codigo: "originais_alterados" });
    expect(await todas(b)).toHaveLength(186);
  });
});

describe("banco isolado: jornadas e cenários comerciais com o código real do painel", () => {
  // Uma única sessão de teste serve às leituras de antes e depois: a ocupação das vagas é a mesma nas duas.
  async function combinacoes(b: BancoIsolado, sessao: Sessao) {
    const banco = drizzle(b, { schema }) as unknown as Banco;
    const { rows: casas } = await b.query<{ slug: string; neighborhood: string }>(`select slug, neighborhood from restaurants order by slug`);
    const saida: Linha[] = [];
    for (const casa of casas) {
      const painel = await carregarPainel(banco, sessao, casa.slug, AGORA);
      for (const o of painel.oportunidades)
        saida.push({
          casa: casa.slug,
          bairro: casa.neighborhood,
          atividade: o.demanda.atividade,
          interesses: o.demanda.interesses,
          potencial: o.demanda.potencial,
          medianaCents: o.demanda.medianaCents,
          viabilidade: o.viabilidade,
          produtor: o.escolhido?.produtor.slug ?? null,
          minimo: o.minimo,
        });
    }
    return saida;
  }
  const classes = (xs: Linha[]) => xs.reduce<Record<string, number>>((a, o) => ((a[String(o.viabilidade)] = (a[String(o.viabilidade)] ?? 0) + 1), a), {});

  it("sessão nova: as 38 combinações originais são idênticas com 58 e com 186 sinais; surgem as novas; reverter volta ao início", async () => {
    const b = await novoBanco();
    const banco = drizzle(b, { schema }) as unknown as Banco;
    const sessao = await criarSessao(banco, AGORA);
    const chave = (o: Linha) => `${o.casa}|${o.atividade}`;

    const antes = await combinacoes(b, sessao);
    expect(antes).toHaveLength(38);
    // A demanda das 38 combinações é exatamente a do retrato (dados puros, independentes da ocupação da sessão).
    for (const [casa, atividade, interesses, potencial, mediana] of COMBINACOES_ORIGINAIS)
      expect(antes.find((o) => chave(o) === `${casa}|${atividade}`)).toMatchObject({ interesses, potencial, medianaCents: mediana });

    await gravar(b);
    const depois = await combinacoes(b, sessao);
    expect(depois).toHaveLength(116);
    const antesPorChave = new Map(antes.map((o) => [chave(o), JSON.stringify(o)]));
    const originaisDepois = depois.filter((o) => antesPorChave.has(chave(o)));
    expect(originaisDepois).toHaveLength(38);
    for (const o of originaisDepois) expect(JSON.stringify(o)).toBe(antesPorChave.get(chave(o))); // classificação, produtor, mínimo e demanda
    const comOportunidade = (xs: Linha[]) => new Set(xs.filter((o) => ["viavel", "apertada"].includes(String(o.viabilidade))).map((o) => o.casa));
    const abaixo = (xs: Linha[]) => xs.filter((o) => o.minimo !== null && Number(o.potencial) < Number(o.minimo)).length;
    expect([abaixo(antes), abaixo(depois)]).toEqual([15, 46]);
    // Números do caminho real (banco -> painel). A simulação sem banco de tests/demanda-ampliada.test.ts aproxima
    // a ocupação das vagas e difere em 2 das 38 combinações originais (ver docs/29).
    expect(classes(antes)).toEqual({ viavel: 27, inviavel: 8, sem_produtor: 3 });
    expect(classes(depois)).toEqual({ viavel: 79, inviavel: 15, sem_produtor: 15, apertada: 5, em_cartaz: 2 });
    expect(comOportunidade(antes).size).toBe(7);
    expect(comOportunidade(depois).size).toBe(15);

    // cenários nomeados, no caminho real (banco -> painel)
    const por = (casa: string, atv: string) => depois.find((o) => o.casa === casa && o.atividade === atv);
    expect(por("araca", "Cerâmica")).toMatchObject({ viabilidade: "viavel", produtor: "torno-livre", minimo: 10 });
    expect(por("manaca", "Jazz")).toMatchObject({ viabilidade: "inviavel", produtor: "quarteto-brisa", minimo: 17 });
    expect(por("guabiroba", "Pintura")).toMatchObject({ viabilidade: "sem_produtor", interesses: 1, potencial: 2 });
    expect(por("sapucaia", "Harmonizações")).toMatchObject({ viabilidade: "em_cartaz" });

    // reverter devolve exatamente as 38 combinações originais
    await reverter(b);
    expect(JSON.stringify(await combinacoes(b, sessao))).toBe(JSON.stringify(antes));
  });
});
