import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "FK Review Link Gateway — Flipkart Review Permalink Extractor",
  description: "Extract Flipkart review permalinks instantly using product PIDs and index ranges. Generate, preview, copy, and open Flipkart review links in a clean paginated grid.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body
        className={`${outfit.variable} font-sans bg-slate-50 text-slate-900 dark:bg-[#08060c] dark:text-slate-100 min-h-screen transition-colors duration-300 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

