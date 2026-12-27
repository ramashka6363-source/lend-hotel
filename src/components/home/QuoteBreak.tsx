import type { ReactNode } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { FirBranch } from "@/components/theme/FirBranch";
import { cn } from "@/lib/cn";

type QuoteBreakProps = {
  children: ReactNode;
  className?: string;
};

export function QuoteBreak({ children, className }: QuoteBreakProps) {
  return (
    <div className={cn("quote-break border-y border-line/70 bg-canvas", className)}>
      <Reveal className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-4 px-5 py-10 text-center sm:flex-row sm:gap-7 sm:px-8 sm:py-12">
        <span aria-hidden="true" className="hidden items-center gap-3 sm:flex">
          <span className="quote-break-branch">
            <FirBranch className="h-6 w-16 text-pine" />
          </span>
          <span className="h-px w-14 bg-line-strong lg:w-20" />
        </span>

        <div className="flex flex-col items-center gap-3">
          <span aria-hidden="true" className="quote-break-mobile-branch">
            <FirBranch className="h-5 w-14 text-pine" />
          </span>
          <p className="text-balance font-display text-2xl font-medium leading-snug text-pine-dark sm:text-[1.75rem]">
            {children}
          </p>
        </div>

        <span aria-hidden="true" className="hidden items-center gap-3 sm:flex">
          <span className="h-px w-14 bg-line-strong lg:w-20" />
          <span className="quote-break-branch -scale-x-100">
            <FirBranch className="h-6 w-16 text-pine" />
          </span>
        </span>
      </Reveal>
    </div>
  );
}
