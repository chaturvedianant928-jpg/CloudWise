import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  type IaaSSizeId,
} from "@/config/cloudConfig";
import type { WorkloadInput } from "@/lib/validation";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface DecisionRule {
  id: string;
  category: "Service Model" | "Deployment Model";
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  rationale: string;
}

/**
 * Single source of truth for recommendation rules.
 * Both the recommendation engine and the "How we decide" page read from here.
 */
export const DECISION_RULES: DecisionRule[] = [
  {
    id: "S1",
    category: "Service Model",
    condition: "OS-level control is required (needsOsControl = true)",
    outcome: "IaaS",
    rationale:
      "Only IaaS gives full root/OS access for custom kernels, agents, or legacy runtimes.",
  },
  {
    id: "S2",
    category: "Service Model",
    condition:
      "OS-level control is not required AND SaaS monthly total is cheapest among cloud models",
    outcome: "SaaS",
    rationale:
      "Pay-per-user SaaS removes server management and costs less than running dedicated compute.",
  },
  {
    id: "S3",
    category: "Service Model",
    condition:
      "OS-level control is not required AND IaaS/PaaS is cheaper than SaaS",
    outcome: "PaaS",
    rationale:
      "PaaS auto-scales one instance at a time with minimal operational overhead.",
  },
  {
    id: "D1",
    category: "Deployment Model",
    condition:
      "Data must stay on campus AND (peak RPS > 1 on-premise server capacity OR peak-to-average ratio ≥ 2.5)",
    outcome: "Hybrid",
    rationale:
      "Keep sensitive data on campus while bursting unpredictable compute spikes to the public cloud.",
  },
  {
    id: "D2",
    category: "Deployment Model",
    condition:
      "Data must stay on campus AND traffic fits predictably on campus servers",
    outcome: "Private",
    rationale:
      "Dedicated on-premise infrastructure satisfies data-residency rules without burst complexity.",
  },
  {
    id: "D3",
    category: "Deployment Model",
    condition:
      "Data need not stay on campus AND workload is shared with partner colleges/institutions",
    outcome: "Community",
    rationale:
      "Partner institutions with shared policies can pool cost and governance in a community cloud.",
  },
  {
    id: "D4",
    category: "Deployment Model",
    condition: "All other workloads (no campus residency or community requirement)",
    outcome: "Public",
    rationale:
      "Public cloud delivers maximum elasticity and pay-as-you-go economics with zero CapEx.",
  },
];

export interface CostBreakdown {
  id: string;
  label: string;
  category: "on-demand-iaas" | "reserved-iaas" | "paas" | "saas" | "on-premise";
  detail: string;
  computeMonthlyInr: number;
  storageMonthlyInr: number;
  transferMonthlyInr: number;
  totalMonthlyInr: number;
  upfrontCapexInr?: number;
  fixedPeakComputeMonthlyInr?: number;
  instancesPeak?: number;
  vmSize?: IaaSSizeId;
}

export interface HourlySimulationPoint {
  hour: number;
  label: string;
  rps: number;
  needed: number;
  active: number;
  fixedPeak: number;
  isSlaBreach: boolean;
  shortfall: number;
}

export interface ElasticitySimulation {
  basisLabel: string;
  capacityRpsPerInstance: number;
  effectiveCapacityRpsPerInstance: number;
  hourlyRateInr: number;
  points: HourlySimulationPoint[];
  fixedPeakInstances: number;
  elasticInstanceHoursPerDay: number;
  fixedPeakInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  elasticComputeMonthlyInr: number;
  fixedPeakComputeMonthlyInr: number;
  moneySavedByScalingMonthlyInr: number;
  slaBreachHours: number[];
  slaBreachCount: number;
}

