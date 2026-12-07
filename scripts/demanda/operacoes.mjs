// Operações sobre a demanda ampliada: verificar (somente leitura), gravar (idempotente) e reverter (só os ids novos).
// Recebem qualquer cliente com query(texto, parâmetros) -> { rows }: o do Neon, o do node-postgres ou um banco isolado.
// Nunca tocam em tabelas de sessão: só em demand_signals, que não é referenciada por nenhuma outra tabela.
import { sinais as originais } from "../dados/crescer.mjs";
import { sinaisAmpliados } from "../dados/demanda-ampliada.mjs";

const CAMPOS = ["id", "region", "activity", "profile_key", "people", "budget_cents", "weekday", "period", "synthetic"];

export const SQL = {
  lerTodos: `select ${CAMPOS.join(", ")} from demand_signals`,
  inserir: `insert into demand_signals (${CAMPOS.join(", ")})
    select r.id, r.region, r.activity, r.profile_key, r.people, r.budget_cents, r.weekday, r.period, r.synthetic
    from jsonb_to_recordset($1::jsonb) as r(id uuid, region text, activity text, profile_key text, people integer, budget_cents integer, weekday integer, period text, synthetic boolean)
    on conflict (id) do nothing
    returning id`,
  remover: "delete from demand_signals where id = any($1::uuid[]) returning id",
};

const paraLinha = (s) => ({
  id: s.id,
  region: s.region,
  activity: s.activity,
  profile_key: s.profileKey,
  people: s.people,
  budget_cents: s.budgetCents,
  weekday: s.weekday,
  period: s.period,
  synthetic: s.synthetic,
});
const assinatura = (l) => CAMPOS.map((c) => String(l[c])).join("|");

export const LINHAS_ORIGINAIS = originais.map(paraLinha);
export const LINHAS_NOVAS = sinaisAmpliados.map(paraLinha);
export const IDS_NOVOS = LINHAS_NOVAS.map((l) => l.id);

export class ErroDeDemanda extends Error {
  constructor(codigo, mensagem) {
    super(mensagem);
    this.codigo = codigo;
  }
}

// Compara o que há no banco com o que o código declara. Função pura.
export function diagnosticar(linhasDoBanco) {
  const porId = new Map(linhasDoBanco.map((l) => [l.id, l]));
  const confere = (esperadas) => {
    let presentes = 0;
    const diferentes = [];
    for (const e of esperadas) {
      const atual = porId.get(e.id);
      if (!atual) continue;
      presentes += 1;
      if (assinatura(atual) !== assinatura(e)) diferentes.push(e.id);
    }
    return { presentes, ausentes: esperadas.length - presentes, diferentes };
  };
  const conhecidos = new Set([...LINHAS_ORIGINAIS, ...LINHAS_NOVAS].map((l) => l.id));
  return {
    totalNoBanco: linhasDoBanco.length,
    originais: { esperados: LINHAS_ORIGINAIS.length, ...confere(LINHAS_ORIGINAIS) },
    novos: { esperados: LINHAS_NOVAS.length, ...confere(LINHAS_NOVAS) },
    outros: linhasDoBanco.filter((l) => !conhecidos.has(l.id)).length,
  };
}

export const originaisIntegros = (d) => d.originais.ausentes === 0 && d.originais.diferentes.length === 0;

// Distribuição de um conjunto de linhas, por região e por atividade.
export function distribuir(linhas) {
  const regiao = {};
  const atividade = {};
  for (const l of linhas) {
    regiao[l.region] = (regiao[l.region] ?? 0) + 1;
    atividade[l.activity] = (atividade[l.activity] ?? 0) + 1;
  }
  return { regiao, atividade };
}

async function lerTudo(cliente) {
  const { rows } = await cliente.query(SQL.lerTodos);
  return rows;
}

async function emTransacao(cliente, modo, trabalho) {
  await cliente.query(`begin${modo ? ` ${modo}` : ""}`);
  try {
    const resultado = await trabalho();
    await cliente.query("commit");
    return resultado;
  } catch (erro) {
    await cliente.query("rollback");
    throw erro;
  }
}

// Somente leitura: transação "read only". As instruções de escrita são apenas PLANEJADAS (explain, sem executar)
// para provar que o SQL é válido contra o esquema real sem alterar nada.
export async function verificar(cliente) {
  return emTransacao(cliente, "read only", async () => {
    const diagnostico = diagnosticar(await lerTudo(cliente));
    const faltantes = LINHAS_NOVAS.length - diagnostico.novos.presentes;
    const plano = {};
    for (const [nome, texto, parametro] of [
      ["inserir", SQL.inserir, JSON.stringify(LINHAS_NOVAS)],
      ["remover", SQL.remover, IDS_NOVOS],
    ]) {
      await cliente.query("savepoint plano");
      try {
        await cliente.query(`explain ${texto}`, [parametro]);
        plano[nome] = "ok";
      } catch (erro) {
        await cliente.query("rollback to savepoint plano");
        plano[nome] = `falhou: ${String(erro.message).slice(0, 120)}`;
      }
    }
    return { diagnostico, aInserir: faltantes, planoDoSql: plano };
  });
}

// Insere somente o que falta. Aborta, sem gravar nada, se os originais não estiverem íntegros
// ou se algum id novo existir com conteúdo diferente (alguém alterou: não sobrescrevemos).
export async function gravar(cliente) {
  return emTransacao(cliente, null, async () => {
    const antes = diagnosticar(await lerTudo(cliente));
    if (!originaisIntegros(antes))
      throw new ErroDeDemanda("originais_alterados", "Os 58 sinais originais não estão íntegros; nada foi gravado. Use db:seed para restaurá-los.");
    if (antes.novos.diferentes.length > 0)
      throw new ErroDeDemanda("novos_divergentes", "Há ids novos com conteúdo diferente do declarado; nada foi gravado.");
    const { rows } = await cliente.query(SQL.inserir, [JSON.stringify(LINHAS_NOVAS)]);
    const depois = diagnosticar(await lerTudo(cliente));
    if (!originaisIntegros(depois) || depois.novos.presentes !== LINHAS_NOVAS.length || depois.outros !== antes.outros)
      throw new ErroDeDemanda("verificacao_final", "A conferência final falhou; a transação foi desfeita.");
    return { inseridos: rows.length, antes, depois };
  });
}

// Remove exclusivamente os ids novos. Os originais e qualquer outra linha permanecem.
export async function reverter(cliente) {
  return emTransacao(cliente, null, async () => {
    const antes = diagnosticar(await lerTudo(cliente));
    if (!originaisIntegros(antes))
      throw new ErroDeDemanda("originais_alterados", "Os 58 sinais originais não estão íntegros; nada foi removido.");
    const { rows } = await cliente.query(SQL.remover, [IDS_NOVOS]);
    const depois = diagnosticar(await lerTudo(cliente));
    if (!originaisIntegros(depois) || depois.novos.presentes !== 0 || depois.outros !== antes.outros || depois.totalNoBanco !== antes.totalNoBanco - rows.length)
      throw new ErroDeDemanda("verificacao_final", "A conferência final falhou; a transação foi desfeita.");
    return { removidos: rows.length, antes, depois };
  });
}
