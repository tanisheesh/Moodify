"use client";

import { Disc3, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ArtworkProps {
  src?: string;
  alt: string;
  size: number;
  className?: string;
  fallbackIcon?: LucideIcon;
}

/** Cover art from a platform CDN, with an icon when it is missing or broken. */
export function Artwork({
  src,
  alt,
  size,
  className,
  fallbackIcon: FallbackIcon = Disc3,
}: ArtworkProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const boxClass = cn(
    "shrink-0 overflow-hidden border-white/10 bg-zinc-950",
    className,
  );

  if (!src || src === failedSrc) {
    return (
      <div
        className={cn(
          "flex items-center justify-center text-zinc-500",
          boxClass,
        )}
      >
        <FallbackIcon size={Math.min(36, size / 3)} aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className={boxClass}>
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        unoptimized
        onError={() => setFailedSrc(src)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
