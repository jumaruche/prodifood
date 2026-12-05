import { EmConstrucao } from "@/components/EmConstrucao";

export default function Parceiro() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <EmConstrucao
        titulo="Ambiente do restaurante"
        previsto={[
          "Ocupação e demanda agregada",
          "Proposta, simulação de viabilidade e publicação",
          "Painel da cozinha, chegada e conclusão da visita",
        ]}
      />
    </main>
  );
}
