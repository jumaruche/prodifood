import { describe, expect, it } from "vitest";
import { restaurantes } from "../scripts/dados/catalogo.mjs";
import { produtores, sinais as base } from "../scripts/dados/crescer.mjs";
import { MODELOS, ocorrencia, planejarCatalogo, temOcorrencia, type ExperienciaGravada } from "@/domain/catalogoExperiencias";
import { agregarDemanda, type Sinal } from "@/domain/demanda";
import { avaliarEvento, impedimentoDeReserva, prazoPermitePublicar, type Evento } from "@/domain/eventos";
import { filtrarExperiencias, lerFiltrosDeExperiencia } from "@/domain/filtrosDeExperiencia";
import { dataLocal, diaDaSemana, ehData, inicioDoHorario, proximaData, somarDias } from "@/domain/horarios";
import { experienciaCompativel, interesseVencido, validarInteresse } from "@/domain/interesses";
import {
  disponibilidadeNaJanela,
  ehOciosa,
  horariosDeMesaNaJanela,
  janelaPorInicio,
  JANELAS,
  ocupacaoHabitual,
} from "@/domain/janelas";
import { combinarProdutores, type PedidoDeProdutor } from "@/domain/produtores";
import { emCartazDa, gerarPropostaPorModelo, jaOfertado, montarOportunidade, sugerirJanela } from "@/domain/propostas";
import { minimoAceito, simular, type EntradaSimulacao } from "@/domain/simulador";
import { verificarPublicacao, type PropostaParaPublicar } from "@/domain/validacaoDePublicacao";
import { experienciasDaViagem, INTERESSES_CULTURAIS, lerFiltrosDeViagem, restaurantesDaViagem, TEMAS_DE_VIAGEM } from "@/domain/viagem";
import { ATIVIDADES, CATEGORIAS } from "@/domain/vocabulario";

const agora = new Date("2026-12-05T14:00:00Z"); // sábado, 11h em São Paulo
const pitanga = restaurantes.find((r) => r.slug === "pitanga")!;
const sinais: Sinal[] = base.map((s) => ({
  perfil: s.profileKey,
  regiao: s.region,
  atividade: s.activity,
  pessoas: s.people,
  orcamentoCents: s.budgetCents,
  diaSemana: s.weekday,
  periodo: s.period as Sinal["periodo"],
  daSessao: false,
}));
const produtor = (slug: string) => produtores.find((p) => p.slug === slug)!;

const ceramica: EntradaSimulacao = {
  precoCents: 12000,
  participantes: 16,
  capacidade: 20,
  alimentacaoCents: 3500,
  materiaisCents: 2500,
  materiaisInclusos: false,
  cacheCents: 60000,
  outrosCents: 0,
  taxaBps: 1200,
};

const pedido: PedidoDeProdutor = {
  atividade: "Cerâmica",
  regiao: "Vila Madalena",
  diaSemana: 2,
  periodo: "tarde",
  precoCents: 12000,
  alimentacaoCents: 3500,
  taxaBps: 1200,
};

describe("datas", () => {
  it("recusa datas inexistentes e encontra o próximo dia da semana", () => {
    expect(ehData("2026-02-31")).toBe(false);
    expect(ehData("2026-12-15")).toBe(true);
    expect(proximaData(2, agora, 7)).toBe("2026-12-15");
    expect(proximaData(6, agora, 0)).toBe("2026-12-05");
  });
});

