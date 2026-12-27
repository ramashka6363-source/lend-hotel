import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "inverse"
  | "outlineLight"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-pine text-surface hover:bg-pine-dark",
  secondary:
    "border border-line-strong bg-surface text-ink hover:border-pine hover:bg-pine-soft/50 hover:text-pine-dark",
  ghost: "bg-transparent text-ink hover:bg-pine-soft/70 hover:text-pine-dark",
  inverse: "bg-canvas text-pine-dark hover:bg-surface focus-visible:outline-sand",
  outlineLight:
    "border border-canvas/40 bg-transparent text-canvas hover:border-canvas hover:bg-canvas/10 focus-visible:outline-sand",
  danger: "bg-danger text-surface hover:bg-danger/90",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-sm sm:text-[0.9375rem]",
  lg: "h-12 px-6 text-base",
};

const baseStyles =
  "theme-button inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium tracking-[0.01em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55";

type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(baseStyles, variantClasses[variant], sizeClasses[size], fullWidth && "w-full", className);
}

export type ButtonProps = ComponentProps<"button"> &
  Omit<ButtonStyleOptions, "className">;

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...props}
    />
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> &
  Omit<ButtonStyleOptions, "className">;

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...props}
    />
  );
}
