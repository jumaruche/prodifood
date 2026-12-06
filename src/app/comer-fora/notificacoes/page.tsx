import { BotaoEnvio } from "@/components/BotaoEnvio";
import { Cabecalho } from "@/components/Cabecalho";
import { botaoSecundario } from "@/components/estilos";
import { Icone } from "@/components/Icone";
import { listarNotificacoes } from "@/domain/notificacoes";
import { diaCurto, horaCurta } from "@/domain/formatos";
import { marcarNotificacaoComoLida, marcarTodasAsNotificacoes } from "@/server/acoes-orquestracao";
import { comSessao } from "@/server/sessao";

export default async function Notificacoes() {
  const lista = await comSessao((banco, sessao) => listarNotificacoes(banco, sessao, "consumidor"));
  const naoLidas = lista.filter((n) => !n.readAt).length;
  return (
    <>
      <Cabecalho titulo="Notificações" voltar="/comer-fora" />
      <main className="flex flex-col gap-3 px-5 py-4">
        <p className="text-sm text-secundario">
          Avisos guardados nesta sessão. Só aparece aqui o que tem compatibilidade real com os seus interesses; nenhum aviso promete uma experiência que não existe.
        </p>
        {lista.length === 0 ? (
          <p className="rounded-2xl border border-linha bg-fundo p-4 text-sm">
            Nenhuma notificação ainda. Registre interesse em uma atividade e, quando uma experiência compatível for publicada, ela chega aqui.
          </p>
        ) : (
          <>
            {naoLidas > 0 && (
              <form action={marcarTodasAsNotificacoes}>
                <BotaoEnvio className={botaoSecundario}>Marcar todas como lidas ({naoLidas})</BotaoEnvio>
              </form>
            )}
            <ul className="flex flex-col gap-2">
              {lista.map((n) => (
                <li key={n.id}>
                  <form action={marcarNotificacaoComoLida}>
                    <input type="hidden" name="id" value={n.id} />
                    <input type="hidden" name="destino" value={n.link} />
                    <button
                      className={`flex w-full cursor-pointer gap-3 rounded-2xl border p-4 text-left ${n.readAt ? "border-linha bg-white" : "border-destaque/40 bg-rosa/40"}`}
                    >
                      <span className="mt-0.5 text-destaque">
                        <Icone nome="sino" />
                      </span>
                      <span className="flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-bold">{n.title}</span>
                          {!n.readAt && <span className="rounded-full bg-destaque px-2 py-0.5 text-[0.6875rem] font-bold text-white">nova</span>}
                        </span>
                        <span className="mt-1 block text-sm">{n.body}</span>
                        <span className="mt-1 block text-xs text-secundario">
                          {diaCurto(n.createdAt)}, {horaCurta(n.createdAt)}
                        </span>
                      </span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
