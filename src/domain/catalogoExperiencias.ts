// Experiências demonstrativas iniciais. Datas relativas ao dia de acesso, para não vencerem
// durante a avaliação. A ocorrência é gravada no primeiro acesso da sessão, com as vagas
// retiradas das mesas, e a partir daí a data não muda.
import { PRAZO_PADRAO_EM_HORAS, prazoDeConfirmacao } from "./eventos";
import { inicioDoHorario, proximaData, somarDias, type RegistroDeHorario } from "./horarios";
import { horariosDeMesaNaJanela, sobrepoe } from "./janelas";

// Garante que o prazo de confirmação de uma ocorrência ainda não gravada esteja no futuro.
export const DIAS_DE_ANTECEDENCIA = 3;

export interface ModeloDeExperiencia {
  slug: string;
  titulo: string;
  atividade: string;
  restaurante: string;
  produtor: string;
  diaSemana: number;
  inicio: string;
  fim: string;
  precoCents: number;
  capacidade: number;
  participantesBase: number;
  minimo: number;
  imagem: string | null;
  descricao: string;
  incluso: string;
}

const modelo = (
  slug: string,
  titulo: string,
  atividade: string,
  restaurante: string,
  produtor: string,
  [diaSemana, inicio, fim]: [number, string, string],
  [reaisPorPessoa, capacidade, participantesBase, minimo]: [number, number, number, number],
  imagem: string | null,
  descricao: string,
  incluso: string,
): ModeloDeExperiencia => ({
  slug,
  titulo,
  atividade,
  restaurante,
  produtor,
  diaSemana,
  inicio,
  fim,
  precoCents: reaisPorPessoa * 100,
  capacidade,
  participantesBase,
  minimo,
  imagem,
  descricao,
  incluso,
});

export const MODELOS: readonly ModeloDeExperiencia[] = [
  modelo("jazz-a-luz-de-velas", "Jazz à luz de velas", "Jazz", "jatoba", "trio-sopro", [1, "20:00", "22:00"], [139, 18, 12, 10], "jazz",
    "Uma noite de jazz ao vivo à luz de velas, na mesa da cantina.", "Apresentação ao vivo e um prato de entrada."),
  modelo("mao-na-massa", "Mão na massa", "Massas", "manaca", "chef-farina", [3, "18:00", "20:00"], [119, 14, 5, 8], "aula-culinaria",
    "Aprenda a abrir massa fresca e jante o que preparou.", "Ingredientes, utensílios e avental fornecidos pelo chef; jantar do que você preparar."),
  modelo("brunch-e-pintura", "Brunch & Pintura", "Pintura", "buriti", "atelie-aquarela", [2, "10:00", "12:00"], [110, 12, 5, 6], "pintura",
    "Uma manhã de pintura em tela com brunch da casa.", "Tela, tintas e pincéis do ateliê; brunch da casa."),
  modelo("entre-tacas-e-sabores", "Entre taças e sabores", "Harmonizações", "sapucaia", "coletivo-adega", [4, "20:00", "22:00"], [149, 16, 10, 8], "harmonizacao",
    "Degustação guiada com harmonizações para a mesa.", "Seleção para degustação e tábua da casa."),
  modelo("cafe-e-croche", "Café & Crochê", "Crochê", "ipe", "atelie-ponto", [4, "15:00", "17:00"], [89, 10, 2, 5], "croche-cafe",
    "Uma tarde para aprender os primeiros pontos, com café na mesa.", "Linhas e agulhas do ateliê; café da casa."),
  modelo("sabores-de-sao-paulo", "Sabores de São Paulo", "Gastronomia regional", "cedro", "coletivo-memoria", [6, "10:00", "12:00"], [99, 20, 9, 8], "sao-paulo",
    "Uma conversa à mesa sobre pratos e histórias da cidade.", "Degustação de pratos regionais e condução do coletivo."),
  modelo("mesa-de-jogos", "Mesa de jogos", "Jogos de tabuleiro", "araca", "clube-tabuleiro", [1, "18:00", "20:00"], [69, 24, 10, 10], "mesa-de-jogos",
    "Noite de tabuleiro com mediação, para ir sozinho ou em grupo.", "Jogos e mediação; porção para compartilhar."),
  modelo("do-grao-a-xicara", "Do grão à xícara", "Cafés", "ipe", "torra-aurora", [5, "10:00", "12:00"], [79, 12, 7, 6], "degustacao-de-cafes",
    "Do grão ao preparo: provas de cafés conduzidas pela torrefação.", "Cafés para degustação e condução da torra."),
];

export const modeloPorSlug = (slug: string) => MODELOS.find((m) => m.slug === slug);