describe("simulador de viabilidade", () => {
  it("reproduz o cenário base aprovado em centavos", () => {
    const s = simular(ceramica)!;
    expect(s.taxaPorParticipanteCents).toBe(1440);
    expect(s.unitariaCents).toBe(4560);
    expect(s.receitaCents).toBe(192000);
    expect(s.contribuicaoCents).toBe(12960);
    expect(s.margemPercentual).toBeCloseTo(6.75);
    expect(s.minimoEconomico).toBe(14);
    expect(s.motivoInviavel).toBeNull();
  });

  it("bloqueia contribuição nula ou negativa e mínimo acima da capacidade", () => {
    expect(simular({ ...ceramica, precoCents: 6000 })!.motivoInviavel).toBe("contribuicao");
    const apertado = simular({ ...ceramica, precoCents: 7000 })!;
    expect(apertado.motivoInviavel).toBe("capacidade");
    expect(apertado.minimoEconomico).toBeGreaterThan(20);
  });

  it("não soma materiais já incluídos no cachê e limita participantes à capacidade", () => {
    const s = simular({ ...ceramica, materiaisInclusos: true, participantes: 50 })!;
    expect(s.unitariaCents).toBe(7060);
    expect(s.participantes).toBe(20);
  });

  it("permite apenas elevar o mínimo", () => {
    const s = simular(ceramica)!;
    expect(minimoAceito(s, 20, 13)).toBe(false);
    expect(minimoAceito(s, 20, 14)).toBe(true);
    expect(minimoAceito(s, 20, 20)).toBe(true);
    expect(minimoAceito(s, 20, 21)).toBe(false);
  });

  it("recusa entradas fracionárias, negativas ou fora dos limites", () => {
    expect(simular({ ...ceramica, precoCents: 100.5 })).toBeNull();
    expect(simular({ ...ceramica, cacheCents: -1 })).toBeNull();
    expect(simular({ ...ceramica, capacidade: 0 })).toBeNull();
    expect(simular({ ...ceramica, taxaBps: 10000 })).toBeNull();
    expect(simular({ ...ceramica, participantes: Number.NaN })).toBeNull();
  });

  it("trata custo fixo zero com mínimo de uma pessoa", () => {
    expect(simular({ ...ceramica, cacheCents: 0 })!.minimoEconomico).toBe(1);
  });
});

describe("demanda agregada", () => {
  it("separa interesses, consumidores únicos e participantes potenciais", () => {
    const d = agregarDemanda(sinais, "Vila Madalena");
    expect(d.totais).toMatchObject({ interesses: 36, novos: 0, consumidores: 31 });
    expect(d.atividades[0]).toMatchObject({
      atividade: "Cerâmica",
      interesses: 12,
      potencial: 21,
      medianaCents: 12000,
      preferencia: { diaSemana: 2, periodo: "tarde", quantidade: 7 },
    });
  });

  it("soma o interesse da sessão sem confundir com a base", () => {
    const novo: Sinal = { ...sinais[0]!, perfil: "sessao", daSessao: true };
    const d = agregarDemanda([...sinais, novo], "Vila Madalena");
    expect(d.totais).toMatchObject({ interesses: 37, base: 36, novos: 1, consumidores: 32 });
    expect(d.atividades[0]).toMatchObject({ interesses: 13, novos: 1 });
  });

  it("não mistura regiões e usa o vocabulário controlado", () => {
    expect(agregarDemanda(sinais, "Moema").atividades).toEqual([]);
    expect(base.every((s) => ATIVIDADES.includes(s.activity))).toBe(true);
    expect(produtores.flatMap((p) => p.activities).every((a) => ATIVIDADES.includes(a))).toBe(true);
    expect(ATIVIDADES.every((a) => produtores.some((p) => p.activities.includes(a)))).toBe(true);
  });
});

