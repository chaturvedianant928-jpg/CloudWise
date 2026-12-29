import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle, Loader2 } from "lucide-react";
import { getScenarioById, isDatabaseConfigured } from "@/lib/db";
import ScenarioDetailClient from "@/components/ScenarioDetailClient";

async function ScenarioLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-400" />
        <h1 className="mt-4 text-xl font-bold text-white">
          Database Not Connected
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Set <code className="text-cyan-300">DATABASE_URL</code> to load saved scenarios.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Back to Advisor
        </Link>
      </main>
    );
  }

  const scenario = await getScenarioById(id);

  if (!scenario) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
        <h1 className="mt-4 text-xl font-bold text-white">
          Scenario Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          No saved scenario exists for ID{" "}
          <code className="text-rose-300">{id}</code>.
        </p>
        <Link
          href="/scenarios"
          className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Browse Saved Scenarios
        </Link>
      </main>
    );
  }

  return <ScenarioDetailClient scenario={scenario} />;
}

export default function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center py-24 text-sm text-slate-400 gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading scenario report...
        </main>
      }
    >
      <ScenarioLoader params={params} />
    </Suspense>
  );
}
