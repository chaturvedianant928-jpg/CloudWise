"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import type { IaaSSizeId } from "@/config/cloudConfig";
import type { EstimateResult } from "@/lib/cloudEngine";
import { formatHour, formatInr, formatInrCompact } from "@/lib/format";

interface EstimateResultsViewProps {
  estimate: EstimateResult;
}

type SimBasis = "paas" | IaaSSizeId;

const SHORT_MODEL_LABELS: Record<string, string> = {
  "on-demand-iaas": "On-Demand IaaS",
  "reserved-iaas": "Reserved IaaS",
  paas: "PaaS",
  saas: "SaaS",
  "on-premise": "On-Premise",
};

const TOOLTIP_CONTENT_STYLE = {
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

interface BreachDotProps {
  cx?: number;
  cy?: number;
  payload?: { isSlaBreach?: boolean };
}

function BreachDot({ cx, cy, payload }: BreachDotProps) {
  if (!payload?.isSlaBreach || cx === undefined || cy === undefined) {
    return null;
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={6.5} fill="rgba(244, 63, 94, 0.22)" />
      <circle cx={cx} cy={cy} r={3.5} fill="#fb7185" stroke="#080c14" strokeWidth={1.5} />
    </g>
  );
}

export default function EstimateResultsView({
  estimate,
}: EstimateResultsViewProps) {
  const [selectedBasis, setSelectedBasis] = useState<SimBasis>(
    estimate.elasticity.recommendedBasis
  );

  const cheapest =
    estimate.costComparison.find((c) => c.id === estimate.cheapestOptionId) ??
    estimate.costComparison[0];
  const mostExpensive = estimate.costComparison.reduce((max, curr) =>
    curr.totalMonthlyInr > max.totalMonthlyInr ? curr : max
  );
  const savingsVsHighestPct =
    mostExpensive.totalMonthlyInr > 0
      ? Math.round(
          ((mostExpensive.totalMonthlyInr - cheapest.totalMonthlyInr) /
            mostExpensive.totalMonthlyInr) *
            100
        )
      : 0;

  const activeSim =
    selectedBasis === "paas"
      ? estimate.elasticity.paas
      : estimate.elasticity.iaasBySize[selectedBasis];

  const costChartData = estimate.costComparison.map((item) => ({
    name: SHORT_MODEL_LABELS[item.id] ?? item.label,
    Compute: Math.round(item.computeMonthlyInr),
    Storage: Math.round(item.storageMonthlyInr),
    Transfer: Math.round(item.transferMonthlyInr),
  }));

  const breakEvenChartData = estimate.breakEven.points
    .filter(
      (pt) =>
        pt.month === 1 ||
        pt.month % 3 === 0 ||
        pt.month === estimate.breakEven.breakEvenMonth
    )
    .map((pt) => ({
      monthLabel: `M${pt.month}`,
      month: pt.month,
      "On-Premise": Math.round(pt.onPremiseCumulativeInr),
      "Best Cloud": Math.round(pt.bestCloudCumulativeInr),
      "Mixed Plan": Math.round(pt.mixedPlanCumulativeInr),
    }));

  const breachPoints = activeSim.points.filter((p) => p.isSlaBreach);

  return (
    <div className="space-y-5">
      {/* 1. Recommendation Card — clean editorial layout, smooth single wash */}
      <section className="cw-hero-surface print-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium uppercase tracking-wider text-slate-400">
                Recommendation
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono text-[#a3b5ff]">
                Rules {estimate.recommendation.serviceRuleId} &amp;{" "}
                {estimate.recommendation.deploymentRuleId}
              </span>
            </div>

            <h2 className="print-text-dark text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
              {estimate.recommendation.summary}
            </h2>

            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <div className="cw-subsurface rounded-lg p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Service model · {estimate.recommendation.serviceModel}
                </p>
                <p className="print-muted mt-1 text-[13px] leading-relaxed text-slate-300">
                  {estimate.recommendation.serviceReason}
                </p>
              </div>
              <div className="cw-subsurface rounded-lg p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Deployment · {estimate.recommendation.deploymentModel}
                </p>
                <p className="print-muted mt-1 text-[13px] leading-relaxed text-slate-300">
                  {estimate.recommendation.deploymentReason}
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/how-we-decide"
            className="no-print inline-flex shrink-0 items-center gap-1 self-start whitespace-nowrap rounded-md border border-white/[0.14] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08] transition-colors"
          >
            View rules
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 2. Metric Strip — single clean hairline bar instead of 4 loud boxes */}
      <section className="cw-card print-card grid grid-cols-2 divide-y divide-white/[0.07] rounded-xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs text-slate-400">Lowest monthly cost</p>
          <p className="print-text-dark mt-1.5 text-xl font-semibold tabular-nums text-white">
            {formatInr(cheapest.totalMonthlyInr)}
          </p>
          <p className="mt-1 truncate text-xs text-emerald-400">
            {SHORT_MODEL_LABELS[cheapest.id] ?? cheapest.label} · −{savingsVsHighestPct}%
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-slate-400">Saved by scaling</p>
          <p className="print-text-dark mt-1.5 text-xl font-semibold tabular-nums text-white">
            {formatInr(activeSim.moneySavedByScalingMonthlyInr)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            vs {activeSim.fixedPeakInstances} fixed peak inst.
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-slate-400">Over-provision waste</p>
          <p className="print-text-dark mt-1.5 text-xl font-semibold tabular-nums text-white">
            {activeSim.overProvisioningWastePct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Peak {estimate.metrics.peakRps} / Avg {estimate.metrics.avgRps} req/s
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-slate-400">SLA breach hours</p>
          <p
            className={`print-text-dark mt-1.5 text-xl font-semibold tabular-nums ${
              activeSim.slaBreachCount > 0 ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {activeSim.slaBreachCount} / 24
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {estimate.parameters.scaleUpDelayHours}h scale-up delay
          </p>
        </div>
      </section>

      {/* 3. Monthly Cost Comparison */}
      <section className="cw-card print-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="print-text-dark text-base font-semibold text-white">
              Monthly cost breakdown
            </h3>
            <p className="print-muted mt-0.5 text-xs text-slate-400">
              30-day billing cycle (720 hrs) · Compute, storage (₹2/GB-mo), and transfer out (₹5/GB) separated.
            </p>
          </div>
          <p className="text-xs tabular-nums text-slate-400">
            Storage {formatInr(estimate.metrics.storageMonthlyInr)} · Transfer{" "}
            {formatInr(estimate.metrics.transferMonthlyInr)}
          </p>
        </div>

        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={costChartData}
              margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: "rgba(148,163,184,0.16)" }}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => formatInrCompact(Number(v))}
              />
              <Tooltip
                cursor={{ fill: "rgba(255, 255, 255, 0.035)" }}
                contentStyle={TOOLTIP_CONTENT_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={TOOLTIP_ITEM_STYLE}
                formatter={(value, name) => [
                  formatInr(Number(value)),
                  String(name),
                ]}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
              <Bar dataKey="Compute" stackId="cost" fill="#6382ff" />
              <Bar dataKey="Storage" stackId="cost" fill="#38bdf8" />
              <Bar dataKey="Transfer" stackId="cost" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-white/[0.08]">
          <table className="w-full min-w-[580px] text-left text-[13px]">
            <thead className="bg-white/[0.025] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">Option</th>
                <th className="px-4 py-2.5 text-right font-medium">Compute</th>
                <th className="px-4 py-2.5 text-right font-medium">Storage</th>
                <th className="px-4 py-2.5 text-right font-medium">Transfer</th>
                <th className="px-4 py-2.5 text-right font-medium">Total / mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {estimate.costComparison.map((row) => {
                const isCheapest = row.id === estimate.cheapestOptionId;
                return (
                  <tr
                    key={row.id}
                    className={
                      isCheapest
                        ? "bg-emerald-500/[0.055]"
                        : "hover:bg-white/[0.025] transition-colors"
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="print-text-dark font-medium text-slate-100">
                          {SHORT_MODEL_LABELS[row.id] ?? row.label}
                        </span>
                        {isCheapest && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                            Lowest
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{row.detail}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                      {formatInr(row.computeMonthlyInr)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-400">
                      {formatInr(row.storageMonthlyInr)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-400">
                      {formatInr(row.transferMonthlyInr)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-white">
                      {formatInr(row.totalMonthlyInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {estimate.iaasSizes.map((vm) => (
            <div
              key={vm.id}
              className="cw-subsurface rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-2"
            >
              <span className="truncate text-slate-400">
                {vm.vmSize?.toUpperCase()} · peak {vm.instancesPeak}
              </span>
              <span className="shrink-0 font-medium tabular-nums text-slate-200">
                {formatInr(vm.totalMonthlyInr)}/mo
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Elasticity Simulator */}
      <section className="cw-card print-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="print-text-dark text-base font-semibold text-white">
              24-hour elasticity simulation
            </h3>
            <p className="print-muted mt-0.5 text-xs text-slate-400">
              {estimate.parameters.targetUtilisation * 100}% target util · min{" "}
              {estimate.parameters.minInstances} instance ·{" "}
              {estimate.parameters.scaleUpDelayHours}h scale-up delay
            </p>
          </div>

          <div className="no-print inline-flex items-center gap-0.5 rounded-lg border border-white/[0.1] bg-[#080c14] p-0.5 overflow-x-auto">
            {(
              [
                { id: "paas", label: "PaaS" },
                { id: "small", label: "Small VM" },
                { id: "medium", label: "Medium VM" },
                { id: "large", label: "Large VM" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedBasis(opt.id)}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  selectedBasis === opt.id
                    ? "bg-white/[0.12] text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={activeSim.points}
              margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
            >
              <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "rgba(148,163,184,0.16)" }}
                interval={2}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_CONTENT_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={TOOLTIP_ITEM_STYLE}
                labelFormatter={(label) => `Hour ${label}`}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
              <Area
                type="stepAfter"
                dataKey="needed"
                name="Needed"
                fill="#6382ff"
                fillOpacity={0.14}
                stroke="#6382ff"
                strokeWidth={1.75}
              />
              <Line
                type="stepAfter"
                dataKey="active"
                name="Active (1h delay)"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={<BreachDot />}
              />
              <Line
                type="monotone"
                dataKey="fixedPeak"
                name="Fixed peak"
                stroke="#f59e0b"
                strokeDasharray="5 4"
                strokeWidth={1.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="cw-subsurface mt-4 rounded-lg px-3.5 py-3">
          {breachPoints.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Zero SLA breaches across all 24 hours on {activeSim.basisLabel}.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {breachPoints.length} SLA breach hour(s) due to{" "}
                {estimate.parameters.scaleUpDelayHours}h scale-up delay:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {breachPoints.map((pt) => (
                  <span
                    key={pt.hour}
                    className="rounded border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 font-mono text-[11px] text-rose-200 whitespace-nowrap"
                  >
                    {formatHour(pt.hour)} · {pt.active}/{pt.needed} inst. ({pt.rps} rps)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Secondary Economics: Mixed Plan + Break-Even */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="cw-card print-card rounded-xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="print-text-dark text-base font-semibold text-white">
                Mixed plan optimizer
              </h3>
              <p className="print-muted mt-0.5 text-xs text-slate-400">
                Reserved base + on-demand peaks · {estimate.mixedPlan.vmLabel}
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap font-mono text-xs text-slate-300">
              {estimate.mixedPlan.reservedInstances}R + ≤{estimate.mixedPlan.maxOnDemandInstances} OD
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between border-b border-white/[0.06] pb-3 text-xs">
            <span className="text-slate-400">
              Monthly total:{" "}
              <strong className="text-sm font-semibold tabular-nums text-white">
                {formatInr(estimate.mixedPlan.totalMonthlyInr)}
              </strong>
            </span>
            <span className={estimate.mixedPlan.savingsVsOnDemandInr >= 0 ? "text-emerald-400" : "text-slate-400"}>
              {estimate.mixedPlan.savingsVsOnDemandInr >= 0
                ? `Saves ${formatInr(estimate.mixedPlan.savingsVsOnDemandInr)} vs on-demand`
                : `+${formatInr(Math.abs(estimate.mixedPlan.savingsVsOnDemandInr))} vs on-demand`}
            </span>
          </div>

          <div className="mt-4 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={estimate.mixedPlan.hourlySplit}
                margin={{ top: 6, right: 6, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.09)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: "rgba(148,163,184,0.16)" }}
                  interval={3}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255, 255, 255, 0.035)" }}
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  itemStyle={TOOLTIP_ITEM_STYLE}
                  labelFormatter={(label) => `Hour ${label}`}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="reserved" name="Reserved base" stackId="m" fill="#6382ff" />
                <Bar dataKey="onDemand" name="On-demand peak" stackId="m" fill="#38bdf8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-card print-card rounded-xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="print-text-dark text-base font-semibold text-white">
                On-premise break-even (48 mo)
              </h3>
              <p className="print-muted mt-0.5 text-xs text-slate-400">
                Upfront CapEx {formatInr(estimate.breakEven.onPremiseUpfrontInr)} ({estimate.breakEven.serverCount} server{estimate.breakEven.serverCount > 1 ? "s" : ""})
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 font-mono text-xs text-amber-300">
              {estimate.breakEven.breakEvenMonth
                ? `Month ${estimate.breakEven.breakEvenMonth}`
                : "> 48 mo"}
            </span>
          </div>

          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={breakEvenChartData}
                margin={{ top: 8, right: 10, left: -2, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.09)" vertical={false} />
                <XAxis
                  dataKey="monthLabel"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "rgba(148,163,184,0.16)" }}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatInrCompact(Number(v))}
                />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  itemStyle={TOOLTIP_ITEM_STYLE}
                  formatter={(value, name) => [
                    formatInr(Number(value)),
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                {estimate.breakEven.breakEvenMonth && (
                  <ReferenceLine
                    x={`M${estimate.breakEven.breakEvenMonth}`}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="On-Premise"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="Best Cloud"
                  stroke="#34d399"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="Mixed Plan"
                  stroke="#6382ff"
                  strokeDasharray="4 3"
                  strokeWidth={1.75}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Cheapest cloud baseline:{" "}
            <span className="text-slate-200">{estimate.breakEven.bestCloudLabel}</span>{" "}
            ({formatInr(estimate.breakEven.bestCloudMonthlyInr)}/mo).
          </p>
        </div>
      </section>
    </div>
  );
}
