import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  AdminDashboard,
  type AdminRoomOption,
} from "@/components/admin/AdminDashboard";
import { AdminDashboardSkeleton } from "@/components/admin/AdminSkeleton";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { rooms } from "@/data/rooms";
import { getAdminSession } from "@/lib/admin/session";
import { getHotelTimeZone } from "@/lib/booking/time";

export const metadata: Metadata = {
  title: "Администрирование",
  description: "Защищённая панель администратора лесного отеля.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

type AdminGateProps = {
  roomOptions: AdminRoomOption[];
  hotelTimeZone: string;
};

async function AdminGate({ roomOptions, hotelTimeZone }: AdminGateProps) {
  // Проверка сессии читает текущее время (срок действия токена),
  // поэтому выполняем её только на запросе, а не при пререндере.
  await io();
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return <AdminDashboard roomOptions={roomOptions} hotelTimeZone={hotelTimeZone} />;
}

export default function AdminPage() {
  const roomOptions: AdminRoomOption[] = rooms.map((room) => ({
    id: room.id,
    name: room.name,
    typeName: room.typeName,
  }));
  const hotelTimeZone = getHotelTimeZone();

  return (
    <Section spacing="compact">
      <Container size="wide">
        <div className="mb-6 space-y-2">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-clay">
            <span aria-hidden="true" className="h-px w-8 bg-clay/50" />
            Администрирование
          </p>
          <h1 className="text-balance font-display text-title font-semibold text-ink">
            Бронирования
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Просмотр и отмена броней, сохранённых в Google Sheets. Все действия выполняются
            только после серверной проверки сессии администратора.
          </p>
        </div>

        <Suspense fallback={<AdminDashboardSkeleton />}>
          <AdminGate roomOptions={roomOptions} hotelTimeZone={hotelTimeZone} />
        </Suspense>
      </Container>
    </Section>
  );
}
