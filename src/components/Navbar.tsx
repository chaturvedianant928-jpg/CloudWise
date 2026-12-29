"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Cloud,
  LogIn,
  LogOut,
} from "lucide-react";

interface AuthStatus {
  authenticated: boolean;
  email: string | null;
}

const NAV_LINKS = [
  { href: "/", label: "Advisor" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/compare", label: "Compare" },
  { href: "/how-we-decide", label: "Methodology" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [auth, setAuth] = useState<AuthStatus>({
    authenticated: false,
    email: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAuth({
          authenticated: Boolean(data?.authenticated),
          email: data?.user?.email ?? null,
        });
      })
      .catch(() => {
        // Ignore transient nav fetch errors
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuth({ authenticated: false, email: null });
    router.refresh();
  }

  return (
    <header className="cw-glass-nav no-print sticky top-0 z-40">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#6382ff]/35 bg-[#6382ff]/12 text-[#8ea4ff]">
            <Cloud className="h-4 w-4" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-slate-100">
            CloudWise
          </span>
          <span className="hidden text-xs text-slate-500 sm:inline">
            / ABES Cloud
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 overflow-x-auto">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? "bg-white/[0.08] text-white"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {auth.authenticated ? (
            <>
              <span className="hidden max-w-[160px] truncate rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 lg:inline-block">
                {auth.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/[0.12] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/[0.14] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-white/[0.24] hover:bg-white/[0.08] transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              Evaluator login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
