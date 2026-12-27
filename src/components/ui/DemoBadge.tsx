import { cn } from "@/lib/cn";

type DemoBadgeProps = {
  label?: string;
  className?: string;
};

export function DemoBadge({ label = "Демо-фото", className }: DemoBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-pine-dark/80 px-2.5 py-1.5 text-[0.6875rem] font-semibold leading-none text-canvas shadow-sm ring-1 ring-canvas/20 backdrop-blur-md",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-sand" />
      {label}
    </span>
  );
}
