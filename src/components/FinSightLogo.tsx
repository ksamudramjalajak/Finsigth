import React from "react";
import { cn } from "@/lib/utils";

export function FinSightLogo({
  size = "md",
  lightText = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  lightText?: boolean;
  className?: string;
}) {
  const iconSize = size === "lg" ? 36 : size === "sm" ? 26 : 30;
  const textSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="fsGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#c026d3" />
          </linearGradient>
        </defs>
        <rect
          x="18"
          y="2"
          width="22.6"
          height="22.6"
          rx="5"
          transform="rotate(45 18 2)"
          fill="url(#fsGrad)"
        />
        <path
          d="M11 19L15.5 14.5L19 18L25 12"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21.5 12H25V15.5"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          "font-bold tracking-tight font-ibm-plex-serif",
          textSize,
          lightText ? "text-white" : "text-foreground"
        )}
      >
        FinSight
      </span>
    </div>
  );
}