describe("interesses", () => {
  const valido = {
    atividade: "Cerâmica",
    regiao: "Vila Madalena",
    orcamento: 130,
    data: "2026-12-15",
    periodo: "tarde",
    pessoas: 2,
    confirmado: true,
  };

  it("exige confirmação e campos das listas", () => {
    expect(validarInteresse(valido, agora).ok).toBe(true);
    expect(validarInteresse({ ...valido, confirmado: false }, agora)).toEqual({ ok: false, erro: "sem_confirmacao" });
    expect(validarInteresse({ ...valido, atividade: "texto livre" }, agora).ok).toBe(false);
    expect(validarInteresse({ ...valido, regiao: "Centro" }, agora).ok).toBe(false);
    expect(validarInteresse({ ...valido, pessoas: 9 }, agora).ok).toBe(false);
    expect(validarInteresse({ ...valido, orcamento: 1001 }, agora).ok).toBe(false);
    expect(validarInteresse({ ...valido, orcamento: 100 }, agora).ok).toBe(true); // valor exato, sem faixa
  });

  it("recusa datas passadas ou distantes e reconhece interesse vencido", () => {
    expect(validarInteresse({ ...valido, data: "2026-12-04" }, agora)).toEqual({ ok: false, erro: "data_invalida" });
    expect(validarInteresse({ ...valido, data: "2027-06-01" }, agora).ok).toBe(false);
    expect(interesseVencido("2026-12-04", agora)).toBe(true);
    expect(interesseVencido("2026-12-05", agora)).toBe(false);
  });

  it("indica experiência compatível apenas com atividade, região, orçamento e vagas", () => {
    const i = { atividade: "Cerâmica", regiao: "Vila Madalena", orcamentoCents: 13000, pessoas: 2 };
    const e = { atividade: "Cerâmica", regiao: "Vila Madalena", precoCents: 12000, livres: 20, data: "2026-12-15" };
    expect(experienciaCompativel(i, e)).toBe(true);
    expect(experienciaCompativel(i, { ...e, precoCents: 14000 })).toBe(false);
    expect(experienciaCompativel(i, { ...e, livres: 1 })).toBe(false);
    expect(experienciaCompativel(i, { ...e, regiao: "Moema" })).toBe(false);
  });
});

describe("ociosidade e capacidade", () => {
  it("marca como ociosa a janela com pelo menos 40% livre", () => {
    expect(ehOciosa(60)).toBe(true);
    expect(ehOciosa(61)).toBe(false);
    expect(ocupacaoHabitual("pitanga", 2, "15:00")).toBe(18);
    expect(ocupacaoHabitual("jatoba", 0, "20:00")).toBe(76);
  });

  it("gera ocupação reproduzível para os demais restaurantes", () => {
    const a = ocupacaoHabitual("sapucaia", 3, "15:00");
    expect(ocupacaoHabitual("sapucaia", 3, "15:00")).toBe(a);
    expect(a).toBeGreaterThanOrEqual(10);
    expect(a).toBeLessThanOrEqual(96);
  });

  it("relaciona a janela com os horários de mesa que ela cobre", () => {
    expect(horariosDeMesaNaJanela(janelaPorInicio("15:00")!)).toEqual([]);
    expect(horariosDeMesaNaJanela(janelaPorInicio("18:00")!)).toEqual(["19:00", "19:30"]);
    expect(horariosDeMesaNaJanela(janelaPorInicio("20:00")!)).toEqual(["20:00", "20:30"]);
    expect(horariosDeMesaNaJanela(janelaPorInicio("10:00")!)).toEqual([]);
  });

  it("usa o horário mais restritivo durante toda a duração", () => {
    const janela = janelaPorInicio("18:00")!;
    const registro = {
      startsAt: inicioDoHorario("2026-12-15", "19:30"),
      capacity: 44,
      baseBooked: 40,
      reservedSeats: 1,
      allocatedSeats: 0,
    };
    const d = disponibilidadeNaJanela(pitanga, "2026-12-15", janela, [registro], []);
    expect(d.livres).toBe(3);
  });

  it("desconta experiências sobrepostas em janelas sem horário de mesa", () => {
    const janela = janelaPorInicio("15:00")!;
    expect(disponibilidadeNaJanela(pitanga, "2026-12-15", janela, [], []).livres).toBe(36);
    const outra = {
      inicio: inicioDoHorario("2026-12-15", "15:00"),
      fim: inicioDoHorario("2026-12-15", "17:00"),
      capacidade: 30,
    };
    expect(disponibilidadeNaJanela(pitanga, "2026-12-15", janela, [], [outra]).livres).toBe(6);
  });
});

