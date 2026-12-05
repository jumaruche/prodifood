"use client";

import { useFormStatus } from "react-dom";

// Desabilita durante o envio para evitar cliques repetidos.
export function BotaoEnvio({
  children,
  className,
  enviando = "Aguarde…",
}: {
  children: React.ReactNode;
  className: string;
  enviando?: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:opacity-60`}>
      {pending ? enviando : children}
    </button>
  );
}
