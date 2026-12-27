export type SiteRoute = "/" | "/rooms" | "/booking" | "/contacts" | "/privacy";

export type NavItem = {
  href: SiteRoute;
  label: string;
};

export const siteConfig = {
  name: "Лесной отель",
  description:
    "Учебный демонстрационный сайт лесного отеля: 8 домиков среди леса — по 4 дома у озера и на опушке, каталог номеров и спокойная природная атмосфера.",
  demoNotice:
    "Учебный демонстрационный проект. Названия, количество домиков и цены предоставлены для сайта; фотографии, описания и характеристики — демонстрационные.",
  navigation: [
    { href: "/", label: "Главная" },
    { href: "/rooms", label: "Домики" },
    { href: "/contacts", label: "Контакты" },
  ],
  footerNavigation: [
    { href: "/", label: "Главная" },
    { href: "/rooms", label: "Домики" },
    { href: "/booking", label: "Бронирование" },
    { href: "/contacts", label: "Контакты" },
  ],
} as const satisfies {
  name: string;
  description: string;
  demoNotice: string;
  navigation: readonly NavItem[];
  footerNavigation: readonly NavItem[];
};