describe("combinação de produtores", () => {
  it("recomenda quem fornece materiais e explica cada recusa", () => {
    const r = combinarProdutores(produtores, pedido);
    expect(r.map((a) => a.situacao)).toEqual(["compativel", "ressalva", "rejeitado", "rejeitado", "rejeitado"]);
    expect(r.slice(0, 2).map((a) => a.produtor.slug)).toEqual(["atelie-barro", "ceramista-terra"]);
    const por = (slug: string) => r.find((a) => a.produtor.slug === slug)!;
    expect(por("atelie-barro").minimoEstimado).toBe(14);
    expect(por("ceramista-terra").minimoEstimado).toBe(12);
    expect(por("estudio-forma").minimoEstimado).toBe(11);
    expect(por("estudio-forma").motivo).toBe("capacidade");
    expect(por("torno-livre").motivo).toBe("regiao");
    expect(por("coletivo-argila").motivo).toBe("disponibilidade");
    expect(r.every((a) => a.regras.length >= 4)).toBe(true);
  });

  it("rejeita quando o preço não cobre os custos variáveis", () => {
    const r = combinarProdutores(produtores, { ...pedido, precoCents: 5000 });
    expect(r.find((a) => a.produtor.slug === "atelie-barro")!.motivo).toBe("contribuicao");
  });
});

