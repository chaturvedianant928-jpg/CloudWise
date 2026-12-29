"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, Loader2 } from "lucide-react";
import AnchoredSelect from "@/components/AnchoredSelect";
import type { SavedScenarioRecord } from "@/lib/db";
import { formatHour, formatInr, formatInrCompact } from "@/lib/format";

const SHORT_LABELS: Record<string, string> = {
  "on-demand-iaas": "On-Demand IaaS",
  "reserved-iaas": "Reserved IaaS",
  paas: "PaaS",
  saas: "SaaS",
  "on-premise": "On-Premise",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#0e1422",
  borderColor: "rgba(148, 163, 184, 0.24)",
  borderRadius: "8px",
  fontSize: "12px",
  color: "#f1f5f9",
  boxShadow: "0 14px 34px rgba(2, 6, 23, 0.75)",
};

const TOOLTIP_LABEL_STYLE = {
  color: "#e2e8f0",
  fontWeight: 600,
  marginBottom: "4px",
};

const TOOLTIP_ITEM_STYLE = {
  color: "#e2e8f0",
  padding: "1px 0",
};

function CompareInner() {
  const searchParams = useSearchParams();
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [idA, setIdA] = useState<string>(searchParams.get("a") ?? "");
  const [idB, setIdB] = useState<string>(searchParams.get("b") ?? "");

  useEffect(() => {
    fetch("/api/scenarios", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error ?? "Unable to load saved scenarios.");
          return;
        }
        const list = (data?.scenarios ?? []) as SavedScenarioRecord[];
        setScenarios(list);
        if (list.length > 0 && !idA) setIdA(list[0].id);
        if (list.length > 1 && !idB) setIdB(list[1].id);
      })
      .catch(() => setError("Network error while loading scenarios."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scA = useMemo(
    () => scenarios.find((s) => s.id === idA) ?? null,
    [scenarios, idA]
  );
  const scB = useMemo(
    () => scenarios.find((s) => s.id === idB) ?? null,
    [scenarios, idB]
  );

  const selectOptions = useMemo(
    () =>
      scenarios.map((s) => ({
        value: s.id,
        label: s.name,
        hint: s.id,
      })),
    [scenarios]
  );

  const costCompareData = useMemo(() => {
    if (!scA || !scB) return [];
    return scA.estimate.costComparison.map((rowA) => {
      const rowB = scB.estimate.costComparison.find((r) => r.id === rowA.id);
      return {
        model: SHORT_LABELS[rowA.id] ?? rowA.label,
        [scA.name]: Math.round(rowA.totalMonthlyInr),
        [scB.name]: Math.round(rowB?.totalMonthlyInr ?? 0),
      };
    });
  }, [scA, scB]);

  const trafficCompareData = useMemo(() => {
    if (!scA || !scB) return [];
    return Array.from({ length: 24 }, (_, h) => ({
      hour: formatHour(h),
      [scA.name]: scA.workload.hourlyRps[h] ?? 0,
      [scB.name]: scB.workload.hourlyRps[h] ?? 0,
    }));
  }, [scA, scB]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Compare scenarios
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Side-by-side comparison of architecture, monthly costs, and traffic profiles.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading scenarios...
        </div>
      ) : scenarios.length < 2 ? (
        <div className="cw-card rounded-xl border-dashed p-10 text-center">
          <p className="text-sm font-medium text-white">
            Save at least 2 scenarios to compare side-by-side
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Found {scenarios.length} saved scenario(s) in database.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center whitespace-nowrap rounded-lg bg-[#5271ff] px-4 py-2 text-xs font-medium text-white hover:bg-[#6382ff]"
          >
            Open advisor
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="cw-card rounded-xl p-4">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Scenario A
              </p>
              <AnchoredSelect
                ariaLabel="Select scenario A"
                value={idA}
                onChange={setIdA}
                options={selectOptions}
              />
            </div>
            <div className="cw-card rounded-xl p-4">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Scenario B
              </p>
              <AnchoredSelect
                ariaLabel="Select scenario B"
                value={idB}
                onChange={setIdB}
                options={selectOptions}
              />
            </div>
          </div>

          {scA && scB && (
            <div className="space-y-5">
              <div className="cw-card overflow-x-auto rounded-xl">
                <table className="w-full min-w-[540px] text-left text-[13px]">
                  <thead className="bg-white/[0.025] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Metric</th>
                      <th className="px-4 py-3 font-medium text-[#9cb0ff]">
                        {scA.name}
                      </th>
                      <th className="px-4 py-3 font-medium text-[#7dd3fc]">
                        {scB.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-slate-200">
                    <tr>
                      <td className="px-4 py-3 text-slate-400">Recommendation</td>
                      <td className="px-4 py-3 font-medium text-white">
                        {scA.estimate.recommendation.summary}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        {scB.estimate.recommendation.summary}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">
                        Users / Storage / Transfer
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {scA.workload.users} · {scA.workload.storageGb} GB ·{" "}
                        {scA.workload.dataOutGb} GB
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {scB.workload.users} · {scB.workload.storageGb} GB ·{" "}
                        {scB.workload.dataOutGb} GB
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">Peak / Avg RPS</td>
                      <td className="px-4 py-3 tabular-nums">
                        {scA.estimate.metrics.peakRps} /{" "}
                        {scA.estimate.metrics.avgRps}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {scB.estimate.metrics.peakRps} /{" "}
                        {scB.estimate.metrics.avgRps}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">Mixed plan / mo</td>
                      <td className="px-4 py-3 font-medium tabular-nums text-white">
                        {formatInr(scA.estimate.mixedPlan.totalMonthlyInr)}
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums text-white">
                        {formatInr(scB.estimate.mixedPlan.totalMonthlyInr)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">
                        On-premise break-even
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {scA.estimate.breakEven.breakEvenMonth
                          ? `Month ${scA.estimate.breakEven.breakEvenMonth}`
                          : "> 48 months"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {scB.estimate.breakEven.breakEvenMonth
                          ? `Month ${scB.estimate.breakEven.breakEvenMonth}`
                          : "> 48 months"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="cw-card rounded-xl p-5 sm:p-6">
                <h2 className="text-base font-semibold text-white">
                  Monthly total cost
                </h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costCompareData}>
                      <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                      <XAxis dataKey="model" stroke="#94a3b8" fontSize={12} tickLine={false} />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => formatInrCompact(Number(v))}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.035)" }}
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={TOOLTIP_LABEL_STYLE}
                        itemStyle={TOOLTIP_ITEM_STYLE}
                        formatter={(value, name) => [
                          formatInr(Number(value)),
                          String(name),
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey={scA.name} fill="#6382ff" radius={[4, 4, 0, 0]} />
                      <Bar dataKey={scB.name} fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="cw-card rounded-xl p-5 sm:p-6">
                <h2 className="text-base font-semibold text-white">
                  24-hour traffic overlay (req/s)
                </h2>
                <div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trafficCompareData}>
                      <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                      <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} interval={2} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={TOOLTIP_LABEL_STYLE}
                        itemStyle={TOOLTIP_ITEM_STYLE}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line
                        type="monotone"
                        dataKey={scA.name}
                        stroke="#6382ff"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey={scB.name}
                        stroke="#38bdf8"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading comparison...
        </main>
      }
    >
      <CompareInner />
    </Suspense>
  );
}
