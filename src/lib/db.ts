import { neon } from "@neondatabase/serverless";
import type { EstimateResult } from "@/lib/cloudEngine";
import type { WorkloadInput } from "@/lib/validation";

/**
 * Neon Serverless Postgres helper.
 * Uses DATABASE_URL from environment variables only (never hardcoded).
 * Automatically ensures the `scenarios` table exists on first query.
 */

export interface SavedScenarioRecord {
  id: string;
  name: string;
  workload: WorkloadInput;
  estimate: EstimateResult;
  createdAt: string;
  createdBy: string | null;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Add your Neon Postgres connection string in environment variables."
    );
  }
  return neon(url);
}

let schemaReady = false;

export async function ensureSchema(): Promise<void> {
  if (schemaReady) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      workload_json JSONB NOT NULL,
      estimate_json JSONB NOT NULL,
      created_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaReady = true;
}

function mapRow(row: Record<string, unknown>): SavedScenarioRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    workload: row.workload_json as WorkloadInput,
    estimate: row.estimate_json as EstimateResult,
    createdBy: row.created_by ? String(row.created_by) : null,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function insertScenario(
  id: string,
  name: string,
  workload: WorkloadInput,
  estimate: EstimateResult,
  createdBy: string | null
): Promise<SavedScenarioRecord> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO scenarios (id, name, workload_json, estimate_json, created_by)
    VALUES (${id}, ${name}, ${JSON.stringify(workload)}::jsonb, ${JSON.stringify(estimate)}::jsonb, ${createdBy})
    RETURNING id, name, workload_json, estimate_json, created_by, created_at
  `;
  return mapRow(rows[0] as Record<string, unknown>);
}

export async function listScenarios(limit = 50): Promise<SavedScenarioRecord[]> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, workload_json, estimate_json, created_by, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => mapRow(row as Record<string, unknown>));
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, workload_json, estimate_json, created_by, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return mapRow(rows[0] as Record<string, unknown>);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM scenarios
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}