// Imagem de exibição de uma experiência: a do modelo vigente do catálogo, para que sessões já abertas, que gravaram a
// imagem anterior (ou nenhuma), mostrem o acervo atual sem alterar o banco. As demais usam a imagem gravada.
export const imagemDaExperiencia = (catalogSlug: string | null, gravada: string | null) =>
  (catalogSlug ? modeloPorSlug(catalogSlug)?.imagem : null) ?? gravada;

export function ocorrencia(m: ModeloDeExperiencia, agora: Date) {
  const data = proximaData(m.diaSemana, agora, DIAS_DE_ANTECEDENCIA);
  const inicio = inicioDoHorario(data, m.inicio);
  return {
    data,
    inicio,
    fim: inicioDoHorario(data, m.fim),
    prazo: prazoDeConfirmacao(inicio, PRAZO_PADRAO_EM_HORAS),
    situacao: m.participantesBase >= m.minimo ? ("confirmed" as const) : ("pending" as const),
  };
}

// Semanas examinadas quando a data prevista não tem vagas ou o produtor está ocupado.
export const SEMANAS_DE_BUSCA = 4;

export interface ExperienciaGravada {
  catalogSlug: string | null;
  restaurantId: string;
  producerId: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  status: "pending" | "confirmed" | "cancelled";
}

// Há ocorrência ativa no futuro, ou a data prevista agora já foi usada (mesmo cancelada).
export function temOcorrencia(m: ModeloDeExperiencia, gravadas: ExperienciaGravada[], agora: Date) {
  const prevista = ocorrencia(m, agora).inicio.getTime();
  return gravadas.some(
    (g) =>
      g.catalogSlug === m.slug &&
      (g.startsAt.getTime() === prevista || (g.status !== "cancelled" && g.startsAt > agora)),
  );
}

// Decide quais ocorrências gravar. A capacidade pode ficar menor que a do modelo quando mesas já
// reservadas ocupam o horário; abaixo do mínimo, passa para a semana seguinte.
export function planejarCatalogo<R extends { id: string; slug: string; slotCapacity: number }>(
  gravadas: ExperienciaGravada[],
  registros: (RegistroDeHorario & { restaurantId: string })[],
  restaurantes: R[],
  produtores: { id: string; slug: string }[],
  agora: Date,
) {
  const ocupadas = [...gravadas];
  return MODELOS.flatMap((m) => {
    const restaurante = restaurantes.find((r) => r.slug === m.restaurante);
    const produtor = produtores.find((p) => p.slug === m.produtor);
    if (!restaurante || !produtor || temOcorrencia(m, ocupadas, agora)) return [];
    const prevista = ocorrencia(m, agora);
    for (let semana = 0; semana < SEMANAS_DE_BUSCA; semana++) {
      const data = somarDias(prevista.data, 7 * semana);
      const inicio = inicioDoHorario(data, m.inicio);
      const fim = inicioDoHorario(data, m.fim);
      if (ocupadas.some((g) => g.catalogSlug === m.slug && g.startsAt.getTime() === inicio.getTime())) break;
      const simultaneas = ocupadas.filter(
        (g) => g.status !== "cancelled" && sobrepoe({ inicio: g.startsAt, fim: g.endsAt }, { inicio, fim }),
      );
      if (simultaneas.some((g) => g.producerId === produtor.id)) continue;
      const noRestaurante = simultaneas
        .filter((g) => g.restaurantId === restaurante.id)
        .reduce((t, g) => t + g.capacity, 0);
      const livresNasMesas = horariosDeMesaNaJanela(m).flatMap((hora) => {
        const quando = inicioDoHorario(data, hora).getTime();
        const r = registros.find((x) => x.restaurantId === restaurante.id && x.startsAt.getTime() === quando);
        return r ? [r.capacity - r.baseBooked - r.reservedSeats - r.allocatedSeats] : [];
      });
      const vagas = Math.min(m.capacidade, restaurante.slotCapacity - noRestaurante, ...livresNasMesas);
      if (vagas < Math.max(m.minimo, m.participantesBase)) continue;
      ocupadas.push({
        catalogSlug: m.slug,
        restaurantId: restaurante.id,
        producerId: produtor.id,
        startsAt: inicio,
        endsAt: fim,
        capacity: vagas,
        status: prevista.situacao,
      });
      return [
        {
          modelo: m,
          restaurante,
          produtorId: produtor.id,
          data,
          inicio,
          fim,
          prazo: prazoDeConfirmacao(inicio, PRAZO_PADRAO_EM_HORAS),
          situacao: prevista.situacao,
          vagas,
        },
      ];
    }
    return [];
  });
}
