"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  GitCompare,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import type { SavedScenarioRecord } from "@/lib/db";
import { formatInr } from "@/lib/format";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/scenarios", { cache: "no-store" }),
      fetch("/api/auth/me", { cache: "no-store" }),
    ])
      .then(async ([scenRes, authRes]) => {
        const scenData = await scenRes.json();
        const authData = await authRes.json();
        if (!active) return;
        setAuthenticated(Boolean(authData?.authenticated));

        if (!scenRes.ok) {
          setError(scenData?.error ?? "Unable to load scenarios.");
          setScenarios([]);
        } else {
          setScenarios((scenData?.scenarios ?? []) as SavedScenarioRecord[]);
        }
      })
      .catch(() => {
        if (!active) return;
        setError("Network error while loading saved scenarios.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Saved scenarios
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Stored in Neon Postgres with shareable{" "}
            <code className="font-mono text-xs text-slate-300">
              /scenario/&#123;id&#125;
            </code>{" "}
            links.
            {!authenticated && " Sign in to delete."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/compare"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.07]"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare
          </Link>
          <Link
            href="/"
            className="cw-btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New scenario
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="cw-card flex items-center justify-center gap-2 rounded-xl py-16 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading scenarios...
        </div>
      ) : scenarios.length === 0 ? (
        <div className="cw-card rounded-xl border-dashed p-12 text-center">
          <p className="text-sm font-medium text-white">No saved scenarios yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Configure a workload on the Advisor page and save it to generate a shareable link.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center whitespace-nowrap rounded-lg bg-[#5271ff] px-4 py-2 text-xs font-medium text-white hover:bg-[#6382ff]"
          >
            Open advisor
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {scenarios.map((sc) => {
            const cheapest =
              sc.estimate.costComparison.find(
                (c) => c.id === sc.estimate.cheapestOptionId
              ) ?? sc.estimate.costComparison[0];
            return (
              <div
                key={sc.id}
                className="cw-card flex flex-col justify-between rounded-xl p-5 hover:border-white/[0.2] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-white">
                        {sc.name}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        /scenario/{sc.id} ·{" "}
                        {new Date(sc.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded border border-white/[0.12] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-slate-200">
                      {sc.estimate.recommendation.serviceModel} ·{" "}
                      {sc.estimate.recommendation.deploymentModel}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div className="cw-subsurface rounded-lg p-2.5">
                      <p className="text-slate-500">Users</p>
                      <p className="mt-0.5 font-medium tabular-nums text-white">
                        {sc.workload.users}
                      </p>
                    </div>
                    <div className="cw-subsurface rounded-lg p-2.5">
                      <p className="text-slate-500">Peak RPS</p>
                      <p className="mt-0.5 font-medium tabular-nums text-white">
                        {sc.estimate.metrics.peakRps}
                      </p>
                    </div>
                    <div className="cw-subsurface rounded-lg p-2.5">
                      <p className="text-slate-500">Lowest / mo</p>
                      <p className="mt-0.5 font-medium tabular-nums text-emerald-400">
                        {formatInr(cheapest.totalMonthlyInr)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                  <Link
                    href={`/scenario/${sc.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.14]"
                  >
                    Open report
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/compare?a=${sc.id}`}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-white/[0.12] px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]"
                    >
                      Compare
                    </Link>
                    {authenticated && (
                      <button
                        type="button"
                        onClick={() => handleDelete(sc.id)}
                        disabled={deletingId === sc.id}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                      >
                        {deletingId === sc.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
