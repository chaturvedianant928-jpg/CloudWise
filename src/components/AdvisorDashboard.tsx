"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  Printer,
  X,
} from "lucide-react";
import { WORKLOAD_PRESETS } from "@/config/cloudConfig";
import { estimateWorkload } from "@/lib/cloudEngine";
import { formatHour } from "@/lib/format";
import { validateWorkloadInput } from "@/lib/validation";
import AnchoredSelect from "@/components/AnchoredSelect";
import EstimateResultsView from "@/components/EstimateResultsView";

const CURVE_SHAPES: Record<string, number[]> = {
  "office-peak": [
    20, 15, 10, 10, 15, 30, 60, 120, 220, 310, 360, 340, 250, 300, 340, 310,
    210, 130, 90, 70, 55, 40, 30, 25,
  ],
  "double-peak": [
    30, 20, 15, 10, 10, 20, 40, 80, 110, 95, 150, 340, 460, 390, 180, 120, 140,
    250, 420, 510, 450, 280, 140, 70,
  ],
  "flash-spike": [
    20, 20, 20, 20, 20, 25, 30, 40, 50, 60, 80, 600, 550, 180, 70, 50, 40, 35,
    30, 30, 25, 20, 20, 20,
  ],
  flat: Array(24).fill(150),
};

const CURVE_OPTIONS = [
  { value: "custom", label: "Custom curve" },
  { value: "office-peak", label: "Office peak", hint: "9am–5pm" },
  { value: "double-peak", label: "Double peak", hint: "Lunch/Dinner" },
  { value: "flash-spike", label: "Flash spike", hint: "600 rps" },
  { value: "flat", label: "Steady flat", hint: "150 rps" },
];

