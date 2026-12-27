import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export type BadgeVariant = "pine" | "clay" | "neutral" | "outline";

const variantClasses: Record<BadgeVariant, string> = {
  pine: "bg-pine-soft text-pine-dark",
  clay: "bg-clay-soft text-clay-dark",
  neutral: "bg-surface-muted text-ink-muted",
  outline: "border border-line-strong bg-transparent text-ink-muted",
};

export type BadgeProps = ComponentProps<"span"> & {
  variant?: BadgeVariant;
};

export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-medium leading-none",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
