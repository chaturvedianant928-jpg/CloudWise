import { PROJECT_INFO } from "@/config/cloudConfig";

/**
 * Mandatory GET /health endpoint for evaluator verification.
 * Returns roll_no, problem (2), and short Git commit SHA.
 *
 * Vercel injects VERCEL_GIT_COMMIT_SHA automatically on every build.
 */
export async function GET() {
  const fullSha =
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.NEXT_PUBLIC_GIT_COMMIT ??
    "local";

  const commit = fullSha === "local" ? "local" : fullSha.slice(0, 7);

  return Response.json(
    {
      roll_no: PROJECT_INFO.rollNo,
      problem: PROJECT_INFO.problem,
      commit,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
