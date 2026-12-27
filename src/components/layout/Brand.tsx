import Link from "next/link";

import { TreeIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

type BrandProps = {
  inverted?: boolean;
  className?: string;
};

export function Brand({ inverted = false, className }: BrandProps) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex shrink-0 items-center gap-3 rounded-full",
        inverted && "focus-visible:outline-sand",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
          inverted
            ? "bg-sand text-pine-dark"
            : "bg-pine text-surface group-hover:bg-pine-dark",
        )}
      >
        <TreeIcon className="size-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.45rem] font-semibold leading-none tracking-[-0.01em]",
            inverted ? "text-canvas" : "text-ink",
          )}
        >
          Лесной отель
        </span>
        <span
          className={cn(
            "mt-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em]",
            inverted ? "text-canvas/65" : "text-ink-faint",
          )}
        >
          демо-версия
        </span>
      </span>
    </Link>
  );
}
