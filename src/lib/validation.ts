export interface WorkloadInput {
  name?: string;
  users: number;
  hourlyRps: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataMustStayOnCampus: boolean;
  sharedWithCommunity?: boolean;
}

export interface ValidationResult {
  ok: true;
  data: WorkloadInput;
}

export interface ValidationError {
  ok: false;
  error: string;
  details: string[];
}

export function validateWorkloadInput(
  raw: unknown
): ValidationResult | ValidationError {
  const details: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      error: "Request body must be a JSON object.",
      details: ["Expected an object with users, hourlyRps (24 values), storageGb, dataOutGb, needsOsControl, and dataMustStayOnCampus."],
    };
  }

  const input = raw as Record<string, unknown>;

  const name =
    typeof input.name === "string" && input.name.trim().length > 0
      ? input.name.trim().slice(0, 80)
      : "Untitled Scenario";

  const users = Number(input.users);
  if (!Number.isFinite(users) || users < 1 || users > 1_000_000) {
    details.push("users must be a number between 1 and 1,000,000.");
  }

  const storageGb = Number(input.storageGb);
  if (!Number.isFinite(storageGb) || storageGb < 0 || storageGb > 1_000_000) {
    details.push("storageGb must be a number between 0 and 1,000,000.");
  }

  const dataOutGb = Number(input.dataOutGb);
  if (!Number.isFinite(dataOutGb) || dataOutGb < 0 || dataOutGb > 1_000_000) {
    details.push("dataOutGb must be a number between 0 and 1,000,000.");
  }

  if (!Array.isArray(input.hourlyRps) || input.hourlyRps.length !== 24) {
    details.push("hourlyRps must be an array of exactly 24 numbers (hours 0–23).");
  } else {
    const invalidHours: number[] = [];
    for (let h = 0; h < 24; h++) {
      const val = Number(input.hourlyRps[h]);
      if (!Number.isFinite(val) || val < 0 || val > 100_000) {
        invalidHours.push(h);
      }
    }
    if (invalidHours.length > 0) {
      details.push(
        `hourlyRps values must be between 0 and 100,000 (invalid hour indices: ${invalidHours.join(", ")}).`
      );
    }
  }

  if (typeof input.needsOsControl !== "boolean") {
    details.push("needsOsControl must be a boolean (true or false).");
  }

  if (typeof input.dataMustStayOnCampus !== "boolean") {
    details.push("dataMustStayOnCampus must be a boolean (true or false).");
  }

  if (
    input.sharedWithCommunity !== undefined &&
    typeof input.sharedWithCommunity !== "boolean"
  ) {
    details.push("sharedWithCommunity must be a boolean when provided.");
  }

  if (details.length > 0) {
    return {
      ok: false,
      error: "Invalid workload parameters.",
      details,
    };
  }

  return {
    ok: true,
    data: {
      name,
      users: Math.round(users),
      hourlyRps: (input.hourlyRps as unknown[]).map((v) =>
        Math.round(Number(v) * 100) / 100
      ),
      storageGb: Math.round(storageGb * 100) / 100,
      dataOutGb: Math.round(dataOutGb * 100) / 100,
      needsOsControl: input.needsOsControl as boolean,
      dataMustStayOnCampus: input.dataMustStayOnCampus as boolean,
      sharedWithCommunity: Boolean(input.sharedWithCommunity),
    },
  };
}
