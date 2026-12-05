// Falha se algum arquivo interno do repositório responder com conteúdo no ambiente publicado.
// Uso: node scripts/verificar-exposicao.mjs https://prodifood.vercel.app [outras URLs]
import { execFileSync } from "node:child_process";

const bases = process.argv.slice(2);
if (bases.length === 0) {
  console.error("Informe ao menos uma URL base.");
  process.exit(2);
}

// Tudo que está versionado e não é um ativo público deve ficar inacessível.
const versionados = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
  encoding: "utf8",
})
  .split("\n")
  .filter((f) => f && !f.startsWith("public/"));
const sempre = [".env", ".env.local", ".env.example", ".git/config", "vercel.json", "package.json"];
const caminhos = [...new Set([...versionados, ...sempre])].sort();

let expostos = 0;
let erros = 0;
let inconclusivos = 0;
for (const base of bases) {
  const contagem = {};
  for (const caminho of caminhos) {
    const url = `${base.replace(/\/$/, "")}/${encodeURI(caminho)}`;
    try {
      const resposta = await fetch(url, { redirect: "manual" });
      contagem[resposta.status] = (contagem[resposta.status] ?? 0) + 1;
      // Resposta do firewall não prova nada sobre o arquivo.
      if (resposta.headers.has("x-vercel-mitigated")) inconclusivos++;
      if (resposta.status >= 200 && resposta.status < 300) {
        expostos++;
        console.log(`EXPOSTO ${resposta.status} ${url}`);
      }
    } catch (erro) {
      erros++;
      console.log(`ERRO ${url}: ${erro.cause?.code ?? erro.message}`);
    }
  }
  console.log(`${base} -> ${caminhos.length} caminhos, por status: ${JSON.stringify(contagem)}`);
}

console.log(`Total exposto: ${expostos}. Inconclusivos (firewall): ${inconclusivos}. Erros de rede: ${erros}.`);
process.exit(expostos > 0 || erros > 0 || inconclusivos > 0 ? 1 : 0);
