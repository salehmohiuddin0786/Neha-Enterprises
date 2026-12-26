import Link from "next/link";

export function BrandLogo({ compact = false, light = false }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="NEHA ENTERPRISES Home">
      <svg width={compact ? 32 : 34} height={compact ? 32 : 34} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#FF5722" />
        <path
          d="M10 25V11L20 25V11"
          stroke="#181818"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="26" cy="12" r="2.5" fill="#181818" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-headline-sm sm:text-headline-md tracking-tight ${
            light ? "text-on-deep-charcoal" : "text-on-surface"
          }`}
        >
          NEHA
        </span>
        {!compact && (
          <span
            className={`font-label text-label-sm tracking-widest hidden sm:block ${
              light ? "text-secondary" : "text-muted-text"
            }`}
          >
            ENTERPRISES
          </span>
        )}
      </div>
    </Link>
  );
}
