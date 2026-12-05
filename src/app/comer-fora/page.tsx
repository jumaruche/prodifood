import { EmConstrucao } from "@/components/EmConstrucao";

export default function Consumidor() {
  return (
    <EmConstrucao
      titulo="Consumidor"
      previsto={[
        "Busca por intenção, região e orçamento",
        "Reserva com pré-pedido opcional e transporte simulado",
        "Conclusão da visita e avaliação",
      ]}
    />
  );
}
