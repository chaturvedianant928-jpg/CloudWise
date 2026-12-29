import crypto from "crypto";
import { cookies } from "next/headers";

/**
 * Stateless HMAC-SHA256 session auth for the evaluator test login.
 * Nothing is stored in server memory or on disk — works across Vercel serverless instances.
 *
 * All credentials come strictly from environment variables (no secrets in code):
 * - EVAL_LOGIN_EMAIL
 * - EVAL_LOGIN_PASSWORD
 * - SESSION_SECRET
 */

export const SESSION_COOKIE_NAME = "cloudwise_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface SessionUser {
  email: string;
  role: "evaluator";
  exp: number;
}

function getAuthConfig() {
  const email = process.env.EVAL_LOGIN_EMAIL?.trim();
  const password = process.env.EVAL_LOGIN_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  return { email, password, secret };
}

export function isAuthConfigured(): boolean {
  const { email, password, secret } = getAuthConfig();
  return Boolean(email && password && secret);
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCredentials(email: string, password: string): boolean {
  const cfg = getAuthConfig();
  if (!cfg.email || !cfg.password || !cfg.secret) return false;
  return (
    safeEqual(email.trim().toLowerCase(), cfg.email.toLowerCase()) &&
    safeEqual(password, cfg.password)
  );
}

export function createSessionToken(email: string): string {
  const { secret } = getAuthConfig();
  if (!secret) {
    throw new Error("SESSION_SECRET environment variable is not configured.");
  }
  const payload: SessionUser = {
    email: email.trim().toLowerCase(),
    role: "evaluator",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = signPayload(payloadB64, secret);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  const { secret } = getAuthConfig();
  if (!token || !secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;

  const expectedSig = signPayload(payloadB64, secret);
  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as SessionUser;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
