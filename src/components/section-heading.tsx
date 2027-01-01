interface SectionHeadingProps {
  eyebrow: string;
  title: string;
}

export function SectionHeading({ eyebrow, title }: SectionHeadingProps) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
        {eyebrow}
      </p>
      <h2 className="mt-1 text-lg font-semibold text-zinc-100">{title}</h2>
    </div>
  );
}
