import React from "react";
import type { Metadata, Viewport } from "next";
import "../styles/globals.css";
import { AppShell } from "../components/AppShell";
import PwaRegister from "../components/PwaRegister";

export const metadata: Metadata = {
  title: "Gurukul AI — K-12 NCERT Learning Platform",
  description: "Next-Generation Class 5-10 NCERT AI Learning Companion & Socratic Tutor",
  manifest: "/manifest.json",
  icons: {
    icon: "/illustrations/chapter_overview.svg",
    apple: "/illustrations/chapter_overview.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="overflow-x-hidden max-w-full">
      <body className="antialiased min-h-screen max-w-full overflow-x-hidden bg-[#F5F6F8] text-slate-900">
        <PwaRegister />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
