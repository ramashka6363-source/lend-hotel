"use client";

import type { CSSProperties, ElementType, HTMLAttributes, ReactNode } from "react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/cn";

type RevealElement = "div" | "li" | "article" | "figure" | "section";

export type RevealProps = HTMLAttributes<HTMLElement> & {
  as?: RevealElement;
  /** Задержка появления относительно остальных элементов, мс. */
  delay?: number;
  children: ReactNode;
};

type RevealCallback = () => void;

/**
 * Один общий IntersectionObserver на страницу: элементы попадают в него
 * по мере монтирования и отписываются после первого появления.
 */
const callbacks = new WeakMap<Element, RevealCallback>();
let sharedObserver: IntersectionObserver | null = null;
let observedCount = 0;

function disconnectIfIdle() {
  if (observedCount === 0 && sharedObserver) {
    sharedObserver.disconnect();
    sharedObserver = null;
  }
}

function getObserver(): IntersectionObserver {
  if (sharedObserver) {
    return sharedObserver;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }

        const callback = callbacks.get(entry.target);
        if (!callback) {
          continue;
        }

        callbacks.delete(entry.target);
        observedCount = Math.max(0, observedCount - 1);
        observer.unobserve(entry.target);
        callback();
      }

      disconnectIfIdle();
    },
    {
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.01,
    },
  );

  sharedObserver = observer;
  return observer;
}

function observeReveal(element: Element, callback: RevealCallback): () => void {
  const observer = getObserver();
  callbacks.set(element, callback);
  observedCount += 1;
  observer.observe(element);

  return () => {
    if (!callbacks.delete(element)) {
      return;
    }

    observedCount = Math.max(0, observedCount - 1);
    observer.unobserve(element);
    disconnectIfIdle();
  };
}

/**
 * Прогрессивное появление блока при прокрутке.
 * В серверном HTML и без JavaScript контент виден сразу; скрывается только
 * при включённых анимациях и только если блок изначально ниже первого экрана.
 */
export function Reveal({
  as = "div",
  delay = 0,
  className,
  style,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    // Блоки в первом экране не прячем, чтобы не было мигания после гидратации.
    if (element.getBoundingClientRect().top < window.innerHeight * 0.92) {
      return;
    }

    element.dataset.revealState = "pending";
    const stopObserving = observeReveal(element, () => {
      element.dataset.revealState = "revealed";
    });

    return stopObserving;
  }, []);

  const Tag = as as ElementType;
  const mergedStyle =
    delay > 0
      ? ({ ...style, "--reveal-delay": `${delay}ms` } as CSSProperties)
      : style;

  return (
    <Tag
      ref={ref}
      className={cn("reveal", className)}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </Tag>
  );
}
