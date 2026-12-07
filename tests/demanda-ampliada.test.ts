import { describe, expect, it, vi } from "vitest";
import { sinais as originais } from "../scripts/dados/crescer.mjs";
import { PARES_ORIGINAIS, PARES_VAZIOS, REGIOES_CONGELADAS, sinaisAmpliados as novos } from "../scripts/dados/demanda-ampliada.mjs";
import { COMBINACOES_ORIGINAIS } from "./dados/combinacoes-originais";
import { avaliarOportunidades, chaveDaCombinacao, type ResultadoDaCombinacao } from "./dados/oportunidades-simuladas";
import { agregarDemanda, type Sinal } from "@/domain/demanda";
import { BAIRROS } from "@/domain/filtros";
import { ATIVIDADES, PERIODOS } from "@/domain/vocabulario";

const comoSinal = (s: { region: string; activity: string; profileKey: string; people: number; budgetCents: number; weekday: number; period: string }): Sinal => ({
  perfil: s.profileKey,
  regiao: s.region,
  atividade: s.activity,
  pessoas: s.people,
  orcamentoCents: s.budgetCents,
  diaSemana: s.weekday,
  periodo: s.period as Sinal["periodo"],
  daSessao: false,
});
const todos = [...originais, ...novos];
const conta = (xs: { region: string }[]) => xs.reduce<Record<string, number>>((a, s) => ((a[s.region] = (a[s.region] ?? 0) + 1), a), {});

describe("demanda ampliada: dados", () => {
  it("soma 128 sinais aos 58 originais, com ids estáveis, únicos e sem colisão", () => {
    expect(originais).toHaveLength(58);
    expect(novos).toHaveLength(128);
    expect(todos).toHaveLength(186);
    expect(new Set(todos.map((s) => s.id)).size).toBe(186);
    expect(novos.every((s) => /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/.test(s.id))).toBe(true);
  });

  it("é determinística: gerar de novo produz exatamente os mesmos ids e valores", async () => {
    vi.resetModules();
    const outra = (await import("../scripts/dados/demanda-ampliada.mjs")).sinaisAmpliados;
    expect(outra).toEqual(novos);
  });

  it("respeita o vocabulário controlado, os bairros e os limites de valores", () => {
    for (const s of novos) {
      expect(BAIRROS).toContain(s.region);
      expect(ATIVIDADES).toContain(s.activity);
      expect(Object.keys(PERIODOS)).toContain(s.period);
      expect(Number.isInteger(s.weekday) && s.weekday >= 0 && s.weekday <= 6).toBe(true);
      expect(s.people >= 1 && s.people <= 4).toBe(true);
      expect(s.budgetCents >= 5000 && s.budgetCents <= 22000 && s.budgetCents % 1000 === 0).toBe(true);
      expect(s.synthetic).toBe(true);
    }
  });

  it("distribui 186 sinais pelos seis bairros e cobre as 18 atividades", () => {
    expect(conta(todos)).toEqual({ "Vila Madalena": 36, Pinheiros: 38, "Vila Mariana": 36, Moema: 28, "Itaim Bibi": 22, Santana: 26 });
    expect(conta(novos)).toEqual({ Pinheiros: 16, "Vila Mariana": 36, Moema: 28, "Itaim Bibi": 22, Santana: 26 });
    const porAtividade = todos.reduce<Record<string, number>>((a, s) => ((a[s.activity] = (a[s.activity] ?? 0) + 1), a), {});
    expect(Object.keys(porAtividade).sort()).toEqual([...ATIVIDADES].sort());
    expect(Math.min(...Object.values(porAtividade))).toBeGreaterThanOrEqual(4);
  });

  it("usa menos perfis fictícios que interesses, sem reaproveitar as chaves dos originais", () => {
    const chavesOriginais = new Set(originais.map((s) => s.profileKey));
    expect(novos.every((s) => !chavesOriginais.has(s.profileKey))).toBe(true);
    for (const regiao of new Set(novos.map((s) => s.region))) {
      const daRegiao = novos.filter((s) => s.region === regiao);
      expect(new Set(daRegiao.map((s) => s.profileKey)).size).toBeLessThan(daRegiao.length);
    }
  });
});

