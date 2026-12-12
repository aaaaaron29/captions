import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"], axes: ["opsz"] });
const sans = Source_Sans_3({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Captions",
  description: "Turn a voiceover into captions for Filmora.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#4a1420" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
