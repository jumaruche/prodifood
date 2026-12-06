// Radar Comer Fora (Incremento 5), SIMULADO. Não usa localização real, não monitora nada em segundo plano e
// não envia push: a pessoa escolhe uma região e um horário e o Radar mostra, em notificações dentro do app,
// o que existiria perto dali no banco sintético. Coordenadas e distâncias são sintéticas.
import { and, eq } from "drizzle-orm";
import type { Banco } from "@/db/cliente";
import { interests, menuItems, notifications, radarSettings, restaurants } from "@/db/schema";
import { BAIRROS } from "./filtros";
import { listarExperiencias, noCatalogo } from "./experiencias";
import { reais, diaDaData, hora as formatarHora } from "./formatos";
import { aceitaReserva, dataLocal, horaLocal, inicioDoHorario, montarHorarios, somarDias } from "./horarios";
import { criarNotificacao } from "./notificacoes";
import { horariosDoDia } from "./reservas";
import type { Sessao } from "./sessoes";

export const COORDENADAS: Record<string, { lat: number; lng: number }> = {
  Pinheiros: { lat: -23.567, lng: -46.693 },
  "Vila Madalena": { lat: -23.553, lng: -46.691 },
  "Vila Mariana": { lat: -23.589, lng: -46.634 },
  Moema: { lat: -23.6, lng: -46.667 },
  "Itaim Bibi": { lat: -23.585, lng: -46.678 },
  Santana: { lat: -23.499, lng: -46.629 },
};
export const RAIO_EM_KM = 3.5;
export const MAX_AVISOS_POR_DIA = 3;
export const HORAS_SIMULADAS = [
  { valor: "09:00", nome: "Manhã" },
  { valor: "12:15", nome: "Almoço" },
  { valor: "16:00", nome: "Tarde" },
  { valor: "19:30", nome: "Noite" },
] as const;
export type Modalidade = "tem_lugar" | "explore_onde_esta" | "almoco_sem_perder_tempo" | "experiencia_para_hoje";
export const NOMES_DAS_MODALIDADES: Record<Modalidade, string> = {
  tem_lugar: "Tem lugar para você",
  explore_onde_esta: "Explore onde você está",
  almoco_sem_perder_tempo: "Almoço sem perder tempo",
  experiencia_para_hoje: "Uma experiência para hoje",
};

