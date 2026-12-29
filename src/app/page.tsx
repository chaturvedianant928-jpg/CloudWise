import { PROJECT_INFO, SYSTEM_PARAMETERS } from "@/config/cloudConfig";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300 border border-indigo-500/30">
          Problem {PROJECT_INFO.problem} · {PROJECT_INFO.course}
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
          {PROJECT_INFO.name}
        </h1>
        <p className="mt-2 text-slate-300">
          Cloud service-model, deployment-model, and cost advisor for the ABES
          Cloud rate card.
        </p>

        <div className="mt-6 rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-sm text-slate-300 space-y-1">
          <p>
            <span className="text-slate-500">Student:</span>{" "}
            {PROJECT_INFO.studentName} ({PROJECT_INFO.rollNo})
          </p>
          <p>
            <span className="text-slate-500">Target utilisation:</span>{" "}
            {SYSTEM_PARAMETERS.targetUtilisation * 100}%
          </p>
          <p>
            <span className="text-slate-500">Min instances:</span>{" "}
            {SYSTEM_PARAMETERS.minInstances}
          </p>
          <p>
            <span className="text-slate-500">Scale-up delay:</span>{" "}
            {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/health"
            className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
          >
            Check GET /health
          </a>
          <a
            href={PROJECT_INFO.githubRepo}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
          >
            GitHub Repository
          </a>
        </div>
      </div>
    </main>
  );
}
