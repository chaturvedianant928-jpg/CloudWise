"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  GitCompare,
  Printer,
} from "lucide-react";
import type { SavedScenarioRecord } from "@/lib/db";
import EstimateResultsView from "@/components/EstimateResultsView";

export default function ScenarioDetailClient({
  scenario,
}: {
  scenario: SavedScenarioRecord;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="print-container mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Link
            href="/scenarios"
            className="no-print mb-2 inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All scenarios
          </Link>
          <h1 className="print-text-dark text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {scenario.name}
          </h1>
          <p className="print-muted mt-1 text-xs text-slate-400">
            ID: <code className="font-mono text-slate-300">{scenario.id}</code> · Saved{" "}
            {new Date(scenario.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · {scenario.workload.users} users · {scenario.workload.storageGb} GB ·{" "}
            {scenario.workload.dataOutGb} GB out
          </p>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.07] cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>
          <Link
            href={`/compare?a=${scenario.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.07]"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="cw-btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      <EstimateResultsView estimate={scenario.estimate} />
    </main>
  );
}
