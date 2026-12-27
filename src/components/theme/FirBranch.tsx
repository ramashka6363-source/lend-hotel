type FirBranchProps = {
  className?: string;
};

/**
 * Декоративная еловая веточка для разделителей новогодней темы.
 * Видимость управляется CSS через data-theme="new-year".
 */
export function FirBranch({ className }: FirBranchProps) {
  return (
    <svg
      viewBox="0 0 64 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M3 15.5c14-3.4 31-4.8 58-5.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M13 14.8 9.6 9.4M19 14 15 7.6M26 13 22 6M33 12 29.5 5M40 11 37 4.3M47 10 45 4M54 9.2 53 4"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M12 14.7 9.8 19.6M18 13.9 15.4 19M25 12.8 22.4 18.4M32 11.8 29.6 17.6M39 10.8 37 16.4M46 9.9 44.6 14.9M53 9 52 13.2"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
