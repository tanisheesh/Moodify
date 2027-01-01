import type { ReactNode } from "react";
import { PageShell } from "@/components/page-shell";
import { SITE_NAME, SITE_URL } from "@/config/site";

interface LegalPageProps {
  title: string;
  lastUpdated: string;
  sections: { title: string; body: ReactNode }[];
}

export function LegalPage({ title, lastUpdated, sections }: LegalPageProps) {
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 py-12 text-sm leading-7 text-zinc-300 [&_a]:font-medium [&_a]:text-zinc-100 [&_a]:underline [&_a]:underline-offset-4">
        <h1 className="text-3xl font-semibold text-zinc-100">{title}</h1>
        <p className="mt-2 text-xs text-zinc-400">
          Last updated: <time dateTime={lastUpdated}>{lastUpdated}</time> ·
          Applies to {SITE_NAME} ({SITE_URL})
        </p>
        {sections.map((section) => (
          <section key={section.title} className="mt-8 space-y-3">
            <h2 className="text-lg font-semibold text-zinc-100">
              {section.title}
            </h2>
            {section.body}
          </section>
        ))}
      </article>
    </PageShell>
  );
}
