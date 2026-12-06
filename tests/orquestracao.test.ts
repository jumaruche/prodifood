import { describe, expect, it } from "vitest";
import { interesseAtendido, periodoDoInicio } from "@/domain/notificacoes";
import { afetaOProdutor, chaveDaOportunidade, remuneracaoDoProdutor, type Termos } from "@/domain/orquestracao";
import { validarPerfil, type PerfilDoProdutor } from "@/domain/produtorDaSessao";
import { COORDENADAS, distanciaKm, HORAS_SIMULADAS, RAIO_EM_KM } from "@/domain/radar";
import { inicioDoHorario } from "@/domain/horarios";
import { simular } from "@/domain/simulador";

const agora = new Date("2026-12-05T14:00:00Z"); // sábado, 11h em São Paulo

const perfil = (extra: Partial<PerfilDoProdutor> = {}): PerfilDoProdutor => ({
  nome: "Ateliê Barro Vivo",
  descricao: "",
  atividades: ["Cerâmica"],
  regioes: ["Pinheiros"],
  diasDaSemana: [3, 4],
  periodos: ["tarde"],
  duracaoMin: 90,
  minimo: 8,
  maximo: 12,
  cacheCents: 45000,
  custoVariavelCents: 2200,
  fornecemMateriais: true,
  infraestrutura: ["Mesa grande"],
  recebePropostas: true,
  ...extra,
});

describe("perfil do produtor", () => {
  it("aceita um perfil válido e normaliza listas", () => {
    const r = validarPerfil(perfil({ atividades: ["Cerâmica", "Cerâmica"], diasDaSemana: [4, 3], infraestrutura: [" Mesa grande ", ""] }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.perfil.atividades).toEqual(["Cerâmica"]);
      expect(r.perfil.diasDaSemana).toEqual([3, 4]);
      expect(r.perfil.infraestrutura).toEqual(["Mesa grande"]);
    }
  });
  it.each([
    [{ nome: "ab" }, "nome"],
    [{ atividades: [] }, "atividades"],
    [{ atividades: ["Skate"] }, "atividades"],
    [{ regioes: ["Lua"] }, "regioes"],
    [{ diasDaSemana: [] }, "agenda"],
    [{ diasDaSemana: [7] }, "agenda"],
    [{ periodos: ["madrugada"] }, "agenda"],
    [{ duracaoMin: 20 }, "duracao"],
    [{ duracaoMin: 180 }, "duracao"],
    [{ minimo: 13 }, "participantes"],
    [{ minimo: 0 }, "participantes"],
    [{ maximo: 500 }, "participantes"],
    [{ cacheCents: -1 }, "valores"],
    [{ custoVariavelCents: Number.NaN }, "valores"],
    [{ cacheCents: 5_000_001 }, "valores"],
    [{ infraestrutura: Array.from({ length: 9 }, (_, i) => `item ${i}`) }, "infraestrutura"],
  ] as [Partial<PerfilDoProdutor>, string][])("rejeita %j como %s", (extra, erro) => {
    const r = validarPerfil(perfil(extra));
    expect(r).toEqual({ ok: false, erro });
  });
});

const termos = (extra: Partial<Termos> = {}): Termos => ({
  restauranteSlug: "ipe",
  restaurante: "Café Demo Ipê",
  bairro: "Pinheiros",
  atividade: "Cerâmica",
  categoria: "Arte e artesanato",
  data: "2026-12-16",
  janelaInicio: "15:00",
  janelaFim: "17:00",
  minimo: 8,
  prazoHoras: 48,
  entrada: {
    precoCents: 13000,
    participantes: 10,
    capacidade: 12,
    alimentacaoCents: 2800,
    materiaisCents: 2200,
    materiaisInclusos: false,
    cacheCents: 45000,
    outrosCents: 0,
    taxaBps: 1200,
  },
  produtor: { slug: "sessao-x", nome: "Ateliê", fornecemMateriais: true, infraestrutura: [] },
  demanda: { interesses: 1, potencial: 2, medianaCents: 13000 },
  ociosidade: { ocupacaoHabitualPct: 30, vagasLivres: 12 },
  ...extra,
});

describe("termos da orquestração", () => {
  it("remuneração: cachê + custo variável por participante quando o produtor fornece materiais", () => {
    const t = termos();
    expect(remuneracaoDoProdutor(t, 8)).toBe(45000 + 2200 * 8);
    expect(remuneracaoDoProdutor(t, 12)).toBe(45000 + 2200 * 12);
    const casa = termos({ produtor: { ...t.produtor, fornecemMateriais: false } });
    expect(remuneracaoDoProdutor(casa, 12)).toBe(45000);
  });
  it("só reaprova com o produtor quando muda o que o afeta", () => {
    const a = termos();
    expect(afetaOProdutor(a, termos({ entrada: { ...a.entrada, precoCents: 15000 } }))).toBe(false);
    expect(afetaOProdutor(a, termos({ minimo: 9 }))).toBe(true);
    expect(afetaOProdutor(a, termos({ entrada: { ...a.entrada, capacidade: 10 } }))).toBe(true);
    expect(afetaOProdutor(a, termos({ entrada: { ...a.entrada, cacheCents: 40000 } }))).toBe(true);
    expect(afetaOProdutor(a, termos({ data: "2026-12-17" }))).toBe(true);
  });
  it("a chave da oportunidade é restaurante e atividade", () => {
    expect(chaveDaOportunidade("ipe", "Cerâmica")).toBe("ipe|Cerâmica");
  });
});

