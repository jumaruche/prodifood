import { connection } from "next/server";
import { estadoBanco } from "@/server/estado-banco";

export async function GET() {
  await connection();
  const banco = await estadoBanco();
  return Response.json(
    { banco },
    { status: banco === "conectado" ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
