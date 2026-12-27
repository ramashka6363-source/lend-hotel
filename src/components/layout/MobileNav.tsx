"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRightIcon, CloseIcon, MenuIcon } from "@/components/ui/icons";
import type { NavItem } from "@/data/site";
import type { ResolvedThemeConfig } from "@/lib/theme/shared";

type MobileNavProps = {
  items: readonly NavItem[];
  themeConfig: ResolvedThemeConfig;
};

export function MobileNav({ items, themeConfig }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-navigation"
        aria-label={open ? "Закрыть меню" : "Открыть меню"}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-11 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors duration-200 hover:border-pine hover:text-pine-dark"
      >
        {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
      </button>

      {open ? (
        <div
          id="mobile-navigation"
          className="absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-line/70 bg-canvas"
        >
          <nav aria-label="Мобильная навигация" className="flex min-h-full flex-col px-5 py-6 sm:px-8">
            <ul className="flex flex-col gap-1">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 font-display text-3xl font-semibold text-ink transition-colors duration-200 hover:bg-pine-soft/60 hover:text-pine-dark"
                  >
                    {item.label}
                    <ArrowRightIcon className="size-5 shrink-0 text-clay" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-auto space-y-3 pt-10">
              {themeConfig.mode === "AUTO" ? (
                <ThemeSwitcher config={themeConfig} variant="menu" />
              ) : null}
              <ButtonLink href="/booking" size="lg" fullWidth onClick={close}>
                Забронировать
              </ButtonLink>
              <p className="text-center text-xs leading-relaxed text-ink-muted">
                Учебный демонстрационный проект
              </p>
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
