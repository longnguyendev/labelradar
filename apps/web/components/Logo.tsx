import Link from 'next/link';

export function Logo({
  compact = false,
  dark = false,
}: {
  compact?: boolean;
  dark?: boolean;
}) {
  return (
    <Link href="/" className="group inline-flex items-center gap-3">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-900 shadow-sm ring-1 ring-white/10">
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <circle cx="20" cy="20" r="12" fill="none" stroke="#C4EB55" strokeWidth="2" opacity=".55" />
          <circle cx="20" cy="20" r="6.5" fill="none" stroke="#C4EB55" strokeWidth="2" opacity=".8" />
          <circle cx="20" cy="20" r="2.2" fill="#C4EB55" />
          <path d="M20 20 29 11" stroke="#C4EB55" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-none">
          <span
            className={`block text-[17px] font-bold tracking-[-0.02em] ${
              dark ? 'text-white' : 'text-ink-900'
            }`}
          >
            LabelRadar
          </span>
          <span
            className={`mt-1 block text-[9px] font-semibold uppercase tracking-[0.22em] ${
              dark ? 'text-moss-200' : 'text-slate-400'
            }`}
          >
            B2B Prospecting OS
          </span>
        </span>
      )}
    </Link>
  );
}
