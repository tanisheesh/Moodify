"use client";

import { useEffect, useState } from "react";
import { readText } from "@/lib/json";

const HEALTH_ENDPOINT = "/api/health";
const HEALTH_TIMEOUT_MS = 5000;

const STATUS = {
  checking: { dotClass: "bg-zinc-400", label: "Checking status..." },
  ok: { dotClass: "bg-emerald-500", label: "All Systems Functional" },
  degraded: { dotClass: "bg-amber-500", label: "System Degraded" },
};

const LINKS = [
  { href: "/api-docs", label: "API Docs" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "https://github.com/sponsors/tanisheesh", label: "♥ Sponsor" },
  { href: "https://buymeacoffee.com/tanisheesh", label: "Buy Me a Coffee" },
];

const LINK_CLASS = "transition-colors hover:text-zinc-100";

export function SiteFooter() {
  const [health, setHealth] = useState<keyof typeof STATUS>("checking");

  useEffect(() => {
    let isMounted = true;
    const checkHealth = async () => {
      let isHealthy = false;
      try {
        const res = await fetch(HEALTH_ENDPOINT, {
          cache: "no-store",
          signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
        });
        isHealthy = res.ok && readText(await res.json(), "status") === "ok";
      } catch {
        // An unreachable or slow endpoint is shown as degraded.
        isHealthy = false;
      }
      if (isMounted) setHealth(isHealthy ? "ok" : "degraded");
    };
    void checkHealth();
    return () => {
      isMounted = false;
    };
  }, []);

  const { dotClass, label } = STATUS[health];
  return (
    <footer className="relative z-10 mt-12 w-full border-t border-white/[0.06] px-4 py-6 text-xs text-zinc-400 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 md:flex-row">
        <p className="text-center md:text-left">
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> |{" "}
          <a
            href="https://tanisheesh.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-zinc-100 underline-offset-4 hover:underline"
          >
            Tanish Poddar
          </a>{" "}
          — crafted with{" "}
          <span aria-hidden="true" className="text-primary-soft">
            ❤
          </span>
        </p>
        <nav
          aria-label="Footer links and system status"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
        >
          <a
            href={HEALTH_ENDPOINT}
            className={`inline-flex items-center gap-2 ${LINK_CLASS}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${dotClass}`}
            />
            <span aria-live="polite">{label}</span>
          </a>
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={LINK_CLASS}
              {...(link.href.startsWith("https:")
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
