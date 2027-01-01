import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

export type StudioTab = "curate" | "converter";

const TABS: { id: StudioTab; label: string }[] = [
  { id: "curate", label: "Mood Curation" },
  { id: "converter", label: "Playlist Exporter" },
];

interface StudioNavProps {
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
}

export function StudioNav({ activeTab, onTabChange }: StudioNavProps) {
  return (
    <nav
      aria-label="Studio tools"
      className="sticky top-0 z-30 w-full border-b border-white/[0.06] bg-[#09090b]/85 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 md:px-10">
        <BrandMark />
        <p className="hidden font-mono text-[11px] text-zinc-400 lg:block">
          Spotify · YouTube Music · JioSaavn · Apple Music
        </p>
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-zinc-900/90 p-1">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => onTabChange(id)}
              className={cn(
                "rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors sm:px-3.5 sm:text-xs",
                activeTab === id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-zinc-400 hover:text-zinc-100",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
