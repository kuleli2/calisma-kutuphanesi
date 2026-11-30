import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Space_Grotesk } from "next/font/google";
import { headers } from "next/headers";
import { Pwa } from "@/components/pwa";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-space-grotesk",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  title: "Yuvarlak Masa Şövalyeleri",
  description: "Kişisel yapay zekâ ajansı",
  applicationName: "Yuvarlak Masa",
  appleWebApp: { capable: true, title: "Yuvarlak Masa", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/192", apple: "/icons/180" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#111315",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Reading the nonce makes every page render per request, so each gets the CSP nonce.
  await headers();
  return (
    <html lang="tr" className={`${spaceGrotesk.variable} ${instrumentSerif.variable}`}>
      <body>
        <Pwa />
        {children}
      </body>
    </html>
  );
}
