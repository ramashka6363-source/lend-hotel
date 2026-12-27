import type { ComponentProps } from "react";

type IconProps = ComponentProps<"svg">;

const lineIconDefaults = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function MenuIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function TreeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 2.5 7.6 9h2.1L5.9 14.2h3.5v3.3H6.8V20h10.4v-2.5h-2.6v-3.3h3.5L14.3 9h2.1L12 2.5Z" />
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.2 2.3 2.3 4.7-4.9" />
    </svg>
  );
}

export function AlertTriangleIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M12 4 3.5 19h17L12 4Z" />
      <path d="M12 10v4M12 16.5h.01" />
    </svg>
  );
}

export function ErrorCircleIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m9.5 9.5 5 5M14.5 9.5l-5 5" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 19v-1.5a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V19M16.5 5.3a3 3 0 0 1 0 5.4M21 19v-1.5a4 4 0 0 0-3-3.8" />
    </svg>
  );
}

export function AreaIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
    </svg>
  );
}

export function BedIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M3 18v-7a2 2 0 0 1 2-2h9a4 4 0 0 1 4 4v5M3 14h18M3 18v2M21 18v2" />
      <path d="M6.5 9V7.5h4V9" />
    </svg>
  );
}

export function SnowflakeIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
      <path d="M9.5 4.2 12 6.7l2.5-2.5M9.5 19.8 12 17.3l2.5 2.5M5.2 10.2l3.3-.9-.9-3.3M15.5 17.7l.9-3.3 3.3.9M18.8 10.2l-3.3-.9.9-3.3M8.5 17.7l-.9-3.3-3.3.9" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </svg>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <svg {...lineIconDefaults} {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}
