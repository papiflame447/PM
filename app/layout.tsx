import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "SenProp",
  description: "Institutional Trust Engine for property operations"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} min-h-screen bg-background font-sans`}>{children}</body>
    </html>
  );
}
