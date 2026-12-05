import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "iFood Comer Fora — proposta conceitual",
  description: "Protótipo independente para case de avaliação, com dados sintéticos.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <div className="flex-1">{children}</div>
        <footer className="border-t border-neutral-200 bg-white px-4 py-3 text-center text-xs text-secundario">
          Proposta conceitual independente, sem vínculo oficial com o iFood. Dados sintéticos.
        </footer>
      </body>
    </html>
  );
}
