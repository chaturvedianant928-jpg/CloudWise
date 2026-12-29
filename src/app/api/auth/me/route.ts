import { NextResponse } from "next/server";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json(
    {
      configured: isAuthConfigured(),
      authenticated: Boolean(user),
      user: user ? { email: user.email, role: user.role } : null,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
