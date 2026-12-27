import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminLoginSkeleton } from "@/components/admin/AdminSkeleton";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { readAdminAuthConfig } from "@/lib/admin/config";
import { getAdminSession } from "@/lib/admin/session";

export const metadata: Metadata = {
  title: "Вход администратора",
  description: "Защищённый вход в административную панель лесного отеля.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

async function AdminLoginGate() {
  // Проверка сессии читает текущее время, поэтому выполняется на запросе.
  await io();
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return <AdminLoginForm authConfigured={readAdminAuthConfig() !== null} />;
}

export default function AdminLoginPage() {
  return (
    <Section spacing="compact" className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at top right, var(--app-pine-soft), transparent 55%), radial-gradient(ellipse at bottom left, var(--app-clay-soft), transparent 52%)",
        }}
      />
      <Container size="narrow" className="max-w-xl">
        <Suspense fallback={<AdminLoginSkeleton />}>
          <AdminLoginGate />
        </Suspense>
        <p className="mt-6 text-center text-sm text-ink-muted">
          <Link
            href="/"
            className="rounded-sm font-medium text-pine-dark underline decoration-pine/40 underline-offset-4 transition-colors hover:text-ink"
          >
            Вернуться на сайт
          </Link>
        </p>
      </Container>
    </Section>
  );
}
