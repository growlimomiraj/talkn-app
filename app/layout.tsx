import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppProvider } from "@/lib/app";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DunyaTalk – Live voice rooms for language practice",
  description: "Free live voice rooms where people from every country practise speaking together. Listen first, speak when you are ready.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
