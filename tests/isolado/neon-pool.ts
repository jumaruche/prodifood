// Substitui "@neondatabase/serverless" SOMENTE na configuração isolada (vitest.isolado.config.ts).
// Todas as "conexões" são o mesmo PGlite em memória do arquivo de teste: não há rede nem DATABASE_URL.
import { obterBancoIsolado } from "./instancia";

export class Pool {
  // As opções do Neon (conexão, tamanho do pool) não se aplicam: há um único PGlite em memória.
  constructor(readonly opcoes?: unknown) {}
  get pglite() {
    return obterBancoIsolado();
  }
  async query(texto: string, parametros?: unknown[]) {
    const r = await this.pglite.query(texto, parametros);
    return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
  }
  async connect() {
    return { query: this.query.bind(this), release() {} };
  }
  async end() {}
}
