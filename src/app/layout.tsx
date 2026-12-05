import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--fonte-figtree",
});

export const metadata: Metadata = {
  title: "iFood Comer Fora — proposta conceitual",
  description: "Protótipo independente para case de avaliação, com dados sintéticos.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={figtree.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-linha bg-white px-4 py-3 text-center text-xs text-secundario">
          Proposta conceitual independente, sem vínculo oficial com o iFood. Dados fictícios. Imagens
          ilustrativas, incluindo conteúdo gerado por IA, sem representar locais, pratos ou pessoas reais.
        </footer>
      </body>
    </html>
  );
}
