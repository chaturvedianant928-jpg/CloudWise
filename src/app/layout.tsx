import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise — Service-Model & Cost Advisor",
  description:
    "Compare IaaS, PaaS, SaaS, and on-premise costs on ABES Cloud and simulate 24-hour elastic scaling.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-[#05080f] text-slate-100">
        <Suspense
          fallback={
            <header className="no-print h-14 border-b border-white/[0.08] bg-[#080c14]/88" />
          }
        >
          <Navbar />
        </Suspense>
        <div className="flex-1">{children}</div>
        <footer className="no-print border-t border-white/[0.07] py-5 text-center text-xs text-slate-500">
          CloudWise · Problem 2 · Fundamental Cloud Computing (25VA302) · Simulated ABES Cloud rate card
        </footer>
      </body>
    </html>
  );
}
