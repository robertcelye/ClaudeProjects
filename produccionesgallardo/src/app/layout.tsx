import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["600", "700", "800"] });

const description =
  "Infraestructura técnica propia para eventos en Machala, El Oro y todo el Ecuador: audio line array, pantallas LED, tarimas certificadas y banda en vivo. Cotiza y agenda tu cita.";

export const metadata: Metadata = {
  title: { default: "Producciones Gallardo · Audio, Pantallas LED, Tarimas y Banda en Vivo", template: "%s · Producciones Gallardo" },
  description,
  applicationName: "Producciones Gallardo",
  keywords: ["sonido para eventos Machala", "pantallas LED El Oro", "tarimas", "banda en vivo", "line array", "producción de eventos Ecuador"],
  openGraph: {
    type: "website",
    locale: "es_EC",
    siteName: "Producciones Gallardo",
    title: "Producciones Gallardo · Producción técnica de eventos",
    description,
  },
  twitter: { card: "summary", title: "Producciones Gallardo", description },
};

export const viewport: Viewport = { themeColor: "#07070a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
