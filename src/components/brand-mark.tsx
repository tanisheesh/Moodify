export function BrandMark() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 14V10M8 17V7M12 19V5M16 17V7M20 14V10"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="text-primary"
          />
        </svg>
      </span>
      <span className="text-base font-bold tracking-tight text-zinc-100">
        <span className="text-primary-soft">M</span>OODIFY
      </span>
    </span>
  );
}
