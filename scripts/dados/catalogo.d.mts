import type { menuItems, restaurants } from "../../src/db/schema";

export declare function idEstavel(texto: string): string;
export declare const restaurantes: (typeof restaurants.$inferSelect)[];
export declare const pratos: (typeof menuItems.$inferSelect)[];
