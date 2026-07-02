import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Memory Room — a small private place for your moments",
  description:
    "A private digital memory room for friends, couples, siblings, and close groups. No accounts, just a room code.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-body antialiased text-neutral-800 bg-white">
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
