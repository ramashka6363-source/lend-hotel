"use client";

import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/cn";
import { useFieldContext } from "./Field";
import { controlBaseStyles } from "./formStyles";

export type InputProps = ComponentProps<"input"> & {
  invalid?: boolean;
  describedBy?: string;
};

export function Input({
  id,
  className,
  invalid: invalidProp,
  describedBy,
  required,
  ...props
}: InputProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const inputId = id ?? field?.inputId ?? generatedId;
  const invalid = invalidProp ?? field?.invalid ?? false;
  const finalDescribedBy = describedBy ?? field?.describedBy;

  return (
    <input
      {...props}
      id={inputId}
      required={required ?? field?.required}
      aria-invalid={invalid || undefined}
      aria-describedby={finalDescribedBy}
      className={cn(controlBaseStyles, "h-11 px-3.5", className)}
    />
  );
}
