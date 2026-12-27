import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ErrorCircleIcon,
  InfoIcon,
} from "./icons";

export type AlertVariant = "info" | "success" | "warning" | "error";

const variantStyles: Record<AlertVariant, { container: string; icon: string }> = {
  info: { container: "border-info/25 bg-info-soft", icon: "text-info" },
  success: { container: "border-success/25 bg-success-soft", icon: "text-success" },
  warning: { container: "border-warning/25 bg-warning-soft", icon: "text-warning" },
  error: { container: "border-danger/25 bg-danger-soft", icon: "text-danger" },
};

const variantIcons: Record<AlertVariant, typeof InfoIcon> = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: AlertTriangleIcon,
  error: ErrorCircleIcon,
};

export type AlertProps = Omit<ComponentProps<"div">, "title"> & {
  variant?: AlertVariant;
  title?: ReactNode;
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
  ...props
}: AlertProps) {
  const Icon = variantIcons[variant];
  const styles = variantStyles[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-2xl border px-4 py-3.5 text-sm leading-relaxed",
        styles.container,
        className,
      )}
      {...props}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", styles.icon)} />
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-semibold text-ink">{title}</p> : null}
        <div className="text-ink-muted">{children}</div>
      </div>
    </div>
  );
}
