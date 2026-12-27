import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { siteConfig } from "@/data/site";
import { Brand } from "./Brand";

export function Footer() {
  return (
    <footer className="bg-pine-dark text-canvas">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)] md:gap-8">
          <div className="max-w-sm space-y-5">
            <Brand inverted />
            <p className="text-sm leading-relaxed text-canvas/75">{siteConfig.demoNotice}</p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-sand">Разделы</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {siteConfig.footerNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-canvas/80 transition-colors duration-200 hover:text-surface focus-visible:outline-sand"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-sand">Документы</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/privacy"
                  className="text-canvas/80 transition-colors duration-200 hover:text-surface focus-visible:outline-sand"
                >
                  Политика конфиденциальности
                </Link>
              </li>
            </ul>
            <p className="mt-5 text-xs leading-relaxed text-canvas/65">
              Контакты и реквизиты появятся после добавления реальных данных.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-canvas/15 pt-6 text-xs text-canvas/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© Лесной отель. Учебный проект.</p>
          <p>Демонстрационная версия</p>
        </div>
      </Container>
    </footer>
  );
}
