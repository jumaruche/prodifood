export interface ClienteSql {
  query(texto: string, parametros?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}
export declare const SQL: { lerTodos: string; inserir: string; remover: string };
export declare const LINHAS_ORIGINAIS: Record<string, unknown>[];
export declare const LINHAS_NOVAS: Record<string, unknown>[];
export declare const IDS_NOVOS: string[];
export declare class ErroDeDemanda extends Error {
  codigo: string;
}
export interface Diagnostico {
  totalNoBanco: number;
  originais: { esperados: number; presentes: number; ausentes: number; diferentes: string[] };
  novos: { esperados: number; presentes: number; ausentes: number; diferentes: string[] };
  outros: number;
}
export declare function diagnosticar(linhasDoBanco: Record<string, unknown>[]): Diagnostico;
export declare function originaisIntegros(d: Diagnostico): boolean;
export declare function distribuir(linhas: { region: unknown; activity: unknown }[]): {
  regiao: Record<string, number>;
  atividade: Record<string, number>;
};
export declare function verificar(cliente: ClienteSql): Promise<{ diagnostico: Diagnostico; aInserir: number; planoDoSql: Record<string, string> }>;
export declare function gravar(cliente: ClienteSql): Promise<{ inseridos: number; antes: Diagnostico; depois: Diagnostico }>;
export declare function reverter(cliente: ClienteSql): Promise<{ removidos: number; preservadosPorDivergencia: string[]; antes: Diagnostico; depois: Diagnostico }>;
