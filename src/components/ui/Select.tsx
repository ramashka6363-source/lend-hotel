"use client";

import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/cn";
import { useFieldContext } from "./Field";
import { controlBaseStyles } from "./formStyles";

export type SelectProps = ComponentProps<"select"> & {
  invalid?: boolean;
  describedBy?: string;
  wrapperClassName?: string;
};

export function Select({
  id,
  className,
  wrapperClassName,
  invalid: invalidProp,
  describedBy,
  required,
  ...props
}: SelectProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const inputId = id ?? field?.inputId ?? generatedId;
  const invalid = invalidProp ?? field?.invalid ?? false;
  const finalDescribedBy = describedBy ?? field?.describedBy;

  return (
    <span className={cn("relative block", wrapperClassName)}>
      <select
        {...props}
        id={inputId}
        required={required ?? field?.required}
        aria-invalid={invalid || undefined}
        aria-describedby={finalDescribedBy}
        className={cn(controlBaseStyles, "h-11 appearance-none pl-3.5 pr-10", className)}
      />
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
      >
        <path d="m6 8 4 4 4-4" />
      </svg>
    </span>
  );
}
