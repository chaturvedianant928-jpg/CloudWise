import { WORKLOAD_PRESETS } from "@/config/cloudConfig";
import { estimateWorkload } from "@/lib/cloudEngine";
import { validateWorkloadInput } from "@/lib/validation";

/**
 * GET /api/estimate returns API documentation and an example payload
 * so evaluators exploring the endpoint in a browser see how to call it.
 */
export async function GET() {
  const sample = WORKLOAD_PRESETS[0];
  return Response.json(
    {
      endpoint: "POST /api/estimate",
      description:
        "Accepts a workload JSON payload and returns service/deployment recommendation, monthly cost breakdown (compute, storage, transfer), 24-hour elasticity simulation, mixed reserved+on-demand plan, and on-premise break-even analysis.",
      samplePayload: {
        name: sample.name,
        users: sample.users,
        hourlyRps: sample.hourlyRps,
        storageGb: sample.storageGb,
        dataOutGb: sample.dataOutGb,
        needsOsControl: sample.needsOsControl,
        dataMustStayOnCampus: sample.dataMustStayOnCampus,
        sharedWithCommunity: false,
      },
    },
    { status: 200 }
  );
}

/**
 * POST /api/estimate takes the workload JSON and returns the full cost breakdown.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        error: "Invalid JSON body.",
        details: ["Make sure Content-Type is application/json and the body is valid JSON."],
      },
      { status: 400 }
    );
  }

  const parsed = validateWorkloadInput(body);
  if (!parsed.ok) {
    return Response.json(
      {
        error: parsed.error,
        details: parsed.details,
      },
      { status: 400 }
    );
  }

  const estimate = estimateWorkload(parsed.data);
  return Response.json(estimate, { status: 200 });
}
