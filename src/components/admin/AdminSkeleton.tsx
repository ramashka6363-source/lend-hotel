import { cn } from "@/lib/cn";

function SkeletonLine({ className }: { className?: string }) {
  return <span className={cn("block bg-surface-muted motion-safe:animate-pulse", className)} />;
}

export function AdminBookingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="theme-card rounded-card border border-line/70 bg-surface p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <SkeletonLine className="h-4 w-36 rounded-full" />
          <SkeletonLine className="h-3 w-28 rounded-full" />
        </div>
        <SkeletonLine className="h-6 w-24 rounded-full" />
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="space-y-2">
            <SkeletonLine className="h-3 w-16 rounded-full" />
            <SkeletonLine className="h-4 w-28 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBookingListSkeleton({ label = "Загрузка списка броней" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true" className="space-y-4">
        <AdminBookingCardSkeleton />
        <AdminBookingCardSkeleton />
      </div>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Загрузка панели администратора…</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="theme-card rounded-card border border-line/70 bg-surface p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="space-y-2">
                <SkeletonLine className="h-3 w-16 rounded-full" />
                <SkeletonLine className="h-11 w-full rounded-field" />
              </div>
            ))}
          </div>
        </div>
        <AdminBookingCardSkeleton />
        <AdminBookingCardSkeleton />
      </div>
    </div>
  );
}

export function AdminLoginSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="theme-card rounded-card border border-line/80 bg-surface p-6 shadow-soft sm:p-8"
    >
      <span className="sr-only">Загрузка формы входа…</span>
      <div aria-hidden="true" className="space-y-5">
        <SkeletonLine className="h-3 w-28 rounded-full" />
        <SkeletonLine className="h-8 w-56 rounded-full" />
        <SkeletonLine className="h-4 w-full rounded-full" />
        <div className="space-y-2">
          <SkeletonLine className="h-3 w-20 rounded-full" />
          <SkeletonLine className="h-11 w-full rounded-field" />
        </div>
        <div className="space-y-2">
          <SkeletonLine className="h-3 w-20 rounded-full" />
          <SkeletonLine className="h-11 w-full rounded-field" />
        </div>
        <SkeletonLine className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
