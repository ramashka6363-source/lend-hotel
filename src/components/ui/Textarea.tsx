"use client";

import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/cn";
import { useFieldContext } from "./Field";
import { controlBaseStyles } from "./formStyles";

export type TextareaProps = ComponentProps<"textarea"> & {
  invalid?: boolean;
  describedBy?: string;
};

export function Textarea({
  id,
  className,
  invalid: invalidProp,
  describedBy,
  required,
  ...props
}: TextareaProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const inputId = id ?? field?.inputId ?? generatedId;
  const invalid = invalidProp ?? field?.invalid ?? false;
  const finalDescribedBy = describedBy ?? field?.describedBy;

  return (
    <textarea
      {...props}
      id={inputId}
      required={required ?? field?.required}
      aria-invalid={invalid || undefined}
      aria-describedby={finalDescribedBy}
      className={cn(controlBaseStyles, "min-h-28 resize-y px-3.5 py-3 leading-relaxed", className)}
    />
  );
}
