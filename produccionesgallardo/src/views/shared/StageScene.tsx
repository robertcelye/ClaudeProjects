/** Escena de escenario animada (truss, haces de luz y muro LED) para el hero cuando no hay video. */
export function StageScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-20 overflow-hidden bg-ink-950">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_50%_30%,black,transparent_75%)]" />
      {/* Haces de luz */}
      <div className="absolute -top-10 left-1/2 h-[120%] w-full -translate-x-1/2">
        {[
          { left: "18%", color: "#f5b30140", delay: "0s" },
          { left: "38%", color: "#a78bfa33", delay: "-2s" },
          { left: "62%", color: "#38bdf833", delay: "-4s" },
          { left: "82%", color: "#f5b30140", delay: "-1s" },
        ].map((b) => (
          <div
            key={b.left}
            className="absolute top-0 h-full w-40 origin-top animate-beam blur-2xl"
            style={{ left: b.left, animationDelay: b.delay, background: `linear-gradient(to bottom, ${b.color}, transparent 70%)`, clipPath: "polygon(45% 0, 55% 0, 100% 100%, 0 100%)" }}
          />
        ))}
      </div>
      {/* Truss superior */}
      <svg className="absolute top-16 left-0 h-16 w-full opacity-30" preserveAspectRatio="none" viewBox="0 0 1200 60">
        <path d="M0 14h1200M0 40h1200" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" fill="none" />
        {Array.from({ length: 48 }).map((_, i) => (
          <path key={i} d={`M${i * 25} 14l12.5 26l12.5-26`} stroke="#ffffff" strokeOpacity="0.18" fill="none" />
        ))}
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={50 + i * 100} cy="50" r="5" fill="#f5b301" className="animate-flicker" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
        ))}
      </svg>
      {/* Muro LED lejano */}
      <div className="absolute right-0 bottom-0 left-0 h-1/2 opacity-[0.12] [mask-image:linear-gradient(to_top,transparent,black_40%,transparent),linear-gradient(to_right,transparent,black_45%)] [mask-composite:intersect]">
        <div className="mx-auto grid h-full max-w-6xl grid-cols-[repeat(24,1fr)] gap-1.5 px-8">
          {Array.from({ length: 24 * 8 }).map((_, i) => (
            <span
              key={i}
              className="animate-flicker rounded-[2px] bg-gold-500"
              style={{ animationDelay: `${((i * 37) % 23) * 0.15}s`, animationDuration: `${2.4 + ((i * 13) % 7) * 0.4}s` }}
            />
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950 to-transparent" />
    </div>
  );
}
