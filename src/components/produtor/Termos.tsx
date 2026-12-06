import { diaDaData, hora, reais } from "@/domain/formatos";
import type { Termos } from "@/domain/orquestracao";
import { faixaDeRemuneracao } from "@/domain/areaDoProdutor";

export const ROTULO_DO_CONVITE: Record<string, [string, string]> = {
  enviado: ["Novo", "bg-rosa text-destaque-escuro"],
  visto: ["Visto", "bg-[#efecee] text-texto"],
  interessado: ["Interesse registrado", "bg-sucesso-fundo text-sucesso"],
  recusado: ["Recusado", "bg-[#efecee] text-texto"],
  ajuste_solicitado: ["Ajuste solicitado", "bg-atencao-fundo text-atencao"],
  expirado: ["Expirado", "bg-[#efecee] text-texto"],
  substituido: ["Encerrado", "bg-[#efecee] text-texto"],
};
export const ROTULO_DA_PROPOSTA: Record<string, [string, string]> = {
  aguardando_restaurante: ["Aguardando o restaurante", "bg-atencao-fundo text-atencao"],
  reaprovacao_do_produtor: ["Aguarda a sua nova aprovação", "bg-rosa text-destaque-escuro"],
  aguardando_produtor: ["Aprovada pelo restaurante", "bg-atencao-fundo text-atencao"],
  publicada: ["Publicada", "bg-sucesso-fundo text-sucesso"],
  recusada_pelo_restaurante: ["Recusada pelo restaurante", "bg-[#efecee] text-texto"],
  recusada_pelo_produtor: ["Recusada pelo produtor", "bg-[#efecee] text-texto"],
  bloqueada: ["Bloqueada na revalidação", "bg-rosa text-destaque-escuro"],
  expirada: ["Expirada", "bg-[#efecee] text-texto"],
};

export function Selo({ rotulo }: { rotulo: [string, string] }) {
  return <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${rotulo[1]}`}>{rotulo[0]}</span>;
}

function Item({ nome, valor }: { nome: string; valor: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-bold text-secundario">{nome}</dt>
      <dd className="text-sm">{valor}</dd>
    </div>
  );
}

// Termos comerciais completos, sempre calculados pelo sistema.
export function TermosComerciais({ t, quemVe }: { t: Termos; quemVe: "produtor" | "restaurante" }) {
  const f = faixaDeRemuneracao(t);
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Item nome="Restaurante" valor={`${t.restaurante} · ${t.bairro}`} />
      <Item nome="Atividade" valor={t.atividade} />
      <Item nome="Data" valor={diaDaData(t.data)} />
      <Item nome="Início e fim" valor={`${hora(t.janelaInicio)} às ${hora(t.janelaFim)}`} />
      <Item nome="Participantes" valor={`mínimo ${t.minimo} · máximo ${t.entrada.capacidade}`} />
      <Item nome="Cachê fixo (ganho do produtor)" valor={reais(t.entrada.cacheCents)} />
      <Item
        nome="Materiais"
        valor={
          t.produtor.fornecemMateriais
            ? `Fornecidos pelo produtor e reembolsados pela casa: ${reais(t.entrada.materiaisCents)} por participante (repasse de custo, não é ganho extra)`
            : `Providenciados pela casa (${reais(t.entrada.materiaisCents)} por participante, custo da casa)`
        }
      />
      <Item nome="Infraestrutura" valor={t.produtor.infraestrutura.length ? t.produtor.infraestrutura.join(", ") : "Nenhuma exigência registrada"} />
      <Item
        nome="Total a receber pelo produtor"
        valor={
          <>
            <strong>{`${reais(f.minima)} a ${reais(f.maxima)}`}</strong>
            <span className="block text-xs text-secundario">
              {t.produtor.fornecemMateriais
                ? `cachê ${reais(f.cache)} + reembolso de materiais ${reais(f.reembolsoMinimo)} a ${reais(f.reembolsoMaximo)} (do mínimo à lotação)`
                : `somente o cachê fixo`}
            </span>
          </>
        }
      />
      <Item nome="Preço ao consumidor (hipótese)" valor={`${reais(t.entrada.precoCents)} por pessoa`} />
      {quemVe === "produtor" ? (
        <Item nome="Demanda" valor={`${t.demanda.interesses} ${t.demanda.interesses === 1 ? "interesse" : "interesses"} em ${t.bairro}, orçamento mediano ${reais(t.demanda.medianaCents)}`} />
      ) : (
        <Item nome="Disponibilidade do produtor" valor="Confirmada pelo produtor para esta data e horário" />
      )}
    </dl>
  );
}

export const AVISO_CONDICIONAL =
  "Condicionado à aprovação do restaurante. O aceite não é contrato. O evento depende de atingir o mínimo de participantes até o prazo de confirmação; se não atingir, é cancelado.";
