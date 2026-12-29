import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { estimateWorkload } from "@/lib/cloudEngine";
import {
  insertScenario,
  isDatabaseConfigured,
  listScenarios,
} from "@/lib/db";
import { validateWorkloadInput } from "@/lib/validation";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        scenarios: [],
        error: "Database is not connected yet. Set DATABASE_URL in environment variables.",
      },
      { status: 503 }
    );
  }

  try {
    const scenarios = await listScenarios(50);
    return NextResponse.json(
      { configured: true, scenarios },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios from database." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cannot save scenario because DATABASE_URL is not configured yet. Connect Neon Postgres and add DATABASE_URL in Vercel or .env.local.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = validateWorkloadInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, details: parsed.details },
      { status: 400 }
    );
  }

  try {
    const user = await getSessionUser();
    const estimate = estimateWorkload(parsed.data);
    const id = crypto.randomBytes(5).toString("hex");
    const saved = await insertScenario(
      id,
      parsed.data.name ?? "Untitled Scenario",
      parsed.data,
      estimate,
      user?.email ?? null
    );
    return NextResponse.json(
      {
        ok: true,
        id: saved.id,
        url: `/scenario/${saved.id}`,
        scenario: saved,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