export interface MixedPlanResult {
  vmSize: IaaSSizeId;
  vmLabel: string;
  reservedInstances: number;
  maxOnDemandInstances: number;
  reservedComputeMonthlyInr: number;
  onDemandComputeMonthlyInr: number;
  storageMonthlyInr: number;
  transferMonthlyInr: number;
  totalMonthlyInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  hourlySplit: Array<{
    hour: number;
    label: string;
    reserved: number;
    onDemand: number;
    needed: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  bestCloudCumulativeInr: number;
  onDemandCumulativeInr: number;
  mixedPlanCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  horizonMonths: number;
  serverCount: number;
  onPremiseUpfrontInr: number;
  bestCloudLabel: string;
  bestCloudMonthlyInr: number;
  breakEvenMonth: number | null;
  points: BreakEvenPoint[];
}

export interface Recommendation {
  serviceModel: ServiceModel;
  serviceRuleId: string;
  serviceReason: string;
  deploymentModel: DeploymentModel;
  deploymentRuleId: string;
  deploymentReason: string;
  summary: string;
}

export interface EstimateResult {
  parameters: typeof SYSTEM_PARAMETERS;
  workload: WorkloadInput;
  metrics: {
    peakRps: number;
    avgRps: number;
    minRps: number;
    burstRatio: number;
    storageMonthlyInr: number;
    transferMonthlyInr: number;
  };
  costComparison: CostBreakdown[];
  iaasSizes: CostBreakdown[];
  cheapestOptionId: string;
  recommendation: Recommendation;
  elasticity: {
    paas: ElasticitySimulation;
    iaasBySize: Record<IaaSSizeId, ElasticitySimulation>;
    recommendedBasis: "paas" | IaaSSizeId;
  };
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenAnalysis;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function instancesNeededForHour(
  rps: number,
  capacityRps: number,
  targetUtilisation: number = SYSTEM_PARAMETERS.targetUtilisation,
  minInstances: number = SYSTEM_PARAMETERS.minInstances
): number {
  if (rps <= 0) return minInstances;
  const effectiveCap = capacityRps * targetUtilisation;
  return Math.max(minInstances, Math.ceil(rps / effectiveCap));
}

export function simulateElasticity(
  hourlyRps: number[],
  capacityRps: number,
  hourlyRateInr: number,
  basisLabel: string
): ElasticitySimulation {
  const {
    targetUtilisation,
    minInstances,
    scaleUpDelayHours,
    daysPerMonth,
  } = SYSTEM_PARAMETERS;

  const delay: number = scaleUpDelayHours;
  const effectiveCapacityRps = capacityRps * targetUtilisation;
  const needed = hourlyRps.map((rps) =>
    instancesNeededForHour(rps, capacityRps, targetUtilisation, minInstances)
  );
  const fixedPeakInstances = Math.max(...needed);

  const points: HourlySimulationPoint[] = [];
  let prevActive = needed[0] ?? minInstances;

  for (let h = 0; h < 24; h++) {
    const req = needed[h];
    let active: number;

    if (delay === 0) {
      active = req;
    } else if (h < delay) {
      active = needed[0] ?? minInstances;
    } else if (req <= prevActive) {
      active = req;
    } else {
      const readyFromPrior = needed[h - delay];
      active = Math.max(
        minInstances,
        Math.min(req, Math.max(prevActive, readyFromPrior))
      );
    }

    const shortfall = Math.max(0, req - active);
    points.push({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      rps: hourlyRps[h],
      needed: req,
      active,
      fixedPeak: fixedPeakInstances,
      isSlaBreach: shortfall > 0,
      shortfall,
    });

    prevActive = active;
  }

  const elasticInstanceHoursPerDay = needed.reduce((a, b) => a + b, 0);
  const fixedPeakInstanceHoursPerDay = fixedPeakInstances * 24;
  const wasteHours = Math.max(
    0,
    fixedPeakInstanceHoursPerDay - elasticInstanceHoursPerDay
  );
  const overProvisioningWastePct =
    fixedPeakInstanceHoursPerDay > 0
      ? round2((wasteHours / fixedPeakInstanceHoursPerDay) * 100)
      : 0;

  const elasticComputeMonthlyInr = round2(
    elasticInstanceHoursPerDay * daysPerMonth * hourlyRateInr
  );
  const fixedPeakComputeMonthlyInr = round2(
    fixedPeakInstanceHoursPerDay * daysPerMonth * hourlyRateInr
  );
  const moneySavedByScalingMonthlyInr = round2(
    fixedPeakComputeMonthlyInr - elasticComputeMonthlyInr
  );

  const slaBreachHours = points.filter((p) => p.isSlaBreach).map((p) => p.hour);

  return {
    basisLabel,
    capacityRpsPerInstance: capacityRps,
    effectiveCapacityRpsPerInstance: round2(effectiveCapacityRps),
    hourlyRateInr,
    points,
    fixedPeakInstances,
    elasticInstanceHoursPerDay,
    fixedPeakInstanceHoursPerDay,
    overProvisioningWastePct,
    elasticComputeMonthlyInr,
    fixedPeakComputeMonthlyInr,
    moneySavedByScalingMonthlyInr,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
  };
}

export function estimateWorkload(workload: WorkloadInput): EstimateResult {
  const { hoursPerMonth, daysPerMonth, targetUtilisation } = SYSTEM_PARAMETERS;
  const storageMonthlyInr = round2(
    workload.storageGb * ABES_RATE_CARD.storageInrPerGbMonth
  );
  const transferMonthlyInr = round2(
    workload.dataOutGb * ABES_RATE_CARD.dataTransferOutInrPerGb
  );

  const peakRps = Math.max(...workload.hourlyRps);
  const minRps = Math.min(...workload.hourlyRps);
  const avgRps = round2(
    workload.hourlyRps.reduce((sum, v) => sum + v, 0) / 24
  );
  const burstRatio = avgRps > 0 ? round2(peakRps / avgRps) : 1;

  // Elasticity simulations across all IaaS sizes + PaaS
  const iaasBySize: Record<IaaSSizeId, ElasticitySimulation> = {
    small: simulateElasticity(
      workload.hourlyRps,
      ABES_RATE_CARD.iaasVms.small.capacityRps,
      ABES_RATE_CARD.iaasVms.small.hourlyRateInr,
      ABES_RATE_CARD.iaasVms.small.label
    ),
    medium: simulateElasticity(
      workload.hourlyRps,
      ABES_RATE_CARD.iaasVms.medium.capacityRps,
      ABES_RATE_CARD.iaasVms.medium.hourlyRateInr,
      ABES_RATE_CARD.iaasVms.medium.label
    ),
    large: simulateElasticity(
      workload.hourlyRps,
      ABES_RATE_CARD.iaasVms.large.capacityRps,
      ABES_RATE_CARD.iaasVms.large.hourlyRateInr,
      ABES_RATE_CARD.iaasVms.large.label
    ),
  };

  const paasSim = simulateElasticity(
    workload.hourlyRps,
    ABES_RATE_CARD.paas.capacityRps,
    ABES_RATE_CARD.paas.hourlyRateInr,
    ABES_RATE_CARD.paas.label
  );

  // On-demand IaaS across all 3 VM sizes
  const sizeIds: IaaSSizeId[] = ["small", "medium", "large"];
  const iaasSizes: CostBreakdown[] = sizeIds.map((sizeId) => {
    const spec = ABES_RATE_CARD.iaasVms[sizeId];
    const sim = iaasBySize[sizeId];
    return {
      id: `iaas-${sizeId}`,
      label: spec.label,
      category: "on-demand-iaas",
      detail: `Elastic scaling · ₹${spec.hourlyRateInr}/hr · ${spec.capacityRps} req/s`,
      computeMonthlyInr: sim.elasticComputeMonthlyInr,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: round2(
        sim.elasticComputeMonthlyInr + storageMonthlyInr + transferMonthlyInr
      ),
      fixedPeakComputeMonthlyInr: sim.fixedPeakComputeMonthlyInr,
      instancesPeak: sim.fixedPeakInstances,
      vmSize: sizeId,
    };
  });

  const bestOnDemandIaas = iaasSizes.reduce((best, curr) =>
    curr.totalMonthlyInr < best.totalMonthlyInr ? curr : best
  );

  // Reserved IaaS (40% off, billed for all 720 hours/month) — choose cheapest VM size covering peak
  const reservedCandidates: CostBreakdown[] = sizeIds.map((sizeId) => {
    const spec = ABES_RATE_CARD.iaasVms[sizeId];
    const sim = iaasBySize[sizeId];
    const reservedRate =
      spec.hourlyRateInr * (1 - ABES_RATE_CARD.reservedIaaSDiscount);
    const compute = round2(sim.fixedPeakInstances * hoursPerMonth * reservedRate);
    return {
      id: "reserved-iaas",
      label: `Reserved ${spec.label}`,
      category: "reserved-iaas",
      detail: `${sim.fixedPeakInstances} instance(s) × 720 hrs × ₹${round2(reservedRate)}/hr (40% off)`,
      computeMonthlyInr: compute,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: round2(compute + storageMonthlyInr + transferMonthlyInr),
      instancesPeak: sim.fixedPeakInstances,
      vmSize: sizeId,
    };
  });

  const bestReservedIaas = reservedCandidates.reduce((best, curr) =>
    curr.totalMonthlyInr < best.totalMonthlyInr ? curr : best
  );

  // PaaS cost
  const paasCost: CostBreakdown = {
    id: "paas",
    label: ABES_RATE_CARD.paas.label,
    category: "paas",
    detail: `Elastic scaling · ₹${ABES_RATE_CARD.paas.hourlyRateInr}/hr · ${ABES_RATE_CARD.paas.capacityRps} req/s`,
    computeMonthlyInr: paasSim.elasticComputeMonthlyInr,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: round2(
      paasSim.elasticComputeMonthlyInr + storageMonthlyInr + transferMonthlyInr
    ),
    fixedPeakComputeMonthlyInr: paasSim.fixedPeakComputeMonthlyInr,
    instancesPeak: paasSim.fixedPeakInstances,
  };

  // SaaS cost
  const saasCompute = round2(
    workload.users * ABES_RATE_CARD.saas.monthlyPerUserInr
  );
  const saasCost: CostBreakdown = {
    id: "saas",
    label: ABES_RATE_CARD.saas.label,
    category: "saas",
    detail: `${workload.users.toLocaleString("en-IN")} users × ₹${ABES_RATE_CARD.saas.monthlyPerUserInr}/user/month (unlimited req/s)`,
    computeMonthlyInr: saasCompute,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: round2(
      saasCompute + storageMonthlyInr + transferMonthlyInr
    ),
  };

  // On-premise cost (= VM Large capacity, 400 req/s)
  const onPremServers = instancesNeededForHour(
    peakRps,
    ABES_RATE_CARD.onPremise.capacityRps,
    targetUtilisation,
    SYSTEM_PARAMETERS.minInstances
  );
  const onPremUpfront =
    onPremServers * ABES_RATE_CARD.onPremise.oneTimeHardwareInr;
  const onPremMonthlyHardware =
    onPremUpfront / ABES_RATE_CARD.onPremise.amortizationMonths;
  const onPremMonthlyPower =
    onPremServers * ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr;
  const onPremCompute = round2(onPremMonthlyHardware + onPremMonthlyPower);

  const onPremCost: CostBreakdown = {
    id: "on-premise",
    label: ABES_RATE_CARD.onPremise.label,
    category: "on-premise",
    detail: `${onPremServers} server(s) · ₹${onPremUpfront.toLocaleString("en-IN")} over 36 mo + ₹${onPremMonthlyPower.toLocaleString("en-IN")}/mo upkeep`,
    computeMonthlyInr: onPremCompute,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: round2(
      onPremCompute + storageMonthlyInr + transferMonthlyInr
    ),
    upfrontCapexInr: onPremUpfront,
    instancesPeak: onPremServers,
  };

  const costComparison: CostBreakdown[] = [
    {
      ...bestOnDemandIaas,
      id: "on-demand-iaas",
      label: `On-Demand ${ABES_RATE_CARD.iaasVms[bestOnDemandIaas.vmSize!].label}`,
    },
    bestReservedIaas,
    paasCost,
    saasCost,
    onPremCost,
  ];

  const cheapestOption = costComparison.reduce((best, curr) =>
    curr.totalMonthlyInr < best.totalMonthlyInr ? curr : best
  );

  // Mixed plan optimizer (bonus): reserved base + on-demand peaks
  let bestMixed: MixedPlanResult | null = null;
  for (const sizeId of sizeIds) {
    const spec = ABES_RATE_CARD.iaasVms[sizeId];
    const sim = iaasBySize[sizeId];
    const needed = sim.points.map((p) => p.needed);
    const maxNeeded = sim.fixedPeakInstances;
    const reservedRate =
      spec.hourlyRateInr * (1 - ABES_RATE_CARD.reservedIaaSDiscount);

    for (let r = 0; r <= maxNeeded; r++) {
      const reservedMonthly = round2(r * hoursPerMonth * reservedRate);
      let onDemandHoursPerDay = 0;
      let maxOnDemand = 0;
      const hourlySplit = sim.points.map((p, idx) => {
        const od = Math.max(0, needed[idx] - r);
        onDemandHoursPerDay += od;
        if (od > maxOnDemand) maxOnDemand = od;
        return {
          hour: p.hour,
          label: p.label,
          reserved: Math.min(r, needed[idx]),
          onDemand: od,
          needed: needed[idx],
        };
      });
      const onDemandMonthly = round2(
        onDemandHoursPerDay * daysPerMonth * spec.hourlyRateInr
      );
      const total = round2(
        reservedMonthly + onDemandMonthly + storageMonthlyInr + transferMonthlyInr
      );

      if (!bestMixed || total < bestMixed.totalMonthlyInr) {
        bestMixed = {
          vmSize: sizeId,
          vmLabel: spec.label,
          reservedInstances: r,
          maxOnDemandInstances: maxOnDemand,
          reservedComputeMonthlyInr: reservedMonthly,
          onDemandComputeMonthlyInr: onDemandMonthly,
          storageMonthlyInr,
          transferMonthlyInr,
          totalMonthlyInr: total,
          savingsVsOnDemandInr: round2(bestOnDemandIaas.totalMonthlyInr - total),
          savingsVsReservedInr: round2(bestReservedIaas.totalMonthlyInr - total),
          hourlySplit,
        };
      }
    }
  }

  const mixedPlan = bestMixed!;

  // Recommendation engine (mapped 1:1 to DECISION_RULES)
  let serviceModel: ServiceModel;
  let serviceRuleId: string;
  let serviceReason: string;

  const cheapestIaasOrPaas = Math.min(
    bestOnDemandIaas.totalMonthlyInr,
    bestReservedIaas.totalMonthlyInr,
    paasCost.totalMonthlyInr
  );

  if (workload.needsOsControl) {
    serviceModel = "IaaS";
    serviceRuleId = "S1";
    serviceReason =
      "You requested OS-level control, so IaaS is required to manage custom software, kernels, or runtime configs directly.";
  } else if (saasCost.totalMonthlyInr <= cheapestIaasOrPaas) {
    serviceModel = "SaaS";
    serviceRuleId = "S2";
    serviceReason = `No OS-level control is needed and SaaS (₹${saasCost.totalMonthlyInr.toLocaleString("en-IN")}/mo for ${workload.users} users) is the lowest-cost cloud option with zero infrastructure upkeep.`;
  } else {
    serviceModel = "PaaS";
    serviceRuleId = "S3";
    serviceReason = `No OS-level control is needed and PaaS (₹${paasCost.totalMonthlyInr.toLocaleString("en-IN")}/mo) or managed compute beats SaaS (₹${saasCost.totalMonthlyInr.toLocaleString("en-IN")}/mo) while offloading server patching and scaling.`;
  }

  let deploymentModel: DeploymentModel;
  let deploymentRuleId: string;
  let deploymentReason: string;
  const singleOnPremEffectiveCap =
    ABES_RATE_CARD.onPremise.capacityRps * targetUtilisation;

  if (
    workload.dataMustStayOnCampus &&
    (peakRps > singleOnPremEffectiveCap || burstRatio >= 2.5)
  ) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "D1";
    deploymentReason = `Data must stay on campus, yet peak demand (${peakRps} req/s, ${burstRatio}× average) exceeds a single on-premise server (${round2(singleOnPremEffectiveCap)} req/s effective) or is highly bursty—keep data local and burst stateless spikes to the cloud.`;
  } else if (workload.dataMustStayOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "D2";
    deploymentReason = `Data must stay on campus and traffic (peak ${peakRps} req/s, ${burstRatio}× average) fits predictably on dedicated private infrastructure.`;
  } else if (workload.sharedWithCommunity) {
    deploymentModel = "Community";
    deploymentRuleId = "D3";
    deploymentReason =
      "This workload is shared with partner colleges/institutions, so a community cloud pools cost and compliance policies across members.";
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "D4";
    deploymentReason =
      "No campus data-residency or community-sharing constraint exists, so a public cloud gives the best elasticity and pay-as-you-go economics.";
  }

