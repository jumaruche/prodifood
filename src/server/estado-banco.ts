import "server-only";
import { bancoConfigurado, comBanco } from "@/db/cliente";
import { workspaces } from "@/db/schema";
import { avaliarBanco } from "./saude";

// Lê a tabela criada pela primeira migration: confirma conexão e schema.
export function estadoBanco() {
  return avaliarBanco(
    bancoConfigurado()
      ? () => comBanco((banco) => banco.select({ id: workspaces.id }).from(workspaces).limit(1))
      : null,
  );
}
