import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIPA | AI Pilot Assistance",
  description:
    "Plataforma de apoio operacional e inteligencia assistiva para aviacao. Decision support para organizacao, consulta contextual e rastreabilidade.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}