  const recommendation: Recommendation = {
    serviceModel,
    serviceRuleId,
    serviceReason,
    deploymentModel,
    deploymentRuleId,
    deploymentReason,
    summary: `${serviceModel} on ${deploymentModel} Cloud`,
  };

  // Break-even chart (cumulative cash outflow over 48 months)
  const cloudCandidates = [
    { label: bestOnDemandIaas.label, monthly: bestOnDemandIaas.totalMonthlyInr },
    { label: bestReservedIaas.label, monthly: bestReservedIaas.totalMonthlyInr },
    { label: paasCost.label, monthly: paasCost.totalMonthlyInr },
    { label: saasCost.label, monthly: saasCost.totalMonthlyInr },
    {
      label: `Mixed (${mixedPlan.reservedInstances}R + OD ${ABES_RATE_CARD.iaasVms[mixedPlan.vmSize].id})`,
      monthly: mixedPlan.totalMonthlyInr,
    },
  ];
  const bestCloud = cloudCandidates.reduce((b, c) =>
    c.monthly < b.monthly ? c : b
  );

  const horizonMonths = 48;
  let breakEvenMonth: number | null = null;
  const breakEvenPoints: BreakEvenPoint[] = [];

  for (let m = 1; m <= horizonMonths; m++) {
    const onPremCum = round2(
      onPremUpfront +
        m * (onPremMonthlyPower + storageMonthlyInr + transferMonthlyInr)
    );
    const bestCloudCum = round2(m * bestCloud.monthly);
    const onDemandCum = round2(m * bestOnDemandIaas.totalMonthlyInr);
    const mixedCum = round2(m * mixedPlan.totalMonthlyInr);

    if (breakEvenMonth === null && onPremCum <= bestCloudCum) {
      breakEvenMonth = m;
    }

    breakEvenPoints.push({
      month: m,
      onPremiseCumulativeInr: onPremCum,
      bestCloudCumulativeInr: bestCloudCum,
      onDemandCumulativeInr: onDemandCum,
      mixedPlanCumulativeInr: mixedCum,
    });
  }

  const recommendedBasis: "paas" | IaaSSizeId =
    serviceModel === "IaaS" ? bestOnDemandIaas.vmSize! : "paas";

  return {
    parameters: SYSTEM_PARAMETERS,
    workload,
    metrics: {
      peakRps,
      avgRps,
      minRps,
      burstRatio,
      storageMonthlyInr,
      transferMonthlyInr,
    },
    costComparison,
    iaasSizes,
    cheapestOptionId: cheapestOption.id,
    recommendation,
    elasticity: {
      paas: paasSim,
      iaasBySize,
      recommendedBasis,
    },
    mixedPlan,
    breakEven: {
      horizonMonths,
      serverCount: onPremServers,
      onPremiseUpfrontInr: onPremUpfront,
      bestCloudLabel: bestCloud.label,
      bestCloudMonthlyInr: bestCloud.monthly,
      breakEvenMonth,
      points: breakEvenPoints,
    },
  };
}
