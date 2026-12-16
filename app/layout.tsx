import type { Metadata, Viewport } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { profile } from "@/content/profile";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: `${profile.name} · ${profile.title}`,
  description: profile.oneLiner,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${profile.name} · ${profile.title}`,
    description: profile.oneLiner,
    type: "profile",
    url: "/",
    siteName: profile.name,
  },
  twitter: { card: "summary_large_image", title: `${profile.name} · ${profile.title}`, description: profile.oneLiner },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#0f1729" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} ${jetbrains.variable} antialiased`}>{children}</body>
    </html>
  );
}
