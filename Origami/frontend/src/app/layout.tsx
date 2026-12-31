import type { Metadata, Viewport } from "next";
import { Dela_Gothic_One, Familjen_Grotesk } from "next/font/google";
import "./globals.css";

const heading = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const body = Familjen_Grotesk({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Origami — Sketch it. Fold it into 3D.",
  description:
    "Turn 2D sketches and doodles into interactive, downloadable 3D models with AI. Draw, generate, and export GLB in seconds.",
  openGraph: {
    title: "Origami — Sketch it. Fold it into 3D.",
    description: "Turn 2D doodles into interactive 3D models with AI.",
    type: "website",
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#141414",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="font-sans font-medium bg-paper text-ink antialiased selection:bg-pink selection:text-ink">
        {children}
      </body>
    </html>
  );
}
