export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#f5b301" />
      <path d="M8 21V11h3v10H8Zm6.5 3V8h3v16h-3ZM21 19v-6h3v6h-3Z" fill="#07070a" />
    </svg>
  );
}

export function Logo({ className = "", tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-8 w-8 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="font-display font-bold tracking-tight">
          Producciones <span className="text-gold-500">Gallardo</span>
        </span>
        {tagline && <span className="mt-1 text-[10px] font-medium tracking-[0.2em] text-white/45 uppercase">Producción técnica de eventos</span>}
      </span>
    </span>
  );
}
