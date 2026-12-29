import { ABES_RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudConfig";
import { DECISION_RULES } from "@/lib/cloudEngine";
import { formatInr } from "@/lib/format";

export default function HowWeDecidePage() {
  const serviceRules = DECISION_RULES.filter(
    (r) => r.category === "Service Model"
  );
  const deploymentRules = DECISION_RULES.filter(
    (r) => r.category === "Deployment Model"
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-7">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Methodology &amp; decision rules
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-400">
          Every recommendation is deterministic and generated directly from{" "}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-slate-200">
            src/config/cloudConfig.ts
          </code>{" "}
          and{" "}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-slate-200">
            src/lib/cloudEngine.ts
          </code>
          .
        </p>
      </div>

      {/* System Parameters */}
      <section className="cw-card rounded-xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">System parameters</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="cw-subsurface rounded-lg p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              Target utilisation
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-white">
              {SYSTEM_PARAMETERS.targetUtilisation * 100}%
            </p>
          </div>
          <div className="cw-subsurface rounded-lg p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              Minimum instances
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-white">
              {SYSTEM_PARAMETERS.minInstances} / hour
            </p>
          </div>
          <div className="cw-subsurface rounded-lg p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              Scale-up delay
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-white">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
            </p>
          </div>
        </div>
        <p className="cw-subsurface mt-4 rounded-lg px-3.5 py-2.5 font-mono text-xs text-slate-200">
          instances_needed(h) = max({SYSTEM_PARAMETERS.minInstances}, ceil(req_per_sec(h) ÷ (instance_capacity × {SYSTEM_PARAMETERS.targetUtilisation})))
        </p>
      </section>

      {/* Rules */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">
          Service model rules (top-down)
        </h2>
        <div className="cw-card divide-y divide-white/[0.06] overflow-hidden rounded-xl">
          {serviceRules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#9cb0ff]">
                    {rule.id}
                  </span>
                  <span className="text-sm font-medium text-white">
                    {rule.condition}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{rule.rationale}</p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded border border-white/[0.12] bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-slate-200">
                → {rule.outcome}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">
          Deployment model rules (top-down)
        </h2>
        <div className="cw-card divide-y divide-white/[0.06] overflow-hidden rounded-xl">
          {deploymentRules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#7dd3fc]">
                    {rule.id}
                  </span>
                  <span className="text-sm font-medium text-white">
                    {rule.condition}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{rule.rationale}</p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded border border-white/[0.12] bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-slate-200">
                → {rule.outcome}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Rate Card */}
      <section className="cw-card overflow-hidden rounded-xl">
        <div className="border-b border-white/[0.07] px-5 py-4">
          <h2 className="text-base font-semibold text-white">
            ABES Cloud rate card (fictional)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13px]">
            <thead className="bg-white/[0.025] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-2.5 font-medium">Option</th>
                <th className="px-5 py-2.5 font-medium">Price</th>
                <th className="px-5 py-2.5 text-right font-medium">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-slate-200">
              {Object.values(ABES_RATE_CARD.iaasVms).map((vm) => (
                <tr key={vm.id}>
                  <td className="px-5 py-3 font-medium">{vm.label}</td>
                  <td className="px-5 py-3 tabular-nums">₹{vm.hourlyRateInr} / hour</td>
                  <td className="px-5 py-3 text-right tabular-nums">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="px-5 py-3 font-medium">Reserved IaaS (any size)</td>
                <td className="px-5 py-3">
                  {ABES_RATE_CARD.reservedIaaSDiscount * 100}% off, billed for all{" "}
                  {SYSTEM_PARAMETERS.hoursPerMonth} hours/month
                </td>
                <td className="px-5 py-3 text-right">Same as on-demand</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">{ABES_RATE_CARD.paas.label}</td>
                <td className="px-5 py-3 tabular-nums">
                  ₹{ABES_RATE_CARD.paas.hourlyRateInr} / hour (scales 1 at a time)
                </td>
                <td className="px-5 py-3 text-right tabular-nums">
                  {ABES_RATE_CARD.paas.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">{ABES_RATE_CARD.saas.label}</td>
                <td className="px-5 py-3 tabular-nums">
                  ₹{ABES_RATE_CARD.saas.monthlyPerUserInr} / user / month
                </td>
                <td className="px-5 py-3 text-right">Unlimited</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">
                  {ABES_RATE_CARD.onPremise.label}
                </td>
                <td className="px-5 py-3 tabular-nums">
                  {formatInr(ABES_RATE_CARD.onPremise.oneTimeHardwareInr)} over{" "}
                  {ABES_RATE_CARD.onPremise.amortizationMonths} mo +{" "}
                  {formatInr(ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr)}/mo upkeep
                </td>
                <td className="px-5 py-3 text-right tabular-nums">
                  {ABES_RATE_CARD.onPremise.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">Storage</td>
                <td className="px-5 py-3 tabular-nums">
                  ₹{ABES_RATE_CARD.storageInrPerGbMonth} / GB-month
                </td>
                <td className="px-5 py-3 text-right">—</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium">Data transfer out</td>
                <td className="px-5 py-3 tabular-nums">
                  ₹{ABES_RATE_CARD.dataTransferOutInrPerGb} / GB
                </td>
                <td className="px-5 py-3 text-right">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="cw-card rounded-xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">
          Scale-up delay &amp; SLA breaches
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          When traffic rises at hour <em>h</em>, autoscaling requests new instances immediately, but due to the{" "}
          <strong className="text-slate-200">
            {SYSTEM_PARAMETERS.scaleUpDelayHours}-hour scale-up delay
          </strong>
          , added instances only serve traffic starting at hour{" "}
          <em>h + {SYSTEM_PARAMETERS.scaleUpDelayHours}</em>. Any hour where{" "}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-rose-300">
            active &lt; needed
          </code>{" "}
          is counted as an SLA breach hour. Scale-down is immediate.
        </p>
      </section>
    </main>
  );
}
