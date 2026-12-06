import { cartao, Titulo } from "@/components/parceiro/Blocos";
import { carregarAreaDoProdutor } from "@/domain/areaDoProdutor";
import { diaDaData, hora } from "@/domain/formatos";
import { ROTULO_DA_PROPOSTA, Selo } from "@/components/produtor/Termos";
import { comSessao } from "@/server/sessao";

export default async function Agenda() {
  const area = await comSessao((banco, sessao) => carregarAreaDoProdutor(banco, sessao, new Date()));
  const vivas = area.propostas.filter((p) => !["recusada_pelo_restaurante", "recusada_pelo_produtor", "expirada"].includes(p.status));
  const comprometidas = area.convites
    .filter((c) => c.status === "interessado" || c.status === "ajuste_solicitado")
    .filter((c) => !vivas.some((p) => p.invitationId === c.id));
  const linhas = [
    ...vivas.map((p) => ({ id: p.id, data: p.terms.data, ini: p.terms.janelaInicio, fim: p.terms.janelaFim, nome: `${p.terms.atividade} · ${p.terms.restaurante}`, selo: ROTULO_DA_PROPOSTA[p.status] ?? [p.status, ""] as [string, string] })),
    ...comprometidas.map((c) => ({ id: c.id, data: c.terms.data, ini: c.terms.janelaInicio, fim: c.terms.janelaFim, nome: `${c.terms.atividade} · ${c.terms.restaurante}`, selo: ["Aguardando decisão do restaurante", "bg-atencao-fundo text-atencao"] as [string, string] })),
  ].sort((a, b) => (a.data + a.ini).localeCompare(b.data + b.ini));
  return (
    <>
      <Titulo texto="Agenda" apoio="Datas reservadas para você. Uma data que aparece aqui não recebe outro convite no mesmo horário." />
      {linhas.length === 0 ? (
        <p className={`${cartao} text-sm`}>Agenda livre. Nada reservado no momento.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {linhas.map((l) => (
            <li key={l.id} className={`${cartao} flex flex-wrap items-center justify-between gap-2`}>
              <div>
                <p className="font-bold">{l.nome}</p>
                <p className="text-sm text-secundario">
                  {diaDaData(l.data)} · {hora(l.ini)} às {hora(l.fim)}
                </p>
              </div>
              <Selo rotulo={l.selo} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
