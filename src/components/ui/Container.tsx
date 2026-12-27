import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type ContainerSize = "narrow" | "default" | "wide";

const sizeClasses: Record<ContainerSize, string> = {
  narrow: "max-w-3xl",
  default: "max-w-6xl",
  wide: "max-w-7xl",
};

export type ContainerProps = ComponentProps<"div"> & {
  size?: ContainerSize;
};

export function Container({ size = "default", className, ...props }: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-5 sm:px-8 lg:px-10", sizeClasses[size], className)}
      {...props}
    />
  );
}
