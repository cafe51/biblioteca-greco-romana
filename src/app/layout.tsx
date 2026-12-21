import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Newsreader } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Biblioteca de Ficção Clássica — Catálogo Greco-Romano",
  description:
    "Catálogo cronológico pessoal de literatura clássica da Antiguidade Greco-Romana — epopeias, romances, teatro, lírica, elegia, sátira, fábulas e mitografia — de Homero (c. 750 a.C.) a Coluto (c. 500 d.C.).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${cormorant.variable} ${newsreader.variable} ${inter.variable}`}
    >
      <body className="min-h-screen bg-[#F7F4EE] text-[#1E1B18] antialiased selection:bg-[#F7ECE9] selection:text-[#9E3F2E]">
        {children}
      </body>
    </html>
  );
}
