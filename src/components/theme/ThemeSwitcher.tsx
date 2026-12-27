"use client";

import { useCallback, useSyncExternalStore } from "react";

import { SnowflakeIcon, SunIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import {
  isThemeName,
  resolveAutoTheme,
  THEME_STORAGE_KEY,
  type ResolvedThemeConfig,
  type ThemeName,
} from "@/lib/theme/shared";

type ThemeSwitcherProps = {
  config: ResolvedThemeConfig;
  variant?: "icon" | "menu";
  className?: string;
};

const THEME_CHANGE_EVENT = "forest-hotel-theme-change";

export function ThemeSwitcher({ config, variant = "icon", className }: ThemeSwitcherProps) {
  const { autoRule, defaultTheme, forcedTheme, mode } = config;

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handleThemeChange = () => onStoreChange();

      const handleStorage = (event: StorageEvent) => {
        if (event.key !== THEME_STORAGE_KEY) {
          return;
        }

        const autoTheme = autoRule ? resolveAutoTheme(autoRule) : (forcedTheme ?? defaultTheme);
        const nextTheme = isThemeName(event.newValue) ? event.newValue : autoTheme;

        document.documentElement.dataset.theme = nextTheme;
        onStoreChange();
      };

      window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);
      window.addEventListener("storage", handleStorage);

      return () => {
        window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
        window.removeEventListener("storage", handleStorage);
      };
    },
    [autoRule, defaultTheme, forcedTheme],
  );

  const getSnapshot = useCallback((): ThemeName => {
    const current = document.documentElement.dataset.theme;
    return isThemeName(current) ? current : defaultTheme;
  }, [defaultTheme]);

  const getServerSnapshot = useCallback(
    (): ThemeName => forcedTheme ?? defaultTheme,
    [defaultTheme, forcedTheme],
  );

  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (mode !== "AUTO") {
    return null;
  }

  const isNewYear = theme === "new-year";
  const nextTheme: ThemeName = isNewYear ? "normal" : "new-year";
  const label = isNewYear ? "Включить обычную тему" : "Включить новогоднюю тему";

  const handleToggle = () => {
    const autoTheme = autoRule ? resolveAutoTheme(autoRule) : defaultTheme;

    document.documentElement.dataset.theme = nextTheme;

    try {
      // Если посетитель вернулся к теме по дате, убираем ручной выбор,
      // чтобы тема снова следовала сезону в режиме AUTO.
      if (nextTheme === autoTheme) {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      }
    } catch {
      // localStorage может быть недоступен (приватный режим/настройки браузера):
      // тема всё равно применится в текущей сессии.
    }

    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-label={label}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border border-line-strong bg-surface px-4 py-3 text-left transition-colors duration-200 hover:border-pine hover:bg-pine-soft/50",
          className,
        )}
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-pine-soft text-pine-dark">
          {isNewYear ? <SunIcon className="size-5" /> : <SnowflakeIcon className="size-5" />}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-clay">
            Оформление
          </span>
          <span className="text-sm font-medium leading-snug text-ink">
            {isNewYear ? "Сменить на обычную тему" : "Сменить на новогоднюю тему"}
          </span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-pine-dark transition-colors duration-200 hover:border-pine hover:bg-pine-soft/60",
        className,
      )}
    >
      {isNewYear ? <SunIcon className="size-5" /> : <SnowflakeIcon className="size-5" />}
    </button>
  );
}
