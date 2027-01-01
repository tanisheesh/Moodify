import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  solid: "bg-zinc-100 font-semibold text-zinc-950 hover:bg-white",
  outline:
    "border border-white/[0.1] bg-zinc-950/70 font-medium text-zinc-200 hover:border-white/25 hover:text-white",
  accent:
    "border border-primary/40 bg-primary/10 font-medium text-zinc-100 hover:bg-primary hover:text-primary-foreground",
};

const SIZES = {
  sm: "px-2.5 py-1.5 text-[11px]",
  md: "px-3 py-1.5 text-xs",
};

interface PlatformLinkProps {
  href?: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  showIcon?: boolean;
  /** Describes the target when the visible text alone is ambiguous. */
  label?: string;
  className?: string;
}

/** External link to a music platform. Renders nothing without a match. */
export function PlatformLink({
  href,
  children,
  variant = "outline",
  size = "sm",
  showIcon = false,
  label,
  className,
}: PlatformLinkProps) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md transition-colors",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      {children}
      {label && <span className="sr-only">: {label}</span>}
      {showIcon && <ExternalLink size={12} aria-hidden="true" />}
    </a>
  );
}
