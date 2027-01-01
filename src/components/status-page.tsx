import Link from "next/link";
import type { ReactNode } from "react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

interface StatusPageProps {
  eyebrow: string;
  title: string;
  message: string;
  children?: ReactNode;
}

export function StatusPage({
  eyebrow,
  title,
  message,
  children,
}: StatusPageProps) {
  return (
    <PageShell>
      <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-zinc-100">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">{message}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {children}
          <Button asChild variant="outline">
            <Link href="/">Back to the studio</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
