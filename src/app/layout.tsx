import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise — Service-Model & Cost Advisor",
  description:
    "Compare IaaS, PaaS, SaaS, and on-premise costs on ABES Cloud and simulate 24-hour elastic scaling.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
