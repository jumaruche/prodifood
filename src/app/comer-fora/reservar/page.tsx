import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { PlanoDaVisita, type PratoDoCardapio } from "@/components/PlanoDaVisita";
import { botaoPrincipal, botaoSecundario } from "@/components/estilos";
import { detalheDoRestaurante } from "@/domain/catalogo";
import { lerFiltros, type Parametros } from "@/domain/filtros";
import { diaDaData, hora, pessoas, reais } from "@/domain/formatos";
import { aceitaReserva } from "@/domain/horarios";
import { fotoDoPrato } from "@/domain/imagens";
import { lerPratos, PAGAMENTOS, TRANSPORTES, type Pagamento, type Transporte } from "@/domain/visita";
import { reservar } from "@/server/acoes";
import { comSessao } from "@/server/sessao";

const mensagens: Record<string, string> = {
  sem_vagas: "As vagas deste horário acabaram. Escolha outro horário.",
  horario_passado: "Este horário já começou. Escolha outro.",
  dados_invalidos: "Não foi possível validar o pedido. Escolha o horário novamente.",
  prato_indisponivel: "Um dos pratos ficou indisponível. Ajuste o pedido e confirme de novo.",
  cozinha_lotada: "A cozinha não comporta esses pratos neste horário. Reduza o pedido, escolha outro horário ou reserve só a mesa.",
};

export default async function RevisarReserva({ searchParams }: { searchParams: Promise<Parametros> }) {
  const parametros = await searchParams;
  const agora = new Date();
  const filtros = lerFiltros(parametros, agora);
  const slug = typeof parametros.restaurante === "string" ? parametros.restaurante : "";
  // Data e quantidade precisam ser exatamente as pedidas; não se confirma um valor substituído.
  if (filtros.data !== parametros.data || String(filtros.pessoas) !== parametros.pessoas)
    redirect("/comer-fora/explorar");
  const detalhe = await comSessao((banco, sessao) => detalheDoRestaurante(banco, sessao, slug, filtros.data, agora));
  const horario = detalhe?.horarios.find((h) => h.hora === parametros.hora);
  if (!detalhe || !horario) redirect("/comer-fora/explorar");
  const r = detalhe.restaurante;
  const volta = `/comer-fora/restaurantes/${r.slug}?data=${filtros.data}&pessoas=${filtros.pessoas}`;
  const livre = aceitaReserva(horario, filtros.pessoas, agora);
  const erro = typeof parametros.erro === "string" ? mensagens[parametros.erro] : undefined;
  const completo = parametros.modo === "completo";
  const chave = randomUUID();
  // Sem o pré-pedido, a mesma mesa pode ser reservada normalmente.
  const soMesa = `/comer-fora/reservar?${new URLSearchParams({ restaurante: r.slug, data: filtros.data, pessoas: String(filtros.pessoas), hora: horario.hora })}`;

  if (completo) {
    const lidos = lerPratos([parametros.prato ?? []].flat());
    const quantidades = Object.fromEntries((lidos ?? []).map((p) => [p.prato, p.quantidade]));
    const pagamento = PAGAMENTOS.find((p) => p === parametros.pagamento) ?? "local";
    const transporte = TRANSPORTES.find((t) => t === parametros.transporte) ?? "proprio";
    const pratos: PratoDoCardapio[] = detalhe.cardapio.map((p) => ({
      id: p.id,
      nome: p.name,
      precoCents: p.priceCents,
      preparoMin: p.prepMinutes,
      disponivel: p.available,
      foto: fotoDoPrato(p),
    }));
    return (
      <>
        <Cabecalho titulo="Planeje sua visita" voltar={volta} />
        <main className="flex flex-1 flex-col gap-4 px-5 py-5">
          {erro && (
            <p role="alert" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
              {erro}
            </p>
          )}
          {parametros.erro === "cozinha_lotada" && (
            <div className="flex flex-col gap-2">
              <Link href={volta} className={botaoSecundario}>
                Escolher outro horário
              </Link>
              <Link href={soMesa} className={botaoSecundario}>
                Reservar só a mesa
              </Link>
            </div>
          )}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">{r.name}</h2>
              <p className="text-sm text-secundario">
                {diaDaData(filtros.data)} · {hora(horario.hora)} · {pessoas(filtros.pessoas)} · {r.neighborhood}
              </p>
            </div>
            <Link href={volta} className="py-2 text-sm font-bold text-destaque">
              Alterar
            </Link>
          </div>
          <PlanoDaVisita
            restaurante={{ slug: r.slug, nome: r.name }}
            data={filtros.data}
            hora={horario.hora}
            pessoas={filtros.pessoas}
            inicio={horario.inicio.toISOString()}
            chave={chave}
            pratos={pratos}
            inicial={{ quantidades, pagamento: pagamento as Pagamento, transporte: transporte as Transporte }}
            livre={livre}
          />
          <p className="text-xs text-secundario">
            Protótipo demonstrativo: sem cobrança, sem cartão e sem corrida real. Os preços do cardápio são fictícios.
          </p>
        </main>
      </>
    );
  }

  const linhas = [
    ["Restaurante", r.name],
    ["Região", r.neighborhood],
    ["Data", diaDaData(filtros.data)],
    ["Horário", hora(horario.hora)],
    ["Grupo", pessoas(filtros.pessoas)],
    ["Estimativa de consumo", reais(r.pricePerPersonCents * filtros.pessoas)],
  ];

  return (
    <>
      <Cabecalho titulo="Revisar reserva" voltar={volta} />
      <main className="flex flex-1 flex-col gap-4 px-5 py-5">
        {erro && (
          <p role="alert" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
            {erro}
          </p>
        )}
        <dl className="rounded-2xl border border-linha px-4">
          {linhas.map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-4 border-b border-linha py-3 text-sm last:border-0">
              <dt className="text-secundario">{nome}</dt>
              <dd className="text-right font-bold">{valor}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-secundario">
          Reserva demonstrativa, sem pagamento. A estimativa usa o preço médio fictício por pessoa.
        </p>
        <div className="mt-auto flex flex-col gap-3">
          {livre ? (
            <form action={reservar}>
              <input type="hidden" name="restaurante" value={r.slug} />
              <input type="hidden" name="data" value={filtros.data} />
              <input type="hidden" name="hora" value={horario.hora} />
              <input type="hidden" name="pessoas" value={filtros.pessoas} />
              <input type="hidden" name="chave" value={randomUUID()} />
              <BotaoEnvio className={`${botaoPrincipal} cursor-pointer`} enviando="Confirmando…">
                Confirmar reserva
              </BotaoEnvio>
            </form>
          ) : (
            !erro && (
              <p role="status" className="rounded-xl bg-atencao-fundo p-3 text-sm font-semibold text-atencao">
                Este horário não tem mais vagas para o grupo.
              </p>
            )
          )}
          <Link
            href={`/comer-fora/reservar?${new URLSearchParams({ restaurante: r.slug, data: filtros.data, hora: horario.hora, pessoas: String(filtros.pessoas), modo: "completo" })}`}
            className={botaoSecundario}
          >
            Incluir pratos e transporte
          </Link>
          <Link href={volta} className={botaoSecundario}>
            Escolher outro horário
          </Link>
        </div>
      </main>
    </>
  );
}
