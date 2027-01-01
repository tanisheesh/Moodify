import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { SiteFooter } from "@/components/site-footer";

/** Header and footer for every page other than the studio itself. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 md:px-10">
          <Link href="/" aria-label="Moodify home" className="inline-block">
            <BrandMark />
          </Link>
        </div>
      </header>
      <main className="flex w-full flex-1 flex-col">{children}</main>
      <SiteFooter />
    </div>
  );
}
