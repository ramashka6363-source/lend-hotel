import { cn } from "@/lib/cn";

export type SpinnerProps = {
  className?: string;
  label?: string;
};

export function Spinner({ className, label = "Загрузка" }: SpinnerProps) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex size-5", className)}>
      <svg viewBox="0 0 24 24" fill="none" className="size-full animate-spin" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
