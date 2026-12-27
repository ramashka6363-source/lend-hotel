import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type SectionSpacing = "default" | "compact" | "none";
type SectionTone = "canvas" | "surface" | "muted" | "pine";

const spacingClasses: Record<SectionSpacing, string> = {
  default: "py-16 sm:py-20 lg:py-28",
  compact: "py-10 sm:py-12",
  none: "",
};

const toneClasses: Record<SectionTone, string> = {
  canvas: "",
  surface: "bg-surface",
  muted: "bg-surface-muted",
  pine: "bg-pine-dark text-canvas",
};

export type SectionProps = ComponentProps<"section"> & {
  spacing?: SectionSpacing;
  tone?: SectionTone;
};

export function Section({
  spacing = "default",
  tone = "canvas",
  className,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(spacingClasses[spacing], toneClasses[tone], className)}
      {...props}
    />
  );
}
