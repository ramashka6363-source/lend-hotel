import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type CardTone = "surface" | "muted";

const toneClasses: Record<CardTone, string> = {
  surface: "border-line/80 bg-surface shadow-soft",
  muted: "border-line/70 bg-surface-muted",
};

export type CardProps = ComponentProps<"div"> & {
  tone?: CardTone;
};

export function Card({ tone = "surface", className, ...props }: CardProps) {
  return (
    <div
      className={cn("theme-card rounded-card border p-6 sm:p-7", toneClasses[tone], className)}
      {...props}
    />
  );
}
