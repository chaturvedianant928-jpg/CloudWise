/**
 * Single source of truth for CloudWise system parameters,
 * student metadata, and the fictional ABES Cloud rate card.
 *
 * All values come directly from Problem 2 (CloudWise) Page 1.
 * Keeping them here makes live viva changes quick and safe.
 */

export const PROJECT_INFO = {
  name: "CloudWise",
  studentName: "Anant Chaturvedi",
  rollNo: "2500320100182",
  problem: 2,
  section: "CSE 1",
  course: "Fundamental Cloud Computing (25VA302)",
  githubRepo: "https://github.com/chaturvedianant928-jpg/CloudWise",
} as const;

export const SYSTEM_PARAMETERS = {
  /** Target CPU/capacity utilisation per instance (70%). */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour of the day. */
  minInstances: 1,
  /** Hours a newly added instance takes before it can serve traffic. */
  scaleUpDelayHours: 1,
  /** Number of days assumed in one billing month. */
  daysPerMonth: 30,
  /** Hours in a 30-day billing month (30 × 24 = 720). */
  hoursPerMonth: 720,
} as const;

export type IaaSSizeId = "small" | "medium" | "large";

export interface IaaSVmSpec {
  id: IaaSSizeId;
  label: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

export const ABES_RATE_CARD = {
  currency: "INR",
  iaasVms: {
    small: {
      id: "small",
      label: "IaaS VM Small (2 vCPU, 4 GB)",
      vcpu: 2,
      ramGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium (4 vCPU, 8 GB)",
      vcpu: 4,
      ramGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large (8 vCPU, 16 GB)",
      vcpu: 8,
      ramGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } satisfies Record<IaaSSizeId, IaaSVmSpec>,

  /** Reserved IaaS gives 40% off, billed for all 720 hours of the month. */
  reservedIaaSDiscount: 0.4,

  /** PaaS app instance: scales one instance at a time. */
  paas: {
    label: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
  },

  /** SaaS subscription: per user per month, unlimited capacity. */
  saas: {
    label: "SaaS Subscription",
    monthlyPerUserInr: 150,
  },

  /** On-premise server (= VM Large equivalent capacity). */
  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeHardwareInr: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeepInr: 3000,
    capacityRps: 400,
  },

  /** Shared storage & egress pricing across cloud options. */
  storageInrPerGbMonth: 2,
  dataTransferOutInrPerGb: 5,
} as const;

export interface WorkloadPreset {
  id: string;
  name: string;
  description: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataMustStayOnCampus: boolean;
  hourlyRps: number[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Daytime spikes during lectures, exams, and attendance hours; quiet overnight.",
    users: 800,
    storageGb: 250,
    dataOutGb: 180,
    needsOsControl: false,
    dataMustStayOnCampus: true,
    hourlyRps: [
      15, 10, 8, 8, 10, 20, 45, 95, 180, 260, 310, 290, 210, 240, 280, 250, 170,
      110, 80, 65, 50, 35, 25, 18,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    description: "Sharp lunch and dinner surges with low early-morning traffic.",
    users: 1200,
    storageGb: 400,
    dataOutGb: 600,
    needsOsControl: false,
    dataMustStayOnCampus: false,
    hourlyRps: [
      45, 25, 15, 12, 10, 18, 35, 70, 110, 95, 140, 320, 460, 420, 210, 130, 150,
      240, 410, 520, 480, 310, 160, 90,
    ],
  },
  {
    id: "steady-api",
    name: "Steady B2B API",
    description: "Predictable 24x7 workload ideal for reserved capacity or mixed plans.",
    users: 150,
    storageGb: 120,
    dataOutGb: 250,
    needsOsControl: true,
    dataMustStayOnCampus: false,
    hourlyRps: [
      180, 175, 170, 170, 175, 185, 195, 210, 225, 235, 240, 245, 240, 245, 250,
      240, 230, 220, 210, 205, 200, 195, 190, 185,
    ],
  },
];