export default function AdvisorDashboard() {
  const initial = WORKLOAD_PRESETS[0];

  const [name, setName] = useState<string>(initial.name);
  const [users, setUsers] = useState<number>(initial.users);
  const [storageGb, setStorageGb] = useState<number>(initial.storageGb);
  const [dataOutGb, setDataOutGb] = useState<number>(initial.dataOutGb);
  const [needsOsControl, setNeedsOsControl] = useState<boolean>(
    initial.needsOsControl
  );
  const [dataMustStayOnCampus, setDataMustStayOnCampus] = useState<boolean>(
    initial.dataMustStayOnCampus
  );
  const [sharedWithCommunity, setSharedWithCommunity] = useState<boolean>(false);
  const [hourlyRps, setHourlyRps] = useState<number[]>(initial.hourlyRps);
  const [curveShape, setCurveShape] = useState<string>("custom");
  const [showCurveGrid, setShowCurveGrid] = useState<boolean>(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [apiCopied, setApiCopied] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(initial.id);

  function applyPreset(presetId: string) {
    const preset = WORKLOAD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setCurveShape("custom");
    setName(preset.name);
    setUsers(preset.users);
    setStorageGb(preset.storageGb);
    setDataOutGb(preset.dataOutGb);
    setNeedsOsControl(preset.needsOsControl);
    setDataMustStayOnCampus(preset.dataMustStayOnCampus);
    setSharedWithCommunity(false);
    setHourlyRps([...preset.hourlyRps]);
    setSavedUrl(null);
    setSaveError(null);
  }

  function applyCurveShape(shapeKey: string) {
    setCurveShape(shapeKey);
    if (CURVE_SHAPES[shapeKey]) {
      setActivePresetId(null);
      setHourlyRps([...CURVE_SHAPES[shapeKey]]);
    }
  }

  function updateHourValue(hour: number, value: string) {
    const num = Math.max(0, Math.min(100000, Number(value) || 0));
    setActivePresetId(null);
    setCurveShape("custom");
    setHourlyRps((prev) => {
      const next = [...prev];
      next[hour] = num;
      return next;
    });
  }

  const validation = useMemo(
    () =>
      validateWorkloadInput({
        name,
        users,
        storageGb,
        dataOutGb,
        needsOsControl,
        dataMustStayOnCampus,
        sharedWithCommunity,
        hourlyRps,
      }),
    [
      name,
      users,
      storageGb,
      dataOutGb,
      needsOsControl,
      dataMustStayOnCampus,
      sharedWithCommunity,
      hourlyRps,
    ]
  );

  const estimate = useMemo(() => {
    if (!validation.ok) return null;
    return estimateWorkload(validation.data);
  }, [validation]);

  const maxRps = Math.max(1, ...hourlyRps);
  const minRps = Math.min(...hourlyRps);
  const avgRps = Math.round(hourlyRps.reduce((a, b) => a + b, 0) / 24);

  async function handleCopyApiPayload() {
    if (!validation.ok) return;
    await navigator.clipboard.writeText(JSON.stringify(validation.data, null, 2));
    setApiCopied(true);
    setTimeout(() => setApiCopied(false), 1800);
  }

  async function handleSaveScenario() {
    if (!validation.ok) {
      setSaveError(validation.details.join(" "));
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSavedUrl(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data?.error ?? "Could not save scenario.");
        return;
      }
      setSavedUrl(data.url as string);
    } catch {
      setSaveError("Network error while saving scenario. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyShareUrl() {
    if (!savedUrl) return;
    const fullUrl = `${window.location.origin}${savedUrl}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="print-container mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-7">
      {/* Header Row */}
      <div className="no-print mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            Workload cost &amp; architecture advisor
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Model 30-day ABES Cloud costs, deployment fit, and 24-hour autoscaling behavior.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {WORKLOAD_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                title={preset.description}
                className={`shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#6382ff]/60 bg-[#6382ff]/14 text-white"
                    : "border-white/[0.11] bg-white/[0.025] text-slate-300 hover:border-white/[0.2] hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Print-only title */}
      <div className="hidden print:block mb-6 border-b border-slate-300 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          CloudWise Scenario Report — {name}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Users: {users} · Storage: {storageGb} GB · Data Out: {dataOutGb} GB · OS Control:{" "}
          {needsOsControl ? "Yes" : "No"} · On-Campus Data:{" "}
          {dataMustStayOnCampus ? "Yes" : "No"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
        {/* Left Sticky Input Panel (liquid glass rail) */}
        <aside className="cw-glass-panel no-print space-y-5 rounded-xl p-5 lg:sticky lg:top-20">
          <div>
            <label
              htmlFor="scenario-name"
              className="block text-[11px] font-medium uppercase tracking-wider text-slate-400"
            >
              Scenario name
            </label>
            <input
              id="scenario-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ABES Incubation Portal"
              className="mt-1.5 w-full rounded-lg border border-white/[0.12] bg-[#080c14] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#6382ff] focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="users-input"
                className="block text-xs font-medium text-slate-300"
              >
                Monthly active users
              </label>
              <input
                id="users-input"
                type="number"
                min={1}
                max={1000000}
                value={users}
                onChange={(e) => setUsers(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-white/[0.12] bg-[#080c14] px-3 py-2 text-sm tabular-nums text-white focus:border-[#6382ff] focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="storage-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  Storage (GB)
                </label>
                <input
                  id="storage-input"
                  type="number"
                  min={0}
                  max={1000000}
                  value={storageGb}
                  onChange={(e) => setStorageGb(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/[0.12] bg-[#080c14] px-3 py-2 text-sm tabular-nums text-white focus:border-[#6382ff] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="transfer-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  Data out (GB)
                </label>
                <input
                  id="transfer-input"
                  type="number"
                  min={0}
                  max={1000000}
                  value={dataOutGb}
                  onChange={(e) => setDataOutGb(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/[0.12] bg-[#080c14] px-3 py-2 text-sm tabular-nums text-white focus:border-[#6382ff] focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Requirements Toggles */}
          <div className="space-y-2 border-t border-white/[0.07] pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Constraints
            </p>

            {[
              {
                checked: needsOsControl,
                onChange: setNeedsOsControl,
                title: "OS-level control needed",
                hint: "Rule S1 → IaaS",
              },
              {
                checked: dataMustStayOnCampus,
                onChange: setDataMustStayOnCampus,
                title: "Data must stay on campus",
                hint: "Rules D1/D2 → Private / Hybrid",
              },
              {
                checked: sharedWithCommunity,
                onChange: setSharedWithCommunity,
                title: "Shared with partner colleges",
                hint: "Rule D3 → Community cloud",
              },
            ].map((item) => (
              <label
                key={item.title}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#080c14]/70 px-3 py-2.5 hover:border-white/[0.16] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500">{item.hint}</p>
                </div>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="h-4 w-4 shrink-0 rounded accent-[#6382ff]"
                />
              </label>
            ))}
          </div>

          {/* 24-Hour Traffic Curve */}
          <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                24-hour traffic
              </p>
              <button
                type="button"
                onClick={() => setShowCurveGrid((s) => !s)}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#9cb0ff] hover:text-white transition-colors cursor-pointer"
              >
                {showCurveGrid ? "Hide hours" : "Edit 24 hrs"}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    showCurveGrid ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <AnchoredSelect
              ariaLabel="Traffic curve shape"
              value={curveShape}
              onChange={applyCurveShape}
              options={CURVE_OPTIONS}
            />

            <div className="cw-subsurface flex h-16 items-end gap-[2px] rounded-lg p-2">
              {hourlyRps.map((val, h) => {
                const heightPct = Math.max(6, Math.round((val / maxRps) * 100));
                return (
                  <div
                    key={h}
                    title={`${formatHour(h)}: ${val} req/s`}
                    className="flex h-full flex-1 items-end"
                  >
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-[2px] bg-[#6382ff]/80 hover:bg-[#38bdf8] transition-colors duration-100"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between px-0.5 text-[11px] tabular-nums text-slate-400">
              <span>Min {minRps}</span>
              <span>Avg {avgRps}</span>
              <span>Peak {maxRps} rps</span>
            </div>

            {/* Instant smooth gradient collapse drawer */}
            <div className="cw-collapse" data-open={showCurveGrid}>
              <div className="cw-collapse-inner">
                <div className="mt-1 grid max-h-52 grid-cols-4 gap-1.5 overflow-y-auto rounded-lg border border-white/[0.08] bg-[#080c14]/80 p-2.5">
                  {hourlyRps.map((val, h) => (
                    <div key={h}>
                      <label className="block text-[10px] tabular-nums text-slate-500">
                        {formatHour(h)}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        value={val}
                        onChange={(e) => updateHourValue(h, e.target.value)}
                        className="w-full rounded border border-white/[0.1] bg-[#0e1422] px-1.5 py-1 text-xs tabular-nums text-white focus:border-[#6382ff] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 border-t border-white/[0.07] pt-4">
            <button
              type="button"
              onClick={handleSaveScenario}
              disabled={saving || !validation.ok}
              className="cw-btn-primary flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-medium text-white disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BookmarkPlus className="h-4 w-4" />
              )}
              {saving ? "Saving..." : "Save scenario"}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.025] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Export PDF
              </button>
              <button
                type="button"
                onClick={handleCopyApiPayload}
                disabled={!validation.ok}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.025] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.06] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {apiCopied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {apiCopied ? "Copied" : "API JSON"}
              </button>
            </div>

            <div className="cw-collapse" data-open={Boolean(saveError)}>
              <div className="cw-collapse-inner">
                {saveError && (
                  <div className="mt-2 flex items-start justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{saveError}</span>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss error"
                      onClick={() => setSaveError(null)}
                      className="shrink-0 text-rose-300/80 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="cw-collapse" data-open={Boolean(savedUrl)}>
              <div className="cw-collapse-inner">
                {savedUrl && (
                  <div className="mt-2 space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-emerald-300">
                        Saved to database
                      </p>
                      <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setSavedUrl(null)}
                        className="shrink-0 text-emerald-300/80 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={savedUrl}
                        className="inline-flex flex-1 items-center gap-1 truncate rounded bg-[#080c14]/80 px-2 py-1 font-mono text-[11px] text-emerald-200 hover:text-white"
                      >
                        {savedUrl}
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </Link>
                      <button
                        type="button"
                        onClick={handleCopyShareUrl}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        {copied ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Live Results */}
        <div className="min-w-0">
          {!validation.ok ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-rose-200">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <AlertCircle className="h-4 w-4" />
                {validation.error}
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {validation.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          ) : (
            estimate && <EstimateResultsView estimate={estimate} />
          )}
        </div>
      </div>
    </main>
  );
}
