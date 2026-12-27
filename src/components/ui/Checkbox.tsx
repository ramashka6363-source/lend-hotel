import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
};

export function Checkbox({
  id,
  label,
  hint,
  error,
  className,
  wrapperClassName,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
      <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink-muted">
        <input
          {...props}
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "mt-0.5 size-4 shrink-0 cursor-pointer accent-pine disabled:cursor-not-allowed disabled:opacity-60",
            className,
          )}
        />
        <span>{label}</span>
      </label>

      {hint ? (
        <p id={hintId} className="pl-7 text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} role="alert" className="pl-7 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