describe("oportunidades e proposta por modelo", () => {
  const demanda = agregarDemanda(sinais, "Vila Madalena").atividades;
  const doTema = (a: string) => sinais.filter((s) => s.regiao === "Vila Madalena" && s.atividade === a);
  const vagas = (data: string, janela: (typeof JANELAS)[number]) =>
    disponibilidadeNaJanela(pitanga, data, janela, [], []);

  it("sugere a janela ociosa que mais coincide com os pedidos", () => {
    expect(sugerirJanela("pitanga", "Arte e artesanato", doTema("Cerâmica"), agora)).toMatchObject({
      data: "2026-12-15",
      janela: { inicio: "15:00" },
      ocupacao: 18,
      interessesNaJanela: 7,
    });
    expect(sugerirJanela("pitanga", "Música ao vivo", doTema("Jazz"), agora)!.janela.inicio).toBe("20:00");
    expect(sugerirJanela("pitanga", "Oficinas culinárias", doTema("Massas"), agora)!.janela.inicio).toBe("18:00");
  });

  it("nunca sugere janela cheia, mesmo que seja a mais pedida", () => {
    const s = sugerirJanela("pitanga", "Degustação", doTema("Cafés"), agora)!;
    expect(ehOciosa(s.ocupacao)).toBe(true);
  });

  it("monta a oportunidade de cerâmica e o texto identificado como modelo", () => {
    const op = montarOportunidade(pitanga, demanda[0]!, sinais, produtores, vagas, agora)!;
    expect(op.escolhido!.produtor.slug).toBe("atelie-barro");
    expect(op).toMatchObject({ viabilidade: "viavel", minimo: 14 });
    const p = gerarPropostaPorModelo(pitanga, op, op.escolhido!.produtor);
    expect(p.origem).toBe("modelo");
    expect(p.titulo).toBe("Café & Cerâmica");
    expect(p.justificativa).toContain("12 interesses");
    expect(p.rejeitados.length).toBe(3);
  });

  it("não escolhe produtor que já tem evento no horário sugerido", () => {
    const barro = produtor("atelie-barro");
    const op = montarOportunidade(pitanga, demanda[0]!, sinais, produtores, vagas, agora, () => new Set([barro.id]))!;
    expect(op.escolhido!.produtor.slug).toBe("ceramista-terra");
    const ninguem = montarOportunidade(pitanga, demanda[0]!, sinais, produtores, vagas, agora, () => new Set(produtores.map((p) => p.id)))!;
    expect(ninguem).toMatchObject({ escolhido: null, viabilidade: "produtor_ocupado" });
    const semCadastro = montarOportunidade(pitanga, demanda[0]!, sinais, [], vagas, agora)!;
    expect(semCadastro.viabilidade).toBe("sem_produtor");
  });

  it("passa à semana seguinte quando os produtores compatíveis estão ocupados na data", () => {
    const todos = new Set(produtores.map((p) => p.id));
    const op = montarOportunidade(pitanga, demanda[0]!, sinais, produtores, vagas, agora, (data) =>
      data === "2026-12-15" ? todos : new Set(),
    )!;
    expect(op).toMatchObject({ viabilidade: "viavel", sugestao: { data: "2026-12-22" } });
  });

  const publicada = {
    ref: "x",
    titulo: "Café & Cerâmica",
    origem: "partner" as const,
    atividade: "Cerâmica",
    inicio: inicioDoHorario("2026-12-15", "15:00"),
    situacao: "pending",
  };

  it("não repete como nova a oportunidade já publicada e usa os interesses ainda sem oferta", () => {
    const emCartaz = emCartazDa([publicada], "Cerâmica", agora);
    expect(emCartaz).toMatchObject([{ diaSemana: 2, data: "2026-12-15", janela: { inicio: "15:00", periodo: "tarde" } }]);
    const antes = montarOportunidade(pitanga, demanda[0]!, sinais, produtores, vagas, agora)!;
    const op = montarOportunidade(pitanga, demanda[0]!, sinais, produtores, vagas, agora, undefined, emCartaz)!;
    expect(op.demanda.interesses).toBe(antes.demanda.interesses);
    expect(op.semOferta).toBe(antes.demanda.interesses - antes.sugestao.interessesNaJanela);
    expect(op.viabilidade).not.toBe("em_cartaz");
    expect(jaOfertado(emCartaz, op.sugestao.diaSemana, op.sugestao.janela.periodo)).toBe(false);
    expect(op.sugestao.interessesNaJanela).toBeGreaterThan(0);
  });

  it("marca como em cartaz quando nenhum outro horário tem interesse sem oferta", () => {
    const soDaTarde = sinais.filter((s) => s.atividade !== "Cerâmica" || (s.diaSemana === 2 && s.periodo === "tarde"));
    const op = montarOportunidade(pitanga, demanda[0]!, soDaTarde, produtores, vagas, agora, undefined, emCartazDa([publicada], "Cerâmica", agora))!;
    expect(op).toMatchObject({ viabilidade: "em_cartaz", escolhido: null, semOferta: 0, minimo: null });
  });

  it("reabre a oportunidade quando a publicação é cancelada ou já começou", () => {
    expect(emCartazDa([{ ...publicada, situacao: "cancelled" }], "Cerâmica", agora)).toEqual([]);
    expect(emCartazDa([publicada], "Cerâmica", inicioDoHorario("2026-12-16", "10:00"))).toEqual([]);
    expect(emCartazDa([publicada], "Jazz", agora)).toEqual([]);
  });
});

