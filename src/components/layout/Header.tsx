import Link from "next/link";

import { Garland } from "@/components/theme/Garland";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { siteConfig } from "@/data/site";
import type { ResolvedThemeConfig } from "@/lib/theme/shared";
import { Brand } from "./Brand";
import { MobileNav } from "./MobileNav";

type HeaderProps = {
  themeConfig: ResolvedThemeConfig;
};

export function Header({ themeConfig }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/90 backdrop-blur-md">
      <Garland />
      <Container className="flex h-[4.5rem] items-center justify-between gap-3 lg:gap-4">
        <Brand />

        <nav aria-label="Основная навигация" className="hidden md:block">
          <ul className="flex items-center gap-0.5 lg:gap-1">
            {siteConfig.navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex rounded-full px-3 py-2 text-sm font-medium text-ink-muted transition-colors duration-200 hover:bg-pine-soft/60 hover:text-pine-dark lg:px-4"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {themeConfig.mode === "AUTO" ? <ThemeSwitcher config={themeConfig} /> : null}
          <ButtonLink href="/booking" size="sm">
            Забронировать
          </ButtonLink>
        </div>

        <MobileNav items={siteConfig.navigation} themeConfig={themeConfig} />
      </Container>
    </header>
  );
}
