import { EmConstrucao } from "@/components/EmConstrucao";

export default function Consumidor() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8">
      <EmConstrucao
        titulo="Ambiente do consumidor"
        previsto={[
          "Busca por intenção, região e orçamento",
          "Reserva com pré-pedido opcional e transporte simulado",
          "Conclusão da visita e avaliação",
        ]}
      />
    </main>
  );
}