describe("demanda ampliada: preservação do que testes e jornadas dependem", () => {
  it("não toca nas regiões congeladas nem nos pares já existentes nem nos pares que precisam ficar vazios", () => {
    expect(novos.filter((s) => REGIOES_CONGELADAS.includes(s.region))).toEqual([]);
    const existentes = new Set(PARES_ORIGINAIS.map(([r, a]) => `${r}|${a}`));
    expect(existentes.size).toBe(11);
    expect(novos.filter((s) => existentes.has(`${s.region}|${s.activity}`))).toEqual([]);
    for (const [regiao, atividade] of PARES_VAZIOS) expect(todos.filter((s) => s.region === regiao && s.activity === atividade)).toEqual([]);
  });

  // Os testes de integração fixam estes números lendo o banco; valem com e sem a demanda ampliada.
  it.each([
    ["só os 58 originais", originais],
    ["os 186 sinais", todos],
  ])("Vila Madalena segue com 36 sinais e 31 consumidores (%s)", (_nome, conjunto) => {
    const d = agregarDemanda(conjunto.map(comoSinal), "Vila Madalena");
    expect(d.totais).toMatchObject({ interesses: 36, base: 36, novos: 0, consumidores: 31 });
    expect(d.atividades[0]).toMatchObject({ atividade: "Cerâmica", interesses: 12, potencial: 21, medianaCents: 12000 });
  });

  it.each([
    ["só os 58 originais", originais],
    ["os 186 sinais", todos],
  ])("a jornada prioritária (Cerâmica em Pinheiros) e os pares vazios dos testes seguem sem demanda de base (%s)", (_nome, conjunto) => {
    const sinais = conjunto.map(comoSinal);
    expect(agregarDemanda(sinais, "Pinheiros").atividades.map((d) => d.atividade)).not.toContain("Cerâmica");
    expect(agregarDemanda(sinais, "Pinheiros").atividades.map((d) => d.atividade)).not.toContain("Jazz");
    expect(agregarDemanda(sinais, "Moema").atividades.map((d) => d.atividade)).not.toContain("Cerâmica");
  });

  it("as 38 combinações comerciais originais não mudam: classificação, janela, produtor, mediana e vagas", () => {
    const antes = avaliarOportunidades(originais);
    const depois = avaliarOportunidades(todos);
    const linha = (o: ResultadoDaCombinacao): unknown[] => [
      o.casa, o.atividade, o.interesses, o.potencial, o.medianaCents, o.viabilidade, o.diaSemana, o.janela, o.produtor, o.minimo, o.livres,
    ];
    expect(COMBINACOES_ORIGINAIS).toHaveLength(38);
    expect(antes.map(linha)).toEqual(COMBINACOES_ORIGINAIS);
    const nasOriginais = new Set(antes.map(chaveDaCombinacao));
    expect(depois.filter((o) => nasOriginais.has(chaveDaCombinacao(o))).map(linha)).toEqual(COMBINACOES_ORIGINAIS);
  });
});