describe("interesse que virou realidade", () => {
  const interesse = { atividade: "Cerâmica", regiao: "Pinheiros", orcamentoCents: 13000, pessoas: 2, data: "2026-12-16", periodo: "tarde" };
  const exp = (extra = {}) => ({
    atividade: "Cerâmica",
    regiao: "Pinheiros",
    precoCents: 13000,
    livres: 12,
    inicio: inicioDoHorario("2026-12-16", "15:00"),
    ...extra,
  });
  it("casa quando atividade, região, orçamento, vagas, período e data batem", () => {
    expect(interesseAtendido(interesse, exp(), agora)).toBe(true);
  });
  it("aceita data próxima (até 7 dias) e o mesmo dia da semana", () => {
    expect(interesseAtendido(interesse, exp({ inicio: inicioDoHorario("2026-12-20", "15:00") }), agora)).toBe(true);
    expect(interesseAtendido(interesse, exp({ inicio: inicioDoHorario("2026-12-30", "15:00") }), agora)).toBe(true);
  });
  it.each([
    ["outra atividade", { atividade: "Pintura" }],
    ["outra região", { regiao: "Moema" }],
    ["acima do orçamento", { precoCents: 13001 }],
    ["sem vagas para o grupo", { livres: 1 }],
    ["outro período", { inicio: inicioDoHorario("2026-12-16", "19:00") }],
    ["data distante e dia da semana diferente", { inicio: inicioDoHorario("2026-12-31", "15:00") }],
    ["já passou", { inicio: inicioDoHorario("2026-12-04", "15:00") }],
  ])("não promete quando há %s", (_nome, extra) => {
    expect(interesseAtendido(interesse, exp(extra), agora)).toBe(false);
  });
  it("identifica o período pela janela", () => {
    expect(periodoDoInicio(inicioDoHorario("2026-12-16", "15:00"))).toBe("tarde");
    expect(periodoDoInicio(inicioDoHorario("2026-12-16", "12:00"))).toBe("tarde");
  });
});

describe("radar simulado", () => {
  it("distância entre bairros é simétrica e zero no mesmo bairro", () => {
    expect(distanciaKm("Pinheiros", "Pinheiros")).toBe(0);
    expect(distanciaKm("Pinheiros", "Moema")).toBeCloseTo(distanciaKm("Moema", "Pinheiros"), 6);
    expect(distanciaKm("Pinheiros", "Vila Madalena")).toBeLessThan(RAIO_EM_KM);
    expect(distanciaKm("Pinheiros", "Santana")).toBeGreaterThan(RAIO_EM_KM);
  });
  it("bairro desconhecido fica fora do raio", () => {
    expect(distanciaKm("Pinheiros", "Lugar nenhum")).toBe(Number.POSITIVE_INFINITY);
  });
  it("todo bairro tem coordenada e há quatro horas simuladas", () => {
    expect(Object.keys(COORDENADAS)).toHaveLength(6);
    expect(HORAS_SIMULADAS.map((h) => h.valor)).toEqual(["09:00", "12:15", "16:00", "19:30"]);
  });
});

describe("condições comerciais: materiais não são contados duas vezes", () => {
  it.each([true, false])("custos do restaurante = alimentação + materiais + cachê + taxa (produtor fornece materiais: %s)", (fornece) => {
    const t = termos({ produtor: { slug: "x", nome: "x", fornecemMateriais: fornece, infraestrutura: [] } });
    for (const n of [t.minimo, t.entrada.participantes, t.entrada.capacidade]) {
      const s = simular({ ...t.entrada, participantes: n })!;
      const partes = (t.entrada.alimentacaoCents + t.entrada.materiaisCents + s.taxaPorParticipanteCents) * n + t.entrada.cacheCents + t.entrada.outrosCents;
      expect(s.custosCents).toBe(partes);
      // O que o produtor recebe já está dentro desses custos: nunca soma por cima.
      const repasse = remuneracaoDoProdutor(t, n);
      expect(repasse).toBe(t.entrada.cacheCents + (fornece ? t.entrada.materiaisCents * n : 0));
      expect(repasse).toBeLessThanOrEqual(s.custosCents);
      expect(s.receitaCents - s.custosCents).toBe(s.contribuicaoCents);
    }
  });
  it("o ganho fixo do produtor é só o cachê; o reembolso muda com o público", () => {
    const t = termos();
    expect(remuneracaoDoProdutor(t, 12) - remuneracaoDoProdutor(t, 8)).toBe(4 * t.entrada.materiaisCents);
  });
});
