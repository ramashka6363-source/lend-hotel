import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";
import { Snowfall } from "@/components/theme/Snowfall";
import { siteConfig } from "@/data/site";
import { buildThemeBootScript } from "@/lib/theme/boot-script";
import { getThemeConfig } from "@/lib/theme/config";

const manrope = Manrope({
  subsets: ["cyrillic", "latin"],
  variable: "--font-manrope",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const themeBootScript = buildThemeBootScript();

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — демонстрационный сайт`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
};

export const viewport: Viewport = {
  themeColor: "#f6f1e7",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const themeConfig = getThemeConfig();
  const autoRule = themeConfig.autoRule;

  return (
    <html
      lang="ru"
      data-theme={themeConfig.defaultTheme}
      data-theme-mode={themeConfig.mode}
      data-theme-auto-kind={autoRule?.kind}
      data-theme-range-start={autoRule?.kind === "range" ? autoRule.startsAt : undefined}
      data-theme-range-end={autoRule?.kind === "range" ? autoRule.endsAt : undefined}
      data-theme-timezone={autoRule?.kind === "annual" ? autoRule.timeZone : undefined}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${manrope.variable} ${cormorant.variable}`}
    >
      <head>
        <script
          id="theme-boot"
          dangerouslySetInnerHTML={{ __html: themeBootScript }}
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-canvas font-sans text-ink antialiased">
        <Snowfall />
        <SkipLink />
        <Header themeConfig={themeConfig} />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
