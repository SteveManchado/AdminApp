export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kairo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#kairo-g)" />
      <path d="M44.5 19.5A18 18 0 1 0 50 32" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M24 20v24M24 33l13-13M29 28l10 16" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="22" r="4" fill="#fb923c" />
    </svg>
  )
}

export function Logo({ light = false, sub = true }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-none">
        <div className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
          kairo<span className="text-orange-400">.</span>
        </div>
        {sub && <div className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${light ? 'text-indigo-200' : 'text-slate-400'}`}>People &amp; Time</div>}
      </div>
    </div>
  )
}
