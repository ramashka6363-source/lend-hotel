"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/cn";

type ParallaxLayerProps = {
  children: ReactNode;
  className?: string;
  /** Максимальное вертикальное смещение слоя за первый экран, px. */
  shift?: number;
};

/**
 * Лёгкий parallax фонового слоя первого экрана.
 * Считается в requestAnimationFrame на пассивном scroll, без библиотек;
 * при prefers-reduced-motion: reduce полностью отключается.
 */
export function ParallaxLayer({ children, className, shift = 36 }: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const layer = ref.current;
    if (!layer) {
      return;
    }

    const section = layer.closest("section");
    if (!section) {
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let active = false;

    const update = () => {
      frame = 0;
      if (!active) {
        return;
      }

      const rect = section.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
        return;
      }

      const progress = Math.min(Math.max(-rect.top / Math.max(rect.height, 1), 0), 1);
      layer.style.setProperty("--parallax-shift", `${(progress * shift).toFixed(2)}px`);
    };

    const requestUpdate = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(update);
      }
    };

    const enable = () => {
      if (active) {
        return;
      }

      active = true;
      layer.dataset.parallaxActive = "true";
      window.addEventListener("scroll", requestUpdate, { passive: true });
      window.addEventListener("resize", requestUpdate);
      requestUpdate();
    };

    const disable = () => {
      if (!active) {
        return;
      }

      active = false;
      delete layer.dataset.parallaxActive;
      layer.style.removeProperty("--parallax-shift");
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);

      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const syncPreference = () => {
      if (reduceMotion.matches) {
        disable();
      } else {
        enable();
      }
    };

    syncPreference();
    reduceMotion.addEventListener("change", syncPreference);

    return () => {
      reduceMotion.removeEventListener("change", syncPreference);
      disable();
    };
  }, [shift]);

  return (
    <div ref={ref} className={cn("parallax-layer", className)}>
      {children}
    </div>
  );
}