describe("condições de publicação", () => {
  const proposta: PropostaParaPublicar = {
    titulo: "Café & Cerâmica",
    descricao: "Uma tarde para modelar sua primeira peça.",
    incluso: "Materiais e café.",
    atividade: "Cerâmica",
    data: "2026-12-15",
    janela: janelaPorInicio("15:00")!,
    entrada: ceramica,
    minimo: 14,
    prazoHoras: 48,
  };
  const contexto = { regiao: "Vila Madalena", produtor: produtor("atelie-barro"), livresNaJanela: 36, produtorOcupado: false };
  const falhas = (p: Partial<PropostaParaPublicar>, c: Partial<typeof contexto> = {}) =>
    verificarPublicacao({ ...proposta, ...p }, { ...contexto, ...c }, agora)
      .verificacoes.filter((v) => !v.ok)
      .map((v) => v.codigo);

  it("aceita o cenário aprovado", () => {
    expect(verificarPublicacao(proposta, contexto, agora).ok).toBe(true);
  });

  it("aponta cada condição violada", () => {
    expect(falhas({ minimo: 10 })).toEqual(["minimo"]);
    expect(falhas({ entrada: { ...ceramica, precoCents: 6000 } })).toEqual(["viabilidade", "minimo"]);
    expect(falhas({}, { livresNaJanela: 10 })).toEqual(["capacidade_janela"]);
    expect(falhas({}, { produtorOcupado: true })).toEqual(["agenda"]);
    expect(falhas({ entrada: { ...ceramica, capacidade: 30 } })).toEqual(["capacidade_produtor"]);
    expect(falhas({ data: "2026-12-14" })).toEqual(["agenda"]);
    expect(falhas({ titulo: " " })).toEqual(["texto"]);
  });

  it("exige prazo a pelo menos 24 horas de agora", () => {
    // Domingo, 06/12 às 15h: com 48 h antes o prazo já teria passado.
    expect(falhas({ data: "2026-12-06" })).toEqual(["prazo"]);
    expect(falhas({ data: "2026-12-01" })).toContain("data");
    expect(prazoPermitePublicar(new Date(agora.getTime() + 24 * 3_600_000), agora)).toBe(true);
    expect(prazoPermitePublicar(new Date(agora.getTime() + 23 * 3_600_000), agora)).toBe(false);
  });
});

describe("estados do evento", () => {
  const evento: Evento = {
    situacao: "pending",
    inicio: new Date("2026-12-15T18:00:00Z"),
    prazo: new Date("2026-12-13T18:00:00Z"),
    prazoSimulado: false,
    minimo: 14,
    participantes: 2,
  };
  const depois = new Date("2026-12-14T00:00:00Z");

  it("confirma ao atingir o mínimo e volta a pendente se cair antes do prazo", () => {
    expect(avaliarEvento({ ...evento, participantes: 14 }, agora).situacao).toBe("confirmed");
    expect(avaliarEvento({ ...evento, situacao: "confirmed", participantes: 13 }, agora).situacao).toBe("pending");
  });

  it("cancela o pendente no fim do prazo, real ou simulado", () => {
    expect(avaliarEvento(evento, depois).situacao).toBe("cancelled");
    expect(avaliarEvento({ ...evento, prazoSimulado: true }, agora).situacao).toBe("cancelled");
  });

  it("mantém o confirmado depois do prazo e apenas sinaliza a queda", () => {
    expect(avaliarEvento({ ...evento, situacao: "confirmed" }, depois)).toEqual({ situacao: "confirmed", alerta: true });
    expect(avaliarEvento({ ...evento, situacao: "cancelled", participantes: 20 }, agora).situacao).toBe("cancelled");
  });

  it("controla quem ainda pode reservar", () => {
    const e = { ...evento, capacidade: 20 };
    expect(impedimentoDeReserva(e, 2, agora)).toBeNull();
    expect(impedimentoDeReserva(e, 19, agora)).toBe("sem_vagas");
    expect(impedimentoDeReserva(e, 2, depois)).toBe("prazo_encerrado");
    expect(impedimentoDeReserva({ ...e, situacao: "confirmed", participantes: 15 }, 2, depois)).toBeNull();
    expect(impedimentoDeReserva({ ...e, situacao: "cancelled" }, 2, agora)).toBe("evento_cancelado");
    expect(impedimentoDeReserva(e, 2, new Date("2026-12-16T00:00:00Z"))).toBe("horario_passado");
  });
});

