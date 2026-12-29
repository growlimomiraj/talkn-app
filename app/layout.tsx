import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { Analytics } from "@/lib/analytics";
import { AppProvider } from "@/lib/app";
import { pageMeta, SITE } from "@/lib/seo";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });
const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  ...pageMeta({
    title: "Free Voice Chat Rooms for Language Practice | DunyaTalk",
    description: "Practice speaking English and other languages in free live voice rooms with people from around the world. No download. Listen first, speak when you are ready.",
    path: "/",
  }),
};
export const viewport: Viewport = { themeColor: "#f5f6fb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <AppProvider>{children}</AppProvider>
        <Analytics />
      </body>
    </html>
  );
}
