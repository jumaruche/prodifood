// Experiências demonstrativas iniciais. Datas relativas ao dia de acesso, para não vencerem
// durante a avaliação. Quando alguém reserva, a ocorrência é gravada e a data deixa de mudar.
import { PRAZO_PADRAO_EM_HORAS, prazoDeConfirmacao } from "./eventos";
import { inicioDoHorario, proximaData } from "./horarios";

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
  modelo("brunch-e-pintura", "Brunch & Pintura", "Pintura", "buriti", "atelie-aquarela", [2, "10:00", "12:00"], [110, 12, 5, 6], "ceramica-pintura",
    "Uma manhã de pintura em tela com brunch da casa.", "Tela, tintas e pincéis do ateliê; brunch da casa."),
  modelo("entre-tacas-e-sabores", "Entre taças e sabores", "Harmonizações", "sapucaia", "coletivo-adega", [4, "20:00", "22:00"], [149, 16, 10, 8], "harmonizacao",
    "Degustação guiada com harmonizações para a mesa.", "Seleção para degustação e tábua da casa."),
  modelo("cafe-e-croche", "Café & Crochê", "Crochê", "ipe", "atelie-ponto", [4, "15:00", "17:00"], [89, 10, 2, 5], null,
    "Uma tarde para aprender os primeiros pontos, com café na mesa.", "Linhas e agulhas do ateliê; café da casa."),
  modelo("sabores-de-sao-paulo", "Sabores de São Paulo", "Gastronomia regional", "cedro", "coletivo-memoria", [6, "10:00", "12:00"], [99, 20, 9, 8], "sao-paulo",
    "Uma conversa à mesa sobre pratos e histórias da cidade.", "Degustação de pratos regionais e condução do coletivo."),
  modelo("mesa-de-jogos", "Mesa de jogos", "Jogos de tabuleiro", "araca", "clube-tabuleiro", [1, "18:00", "20:00"], [69, 24, 10, 10], null,
    "Noite de tabuleiro com mediação, para ir sozinho ou em grupo.", "Jogos e mediação; porção para compartilhar."),
  modelo("do-grao-a-xicara", "Do grão à xícara", "Cafés", "ipe", "torra-aurora", [5, "10:00", "12:00"], [79, 12, 7, 6], null,
    "Do grão ao preparo: provas de cafés conduzidas pela torrefação.", "Cafés para degustação e condução da torra."),
];

export const modeloPorSlug = (slug: string) => MODELOS.find((m) => m.slug === slug);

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