describe("experiências iniciais", () => {
  it("são oito, com vagas, produtor e restaurante cadastrados", () => {
    expect(MODELOS).toHaveLength(8);
    for (const m of MODELOS) {
      expect(restaurantes.some((r) => r.slug === m.restaurante)).toBe(true);
      expect(produtores.some((p) => p.slug === m.produtor && p.activities.includes(m.atividade))).toBe(true);
      expect(m.participantesBase).toBeLessThan(m.capacidade);
    }
  });

  it("não vencem: em qualquer dia de acesso o prazo e o início estão no futuro", () => {
    for (let dia = 0; dia < 45; dia++) {
      for (const hora of ["00:01", "11:00", "23:59"]) {
        const quando = new Date(inicioDoHorario("2026-12-05", hora).getTime() + dia * 86_400_000);
        for (const m of MODELOS) {
          const o = ocorrencia(m, quando);
          expect(o.prazo > quando).toBe(true);
          expect(diaDaSemana(o.data)).toBe(m.diaSemana);
          expect(o.data > dataLocal(quando)).toBe(true);
        }
      }
    }
  });
});

describe("registro das experiências iniciais na capacidade compartilhada", () => {
  const casas = restaurantes.map((r) => ({ id: r.slug, slug: r.slug, slotCapacity: r.slotCapacity }));
  const quem = produtores.map((p) => ({ id: p.slug, slug: p.slug }));
  const jazz = MODELOS.find((m) => m.slug === "jazz-a-luz-de-velas")!;
  const { data } = ocorrencia(jazz, agora);
  const mesa = (hora: string, ocupadas: number) => ({
    restaurantId: "jatoba",
    startsAt: inicioDoHorario(data, hora),
    capacity: 36,
    baseBooked: ocupadas,
    reservedSeats: 0,
    allocatedSeats: 0,
  });
  const planoDoJazz = (gravadas: ExperienciaGravada[], registros: ReturnType<typeof mesa>[]) =>
    planejarCatalogo(gravadas, registros, casas, quem, agora).find((p) => p.modelo.slug === jazz.slug);
  const gravada = (extra: Partial<ExperienciaGravada>): ExperienciaGravada => ({
    catalogSlug: null,
    restaurantId: "pitanga",
    producerId: "trio-sopro",
    startsAt: inicioDoHorario(data, "20:00"),
    endsAt: inicioDoHorario(data, "22:00"),
    capacity: 10,
    status: "pending",
    ...extra,
  });

  it("planeja as oito na data prevista quando não há conflito, e nenhuma depois de gravadas", () => {
    const planos = planejarCatalogo([], [], casas, quem, agora);
    expect(planos).toHaveLength(8);
    expect(planos.every((p) => p.data === ocorrencia(p.modelo, agora).data && p.vagas === p.modelo.capacidade)).toBe(true);
    const gravadas = planos.map((p) =>
      gravada({ catalogSlug: p.modelo.slug, restaurantId: p.restaurante.id, producerId: p.produtorId, startsAt: p.inicio, endsAt: p.fim, capacity: p.vagas }),
    );
    expect(planejarCatalogo(gravadas, [], casas, quem, agora)).toHaveLength(0);
  });

  it("reduz a capacidade ao que as mesas deixam livre e muda de semana abaixo do necessário", () => {
    expect(planoDoJazz([], [mesa("20:00", 22)])).toMatchObject({ data, vagas: 14 });
    expect(planoDoJazz([], [mesa("20:00", 22), mesa("20:30", 24)])).toMatchObject({ data, vagas: 12 });
    expect(planoDoJazz([], [mesa("20:30", 25)])).toMatchObject({ data: somarDias(data, 7), vagas: 18 });
  });

  it("não usa produtor que já tem evento no horário", () => {
    expect(planoDoJazz([gravada({})], [])).toMatchObject({ data: somarDias(data, 7) });
    expect(planoDoJazz([gravada({ status: "cancelled" })], [])).toMatchObject({ data });
  });

  it("soma experiências simultâneas do mesmo restaurante", () => {
    const outra = gravada({ restaurantId: "jatoba", producerId: "outro", capacity: 30 });
    expect(planoDoJazz([outra], [])).toMatchObject({ data: somarDias(data, 7) });
  });

  it("não recria nem substitui uma data já usada, mesmo cancelada", () => {
    const cancelada = gravada({ catalogSlug: jazz.slug, restaurantId: "jatoba", status: "cancelled" });
    expect(temOcorrencia(jazz, [cancelada], agora)).toBe(true);
    expect(planoDoJazz([cancelada], [])).toBeUndefined();
  });
});

