import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { signatureFontVars } from "@/lib/signature-fonts";
import { SpellCheck } from "@/components/SpellCheck";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "MDT PIXELAR WL", template: "%s · MDT PIXELAR WL" },
  description: "Mobile Data Terminal du LSPD et du BCSO.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} ${signatureFontVars} h-full`}>
      <body className="h-full">
        {children}
        <SpellCheck />
      </body>
    </html>
  );
}
