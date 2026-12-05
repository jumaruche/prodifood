import Link from "next/link";
import type { SituacaoDoEvento } from "@/domain/eventos";
import type { Experiencia } from "@/domain/experiencias";
import { diaCurto, horaCurta, reais } from "@/domain/formatos";
import { imagemDoAcervo } from "@/domain/imagens";
import { CATEGORIAS } from "@/domain/vocabulario";
import { Foto } from "./Foto";

const situacoes: Record<SituacaoDoEvento, [string, string]> = {
  pending: ["Aguardando mínimo", "bg-atencao-fundo text-atencao"],
  confirmed: ["Grupo confirmado", "bg-sucesso-fundo text-sucesso"],
  cancelled: ["Cancelada", "bg-linha text-texto"],
};

export const mensagensDeExperiencia: Record<string, string> = {
  sem_vagas: "Não há vagas suficientes para esse grupo.",
  horario_passado: "Esta experiência já começou.",
  prazo_encerrado: "O prazo de confirmação terminou e o grupo não fechou.",
  evento_cancelado: "Esta experiência foi cancelada.",
  data_mudou: "A data desta experiência demonstrativa mudou. Confira a nova data antes de reservar.",
  dados_invalidos: "Não foi possível validar o pedido.",
};

export function SituacaoDaExperiencia({ situacao }: { situacao: SituacaoDoEvento }) {
  const [nome, cor] = situacoes[situacao];
  return <span className={`inline-block w-fit rounded-full px-3 py-1 text-xs font-bold ${cor}`}>{nome}</span>;
}

export const quando = (e: { inicio: Date; fim: Date }) =>
  `${diaCurto(e.inicio)} · ${horaCurta(e.inicio)} às ${horaCurta(e.fim)}`;

export function resumoDeVagas(e: Pick<Experiencia, "livres" | "capacidade" | "participantes" | "minimo" | "situacao">) {
  const vagas = `${e.livres} ${e.livres === 1 ? "vaga livre" : "vagas livres"} de ${e.capacidade}`;
  const faltam = Math.max(0, e.minimo - e.participantes);
  return e.situacao === "confirmed" ? vagas : `${vagas} · ${faltam === 1 ? "falta" : "faltam"} ${faltam} para confirmar`;
}

export function CartaoDeExperiencia({ e, destaque }: { e: Experiencia; destaque?: string }) {
  return (
    <Link
      href={`/comer-fora/experiencias/${e.ref}`}
      className={`flex gap-3 rounded-2xl border p-3 ${destaque ? "border-2 border-destaque" : "border-linha"}`}
    >
      <span className="relative h-24 w-26 shrink-0 overflow-hidden rounded-xl bg-linha">
        <Foto src={imagemDoAcervo(e.imagem)} sizes="104px" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {destaque && <span className="text-xs font-bold text-destaque">{destaque}</span>}
        <span className="font-bold leading-tight">{e.titulo}</span>
        <span className="text-xs text-secundario">
          {e.restaurante} · {e.bairro}
        </span>
        <span className="text-xs text-secundario">{quando(e)}</span>
        <span className="text-sm font-bold">{reais(e.precoCents)} por pessoa</span>
        <span className="text-xs text-secundario">{resumoDeVagas(e)}</span>
      </span>
    </Link>
  );
}

// Barra de participantes com a marca do mínimo.
export function BarraDeParticipantes({
  participantes,
  minimo,
  capacidade,
}: {
  participantes: number;
  minimo: number;
  capacidade: number;
}) {
  const pct = (n: number) => `${Math.min(100, (n / capacidade) * 100)}%`;
  return (
    <div>
      <div
        role="img"
        aria-label={`${participantes} participantes de ${capacidade}; mínimo ${minimo}`}
        className="relative h-3 rounded-full bg-linha"
      >
        <span className="absolute inset-y-0 left-0 rounded-full bg-destaque" style={{ width: pct(participantes) }} />
        <span className="absolute -inset-y-1 w-0.5 bg-texto" style={{ left: pct(minimo) }} />
      </div>
      <p className="mt-1.5 text-xs text-secundario">
        {participantes} de {capacidade} lugares · mínimo {minimo} (traço)
      </p>
    </div>
  );
}

export type EstadoDaMinhaReserva =
  | "pendente"
  | "confirmada"
  | "cancelada_por_voce"
  | "cancelada_prazo"
  | "cancelada_restaurante";

export function situacaoDaMinhaReserva(r: {
  status: "active" | "cancelled";
  motivo: string | null;
  situacao: SituacaoDoEvento;
  motivoDoEvento: string | null;
}): EstadoDaMinhaReserva {
  if (r.status === "cancelled" && r.motivo === "consumidor") return "cancelada_por_voce";
  if (r.status === "cancelled" || r.situacao === "cancelled")
    return r.motivoDoEvento === "prazo" ? "cancelada_prazo" : "cancelada_restaurante";
  return r.situacao === "confirmed" ? "confirmada" : "pendente";
}

export function SeloDaMinhaReserva({ estado }: { estado: EstadoDaMinhaReserva }) {
  const [nome, cor] =
    estado === "confirmada"
      ? ["Confirmada", "bg-sucesso-fundo text-sucesso"]
      : estado === "pendente"
        ? ["Pendente", "bg-atencao-fundo text-atencao"]
        : ["Cancelada", "bg-linha text-texto"];
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${cor}`}>{nome}</span>;
}

export function OpcoesDeTema() {
  return (
    <>
      {Object.entries(CATEGORIAS).map(([categoria, atividades]) => (
        <optgroup key={categoria} label={categoria}>
          <option value={categoria}>Tudo de {categoria.toLowerCase()}</option>
          {atividades.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

export function AbasDeExplorar({ atual }: { atual: "experiencias" | "restaurantes" }) {
  const abas = [
    { chave: "experiencias", nome: "Experiências", href: "/comer-fora/experiencias" },
    { chave: "restaurantes", nome: "Restaurantes", href: "/comer-fora/explorar" },
  ];
  return (
    <nav aria-label="O que explorar" className="flex gap-2">
      {abas.map((a) => (
        <Link
          key={a.chave}
          href={a.href}
          aria-current={a.chave === atual ? "page" : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center rounded-full border text-sm font-bold ${a.chave === atual ? "border-destaque bg-destaque text-white" : "border-linha bg-white"}`}
        >
          {a.nome}
        </Link>
      ))}
    </nav>
  );
}

// Quem ocupa os lugares: só o consumidor conta como adesão.
export function composicao(e: { participantes: number; participantesBase: number; simulados: number }) {
  const consumidor = e.participantes - e.participantesBase - e.simulados;
  return [
    `${consumidor} do consumidor`,
    `${e.simulados} simulados`,
    ...(e.participantesBase > 0 ? [`${e.participantesBase} do grupo inicial fictício`] : []),
  ].join(" · ");
}