describe("busca de experiências", () => {
  const lista = [
    { atividade: "Cerâmica", categoria: "Arte e artesanato", bairro: "Vila Madalena", precoCents: 12000, inicio: inicioDoHorario("2026-12-15", "15:00"), livres: 3 },
    { atividade: "Jazz", categoria: "Música ao vivo", bairro: "Pinheiros", precoCents: 13900, inicio: inicioDoHorario("2026-12-14", "20:00"), livres: 6 },
  ];

  it("retorna somente o que atende a todos os filtros", () => {
    const buscar = (p: Record<string, string>) => filtrarExperiencias(lista, lerFiltrosDeExperiencia(p)).map((e) => e.atividade);
    expect(buscar({})).toEqual(["Cerâmica", "Jazz"]);
    expect(buscar({ tema: "Arte e artesanato" })).toEqual(["Cerâmica"]);
    expect(buscar({ tema: "Jazz", orcamento: "130" })).toEqual([]);
    expect(buscar({ periodo: "noite" })).toEqual(["Jazz"]);
    expect(buscar({ data: "2026-12-15", bairro: "Vila Madalena", pessoas: "4" })).toEqual([]);
    expect(buscar({ periodo: "tarde", pessoas: "3" })).toEqual(["Cerâmica"]);
  });

  it("descarta parâmetros fora das listas", () => {
    expect(lerFiltrosDeExperiencia({ tema: "<x>", bairro: "Centro", pessoas: "99", data: "2026-13-01" })).toEqual({
      tema: undefined, bairro: undefined, orcamento: undefined, data: undefined, periodo: undefined, pessoas: 2,
    });
  });
});

describe("modo viagem", () => {
  it("coloca cada cozinha em no máximo um tema e nenhum tema de lugares vazio", () => {
    const cozinhas = Object.values(TEMAS_DE_VIAGEM).flatMap((t) => [...t.cozinhas]);
    expect(new Set(cozinhas).size).toBe(cozinhas.length);
    for (const tema of ["sabores", "cantinas", "cafes"]) {
      expect(restaurantesDaViagem(restaurantes, lerFiltrosDeViagem({ tema })).length).toBeGreaterThan(0);
    }
    for (const c of INTERESSES_CULTURAIS) expect(c in CATEGORIAS).toBe(true);
  });

  it("filtra por região e orçamento, e o interesse leva às experiências", () => {
    const f = lerFiltrosDeViagem({ tema: "cantinas", bairro: "Pinheiros", orcamento: "80" });
    expect(restaurantesDaViagem(restaurantes, f).map((r) => r.slug)).toEqual(["jatoba"]);
    const g = lerFiltrosDeViagem({ tema: "cantinas", interesse: "Música ao vivo" });
    expect(g.tema).toBe("cultura");
    const lista = [
      { categoria: "Música ao vivo", bairro: "Pinheiros", precoCents: 13900 },
      { categoria: "Degustação", bairro: "Pinheiros", precoCents: 7900 },
      { categoria: "Arte e artesanato", bairro: "Pinheiros", precoCents: 5000 },
    ];
    expect(experienciasDaViagem(lista, g)).toEqual([lista[0]]);
    expect(experienciasDaViagem(lista, lerFiltrosDeViagem({ tema: "cultura", orcamento: "80" }))).toEqual([lista[1]]);
    expect(lerFiltrosDeViagem({ tema: "toString", bairro: "x", interesse: "x" })).toEqual({
      tema: "sabores", bairro: undefined, orcamento: undefined, interesse: undefined,
    });
  });
});
