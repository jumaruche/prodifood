import { BotaoEnvio } from "@/components/BotaoEnvio";
import { botaoCompacto, cartao, Titulo } from "@/components/parceiro/Blocos";
import { Aviso } from "@/components/produtor/Avisos";
import { campo, rotulo } from "@/components/estilos";
import { produtorDaSessao } from "@/domain/produtorDaSessao";
import { BAIRROS } from "@/domain/filtros";
import { CATEGORIAS, DIAS_DA_SEMANA, PERIODOS } from "@/domain/vocabulario";
import { salvarPerfilDoProdutor } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

const marca = "flex min-h-11 items-center gap-2 rounded-xl border border-linha bg-fundo px-3 text-sm font-semibold";

export default async function Perfil({ searchParams }: { searchParams: Promise<{ aviso?: string; erro?: string }> }) {
  const { aviso, erro } = await searchParams;
  const p = await comSessao((banco, sessao) => produtorDaSessao(banco, sessao));
  // Sem perfil, o formulário já vem com valores de demonstração; nada é salvo até o envio.
  const v = {
    nome: p?.name ?? "",
    descricao: p?.description ?? "",
    atividades: p?.activities ?? ["Cerâmica"],
    regioes: p?.regions ?? ["Pinheiros", "Vila Madalena"],
    dias: p?.weekdays ?? [3, 4, 5, 6],
    periodos: p?.periods ?? ["tarde", "noite"],
    duracao: p?.durationMin ?? 90,
    minimo: p?.capacityMin ?? 8,
    maximo: p?.capacityMax ?? 12,
    cache: ((p?.feeCents ?? 45000) / 100).toString().replace(".", ","),
    custo: ((p?.materialCostCents ?? 2200) / 100).toString().replace(".", ","),
    materiais: p?.suppliesMaterials ?? true,
    infra: (p?.infrastructure ?? ["Mesa grande", "Pia por perto"]).join(", "),
    recebe: p?.acceptsProposals ?? true,
  };
  return (
    <>
      <Titulo texto="Meu perfil de produtor" apoio="Dados sintéticos desta sessão. Servem para o sistema encontrar restaurantes compatíveis; não há cadastro real nem documentos." />
      <Aviso codigo={aviso} erro={erro} />
      <form action={salvarPerfilDoProdutor} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={`${cartao} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Quem você é</h2>
          <label className={rotulo}>
            Nome
            <input name="nome" defaultValue={v.nome} required minLength={3} maxLength={60} className={campo} />
          </label>
          <label className={rotulo}>
            Descrição (opcional)
            <textarea name="descricao" defaultValue={v.descricao} maxLength={300} rows={3} className={`${campo} py-2`} />
          </label>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-xs font-semibold text-secundario">Atividades que você conduz</legend>
            {Object.entries(CATEGORIAS).map(([cat, itens]) => (
              <div key={cat} className="flex flex-col gap-1">
                <span className="text-xs font-bold">{cat}</span>
                <div className="flex flex-wrap gap-2">
                  {itens.map((a) => (
                    <label key={a} className={marca}>
                      <input type="checkbox" name="atividade" value={a} defaultChecked={v.atividades.includes(a)} /> {a}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
          <label className={rotulo}>
            Infraestrutura que você precisa (separe por vírgula)
            <input name="infraestrutura" defaultValue={v.infra} className={campo} />
          </label>
        </section>
        <section className={`${cartao} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Onde e quando</h2>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-xs font-semibold text-secundario">Regiões de atuação</legend>
            {BAIRROS.map((b) => (
              <label key={b} className={marca}>
                <input type="checkbox" name="regiao" value={b} defaultChecked={v.regioes.includes(b)} /> {b}
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-xs font-semibold text-secundario">Dias da semana</legend>
            {DIAS_DA_SEMANA.map((d, i) => (
              <label key={d} className={`${marca} capitalize`}>
                <input type="checkbox" name="dia" value={i} defaultChecked={v.dias.includes(i)} /> {d}
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-xs font-semibold text-secundario">Períodos</legend>
            {Object.entries(PERIODOS).map(([k, nome]) => (
              <label key={k} className={marca}>
                <input type="checkbox" name="periodo" value={k} defaultChecked={v.periodos.includes(k)} /> {nome}
              </label>
            ))}
          </fieldset>
          <div className="grid grid-cols-3 gap-3">
            <label className={rotulo}>
              Duração (min)
              <input name="duracao" type="number" inputMode="numeric" min={30} max={120} defaultValue={v.duracao} className={campo} />
            </label>
            <label className={rotulo}>
              Mínimo
              <input name="minimo" type="number" inputMode="numeric" min={1} max={200} defaultValue={v.minimo} className={campo} />
            </label>
            <label className={rotulo}>
              Máximo
              <input name="maximo" type="number" inputMode="numeric" min={1} max={200} defaultValue={v.maximo} className={campo} />
            </label>
          </div>
        </section>
        <section className={`${cartao} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Valores</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className={rotulo}>
              Cachê fixo (R$)
              <input name="cache" inputMode="decimal" defaultValue={v.cache} className={campo} />
            </label>
            <label className={rotulo}>
              Custo de materiais por participante (R$)
              <input name="custo" inputMode="decimal" defaultValue={v.custo} className={campo} />
            </label>
          </div>
          <label className={rotulo}>
            Materiais
            <select name="materiais" defaultValue={v.materiais ? "produtor" : "casa"} className={campo}>
              <option value="produtor">Eu forneço (a casa reembolsa o custo; não é ganho extra)</option>
              <option value="casa">O restaurante providencia</option>
            </select>
          </label>
        </section>
        <section className={`${cartao} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Receber propostas</h2>
          <label className={rotulo}>
            Disponibilidade
            <select name="recebe" defaultValue={v.recebe ? "sim" : "nao"} className={campo}>
              <option value="sim">Estou recebendo propostas</option>
              <option value="nao">Pausar: não enviar convites novos</option>
            </select>
          </label>
          <p className="text-xs text-secundario">
            Aceitar um convite não é contrato. O evento só é publicado depois que o restaurante aprova e você confirma, e só acontece se atingir o mínimo de participantes.
          </p>
          <BotaoEnvio className={`${botaoCompacto} w-fit`} enviando="Salvando…">
            {p ? "Salvar alterações" : "Criar meu perfil"}
          </BotaoEnvio>
        </section>
      </form>
    </>
  );
}