export function distanciaKm(a: string, b: string): number {
  const p = COORDENADAS[a];
  const q = COORDENADAS[b];
  if (!p || !q) return Number.POSITIVE_INFINITY;
  const rad = (g: number) => (g * Math.PI) / 180;
  const h =
    Math.sin(rad(q.lat - p.lat) / 2) ** 2 + Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(rad(q.lng - p.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
const vagas = (n: number) => `${n} ${n === 1 ? "vaga livre" : "vagas livres"}`;
// O título publicado pode já citar o restaurante; nesse caso só o bairro é acrescentado.
const onde = (e: { titulo: string; restaurante: string; bairro: string }) =>
  e.titulo.includes(e.restaurante) ? ` (${e.bairro})` : ` em ${e.restaurante} (${e.bairro})`;
const descreverDistancia = (km: number) => (km < 0.5 ? "no mesmo bairro" : `a cerca de ${km.toFixed(1).replace(".", ",")} km (estimativa)`);

export interface ConfigDoRadar {
  ligado: boolean;
  regiao: string;
  hora: string;
}

export const diaSimulado = (agora: Date) => somarDias(dataLocal(agora), 1);

export async function lerRadar(banco: Banco, sessao: Sessao): Promise<ConfigDoRadar> {
  const [c] = await banco.select().from(radarSettings).where(eq(radarSettings.workspaceId, sessao.workspaceId));
  return {
    ligado: c?.enabled ?? false,
    regiao: c?.region && BAIRROS.includes(c.region) ? c.region : "Pinheiros",
    hora: c?.simulatedAt ? horaLocal(c.simulatedAt) : "12:15",
  };
}

export async function salvarRadar(banco: Banco, sessao: Sessao, cfg: ConfigDoRadar, agora: Date): Promise<boolean> {
  if (!BAIRROS.includes(cfg.regiao) || !HORAS_SIMULADAS.some((h) => h.valor === cfg.hora)) return false;
  const valores = {
    enabled: cfg.ligado,
    region: cfg.regiao,
    simulatedAt: inicioDoHorario(diaSimulado(agora), cfg.hora),
    updatedAt: agora,
  };
  await banco
    .insert(radarSettings)
    .values({ workspaceId: sessao.workspaceId, ...valores })
    .onConflictDoUpdate({ target: radarSettings.workspaceId, set: valores });
  return true;
}

export type SituacaoDoAviso = "enviada" | "ja_enviada" | "limite_diario";
export interface AvisoDoRadar {
  modalidade: Modalidade;
  titulo: string;
  texto: string;
  link: string;
  situacao: SituacaoDoAviso;
}
export type ResultadoDoRadar =
  | { estado: "desligado" }
  | { estado: "ok"; dia: string; hora: string; regiao: string; avisos: AvisoDoRadar[]; enviadasHoje: number; limite: number };

interface Candidato {
  modalidade: Modalidade;
  alvo: string;
  texto: string;
  link: string;
}

// Prioridade ao escolher quais avisos cabem no limite do dia: o mais específico para o momento vem primeiro.
const PRIORIDADE: Modalidade[] = ["almoco_sem_perder_tempo", "experiencia_para_hoje", "explore_onde_esta", "tem_lugar"];

// Com `leitura`, não cria avisos: descreve o dia simulado. `novas` lista as modalidades que a simulação anterior acabou de enviar;
// os demais avisos já existentes aparecem como "já avisado".
export async function rodarRadar(
  banco: Banco,
  sessao: Sessao,
  agora: Date,
  opcoes: { leitura?: boolean; novas?: string[] } = {},
): Promise<ResultadoDoRadar> {
  const cfg = await lerRadar(banco, sessao);
  if (!cfg.ligado) return { estado: "desligado" };
  const dia = diaSimulado(agora);
  const proximos = (await banco.select().from(restaurants))
    .map((r) => ({ r, km: distanciaKm(cfg.regiao, r.neighborhood) }))
    .filter((x) => x.km <= RAIO_EM_KM)
    .sort((a, b) => a.km - b.km || a.r.name.localeCompare(b.r.name));
  const registros = await horariosDoDia(banco, sessao, dia);
  const meusInteresses = await banco.select().from(interests).where(eq(interests.workspaceId, sessao.workspaceId));
  const orcamentoMaximo = meusInteresses.length ? Math.max(...meusInteresses.map((i) => i.budgetCents)) : null;
  const atividadesDeInteresse = new Set(meusInteresses.map((i) => i.activity));
  const comCardapio = new Set(
    (await banco.select({ id: menuItems.restaurantId }).from(menuItems).where(eq(menuItems.available, true))).map((m) => m.id),
  );

  const mesaPerto = (de: string, ate: string) => {
    for (const { r, km } of proximos) {
      if (orcamentoMaximo !== null && r.pricePerPersonCents > orcamentoMaximo) continue;
      const horarios = montarHorarios(
        r,
        dia,
        registros.filter((x) => x.restaurantId === r.id),
      );
      const slot = horarios.find((h) => h.hora >= de && h.hora <= ate && aceitaReserva(h, 2, agora));
      if (slot) return { r, km, slot };
    }
    return null;
  };
  const experiencias = (await listarExperiencias(banco, sessao, agora)).filter(
    (e) => noCatalogo(e, agora) && e.livres > 0 && distanciaKm(cfg.regiao, e.bairro) <= RAIO_EM_KM,
  );
  const ordenadas = [...experiencias].sort(
    (a, b) =>
      Number(atividadesDeInteresse.has(b.atividade)) - Number(atividadesDeInteresse.has(a.atividade)) ||
      distanciaKm(cfg.regiao, a.bairro) - distanciaKm(cfg.regiao, b.bairro) ||
      a.inicio.getTime() - b.inicio.getTime(),
  );

  const candidatos: Candidato[] = [];
  const reserva = (slug: string, hora: string, extra: Record<string, string> = {}) =>
    `/comer-fora/reservar?${new URLSearchParams({ restaurante: slug, data: dia, hora, pessoas: "2", ...extra })}`;

  // Almoço sem perder tempo: só entre 11h e 14h simuladas, com cardápio para pré-pedido.
  let restauranteDoAlmoco: string | null = null;
  if (cfg.hora >= "11:00" && cfg.hora <= "14:00") {
    const m = mesaPerto("12:00", "13:30");
    if (m && comCardapio.has(m.r.id)) {
      restauranteDoAlmoco = m.r.id;
      candidatos.push({
        modalidade: "almoco_sem_perder_tempo",
        alvo: m.r.slug,
        texto: `${m.r.name} (${descreverDistancia(m.km)}) tem mesa às ${formatarHora(m.slot.hora)} para 2 pessoas. Faça o pré-pedido e a comida pode ficar no ponto quando você chegar. Reserva inteligente, pagamento e transporte simulados.`,
        link: reserva(m.r.slug, m.slot.hora, { modo: "completo" }),
      });
    }
  }
  const hoje = ordenadas.find((e) => dataLocal(e.inicio) === dia);
  if (hoje)
    candidatos.push({
      modalidade: "experiencia_para_hoje",
      alvo: hoje.id,
      texto: `${hoje.titulo}${onde(hoje)}, ${diaDaData(dia)}, ${vagas(hoje.livres)} por ${reais(hoje.precoCents)}.`,
      link: `/comer-fora/experiencias/${hoje.ref}`,
    });
  const explore = ordenadas.find((e) => e.id !== hoje?.id);
  if (explore)
    candidatos.push({
      modalidade: "explore_onde_esta",
      alvo: explore.id,
      texto: `${explore.titulo}${onde(explore)}, ${diaDaData(dataLocal(explore.inicio))}, ${vagas(explore.livres)} por ${reais(explore.precoCents)}.`,
      link: `/comer-fora/experiencias/${explore.ref}`,
    });
  const lugar = mesaPerto(cfg.hora, "20:30");
  if (lugar && lugar.r.id !== restauranteDoAlmoco)
    candidatos.push({
      modalidade: "tem_lugar",
      alvo: lugar.r.slug,
      texto: `${lugar.r.name} (${descreverDistancia(lugar.km)}) tem mesa para 2 pessoas às ${formatarHora(lugar.slot.hora)}${orcamentoMaximo ? ", dentro do orçamento que você informou" : ""}.`,
      link: reserva(lugar.r.slug, lugar.slot.hora),
    });

  // Limite do dia simulado: no máximo 3 avisos do Radar, sem repetir o mesmo alvo.
  const existentes = await banco
    .select({ chave: notifications.dedupKey })
    .from(notifications)
    .where(and(eq(notifications.workspaceId, sessao.workspaceId), eq(notifications.kind, "radar")));
  const jaDoDia = existentes.filter((e) => e.chave.endsWith(`:${dia}`));
  let enviadas = jaDoDia.length;

  const avisos: AvisoDoRadar[] = [];
  for (const modalidade of PRIORIDADE) {
    const c = candidatos.find((x) => x.modalidade === modalidade);
    if (!c) continue;
    const chave = `radar:${c.modalidade}:${c.alvo}:${dia}`;
    const base = { modalidade: c.modalidade, titulo: NOMES_DAS_MODALIDADES[c.modalidade], texto: c.texto, link: c.link };
    const existente = jaDoDia.find((e) => e.chave === chave);
    if (existente) {
      avisos.push({ ...base, situacao: opcoes.novas?.includes(c.modalidade) ? "enviada" : "ja_enviada" });
      continue;
    }
    if (enviadas >= MAX_AVISOS_POR_DIA) {
      avisos.push({ ...base, situacao: "limite_diario" });
      continue;
    }
    if (opcoes.leitura) continue;
    const criada = await criarNotificacao(banco, sessao, {
      publico: "consumidor",
      tipo: "radar",
      chave,
      titulo: `${base.titulo} (simulação do Radar)`,
      texto: c.texto,
      link: c.link,
      dados: { modalidade: c.modalidade, dia, regiao: cfg.regiao, hora: cfg.hora },
      agora,
    });
    if (criada) enviadas += 1;
    avisos.push({ ...base, situacao: criada ? "enviada" : "ja_enviada" });
  }
  return { estado: "ok", dia, hora: cfg.hora, regiao: cfg.regiao, avisos, enviadasHoje: enviadas, limite: MAX_AVISOS_POR_DIA };
}
