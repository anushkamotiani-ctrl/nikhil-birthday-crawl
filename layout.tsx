import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nikhil's Birthday Crawl",
  description: "A premium, chaotic treasure hunt and pub golf game for Nikhil across Khar and Bandra West.",
  manifest: "/manifest.json"
};

export const viewport: Viewport = {
  themeColor: "#040817",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
