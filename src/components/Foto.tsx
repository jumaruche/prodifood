"use client";

import Image from "next/image";
import { useState } from "react";
import { Icone } from "./Icone";

interface Props {
  src: string | null;
  sizes: string;
  prioridade?: boolean;
  className?: string;
}

// Preenche o contêiner. Sem imagem, ou se ela não carregar, mostra um espaço neutro.
export function Foto({ src, sizes, prioridade, className = "object-cover" }: Props) {
  const [falhou, setFalhou] = useState<string | null>(null);

  if (!src || falhou === src)
    return (
      <span data-sem-foto aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-linha text-secundario">
        <Icone nome="talheres" tamanho={24} />
      </span>
    );

  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      quality={90}
      loading={prioridade ? "eager" : "lazy"}
      fetchPriority={prioridade ? "high" : "auto"}
      className={className}
      onError={() => setFalhou(src)}
    />
  );
}