describe("demanda ampliada: cenários positivos e negativos", () => {
  const antes = avaliarOportunidades(originais);
  const depois = avaliarOportunidades(todos);
  const por = (casa: string, atividade: string) => depois.find((o) => o.casa === casa && o.atividade === atividade)!;
  const classes = (xs: ResultadoDaCombinacao[]) => xs.reduce<Record<string, number>>((a, o) => ((a[o.viabilidade] = (a[o.viabilidade] ?? 0) + 1), a), {});

  it("passa de 38 para 116 combinações e de 7 para os 15 restaurantes com oportunidade viável ou apertada", () => {
    expect(classes(antes)).toEqual({ viavel: 28, inviavel: 6, sem_produtor: 3, apertada: 1 });
    expect(classes(depois)).toEqual({ viavel: 81, inviavel: 13, sem_produtor: 15, apertada: 5, em_cartaz: 2 });
    const comOportunidade = (xs: ResultadoDaCombinacao[]) => new Set(xs.filter((o) => ["viavel", "apertada"].includes(o.viabilidade)).map((o) => o.casa));
    expect(comOportunidade(antes).size).toBe(7);
    expect(comOportunidade(depois).size).toBe(15);
    for (const bairro of BAIRROS) expect(depois.some((o) => o.bairro === bairro && o.viabilidade === "viavel")).toBe(true);
  });

  it("cenários viáveis em bairros que antes não tinham demanda", () => {
    expect(por("araca", "Cerâmica")).toMatchObject({ viabilidade: "viavel", produtor: "torno-livre", minimo: 10 });
    expect(por("sapucaia", "Chocolates")).toMatchObject({ viabilidade: "viavel", produtor: "confeitaria-nuvem", minimo: 6 });
    expect(por("jucara", "Cerâmica")).toMatchObject({ viabilidade: "viavel", produtor: "ceramista-terra" });
    expect(por("embauba", "Queijos")).toMatchObject({ viabilidade: "viavel", produtor: "coletivo-adega" });
    expect(por("ipe", "Harmonizações")).toMatchObject({ viabilidade: "viavel", produtor: "coletivo-adega", minimo: 6 });
  });

  it("cenários apertados: produtor ou casa quase no limite", () => {
    expect(por("guabiroba", "Cerâmica")).toMatchObject({ viabilidade: "apertada", produtor: "estudio-forma", minimo: 9 });
    expect(por("sapucaia", "Acústico")).toMatchObject({ viabilidade: "apertada", produtor: "duo-varanda" });
  });

  it("inviabilidade financeira: cachê alto, pouca vaga na casa ou preço que não cobre os custos", () => {
    expect(por("manaca", "Jazz")).toMatchObject({ viabilidade: "inviavel", produtor: "quarteto-brisa", minimo: 17 });
    expect(por("embauba", "Jazz")).toMatchObject({ viabilidade: "inviavel", produtor: "quarteto-brisa", minimo: 12 });
    // O produtor existe, mas com R$ 70 de orçamento o mínimo seria maior que a capacidade dele: sem compatível.
    expect(por("jucara", "Crochê")).toMatchObject({ viabilidade: "sem_produtor", produtor: null });
    expect(por("caju", "Doces")).toMatchObject({ viabilidade: "sem_produtor", produtor: null });
  });

  it("indisponibilidade: nenhum produtor na região ou agenda que não bate", () => {
    expect(por("guabiroba", "Pintura")).toMatchObject({ viabilidade: "sem_produtor" }); // ninguém atende Itaim Bibi
    expect(por("araca", "Harmonizações")).toMatchObject({ viabilidade: "sem_produtor" }); // sem produtor em Vila Mariana
    expect(por("araca", "Jazz")).toMatchObject({ viabilidade: "sem_produtor", diaSemana: 3 }); // pedido de quarta; o quarteto toca sexta e sábado
    expect(por("caju", "Gastronomia regional")).toMatchObject({ viabilidade: "sem_produtor" });
  });

  it("demanda insuficiente: poucos interesses e potencial abaixo do mínimo econômico", () => {
    expect(por("guabiroba", "Pintura")).toMatchObject({ interesses: 1, potencial: 2 });
    expect(por("araca", "Harmonizações")).toMatchObject({ interesses: 2, potencial: 4 });
    expect(por("jucara", "Atividades coletivas")).toMatchObject({ interesses: 2, potencial: 4, viabilidade: "viavel", minimo: 11 });
    const abaixo = (xs: ResultadoDaCombinacao[]) => xs.filter((o) => o.minimo !== null && o.potencial < o.minimo).length;
    expect(abaixo(antes)).toBe(15);
    expect(abaixo(depois)).toBe(46);
  });

  it("atividades já em cartaz pelo catálogo continuam coerentes com as experiências iniciais", () => {
    expect(por("sapucaia", "Harmonizações")).toMatchObject({ viabilidade: "em_cartaz" }); // Entre taças e sabores
    expect(por("buriti", "Pintura")).toMatchObject({ viabilidade: "em_cartaz" }); // Brunch & Pintura
  });
});
