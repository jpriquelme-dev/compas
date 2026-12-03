import type { Metadata } from "next";
import { Caveat, Source_Sans_3, Yellowtail } from "next/font/google";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import "./globals.css";

const source = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
  display: "swap",
});

const yellowtail = Yellowtail({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-yellowtail",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Compás",
    template: "%s · Compás",
  },
  description: "Splitsheets, acuerdos, comprobantes, perfil con tus temas y adelantos de treinta segundos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${source.variable} ${yellowtail.variable} ${caveat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<div className="min-h-full" />}>
          <Shell>{children}</Shell>
        </Suspense>
      </body>
    </html>
  );
}
