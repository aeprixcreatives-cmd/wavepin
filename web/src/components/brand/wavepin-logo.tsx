import React from "react";
import { cn } from "@/lib/utils";

interface WavepinBadgeProps {
  className?: string;
}

export function WavepinBadge({ className }: WavepinBadgeProps) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-9 w-9 shrink-0", className)}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="84"
        height="84"
        rx="20"
        fill="#09090B"
        stroke="#27272A"
        strokeWidth="2"
      />
      <g transform="translate(10.04, 19.6) scale(0.566)">
        <polygon points="10.55,10 31.55,10 43.47,30.64 32.97,48.83" fill="#FFFFFF" />
        <polygon points="60,10 72.23,31.17 47.5,74 35.27,52.83" fill="#FFFFFF" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M74.53,35.17 L84.73,52.83 L72.5,74 L62.31,56.35 Z M73.52,47.8 A5.0,5.0 0 1,0 73.52,57.8 A5.0,5.0 0 1,0 73.52,47.8 Z"
          fill="#10B981"
        />
        <polygon points="88.45,10 109.45,10 87.03,48.83 76.53,30.64" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

interface WavepinLogoProps {
  className?: string;
  badgeClassName?: string;
  subtitle?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function WavepinLogo({
  className,
  badgeClassName,
  subtitle,
  showTagline = false,
  size = "md",
}: WavepinLogoProps) {
  const titleSize =
    size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-lg";
  const defaultBadgeSize =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const subText = subtitle ?? (showTagline ? "LIVE SIGNALS. EXACT COUNTS." : undefined);

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <WavepinBadge className={cn(defaultBadgeSize, badgeClassName)} />
      <div className="leading-none text-left">
        <span className={cn("font-extrabold tracking-tight text-foreground block", titleSize)}>
          Wavepin
        </span>
        {subText && (
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400 mt-1">
            {subText}
          </span>
        )}
      </div>
    </div>
  );
}
