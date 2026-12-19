import { Construction, MonitorPlay, Music, Speaker, type LucideIcon } from "lucide-react";
import type { Category } from "@/models/domain/constants";

/** Icono y acento por categoría, compartido entre portal y panel. */
export const CATEGORY_UI: Record<Category, { Icon: LucideIcon; accent: string; ring: string; text: string; bg: string }> = {
  AUDIO: { Icon: Speaker, accent: "#38bdf8", ring: "ring-sky-400/30", text: "text-sky-300", bg: "bg-sky-400/10" },
  VIDEO_LED: { Icon: MonitorPlay, accent: "#a78bfa", ring: "ring-violet-400/30", text: "text-violet-300", bg: "bg-violet-400/10" },
  ESTRUCTURAS: { Icon: Construction, accent: "#fbbf24", ring: "ring-amber-400/30", text: "text-amber-300", bg: "bg-amber-400/10" },
  BANDA: { Icon: Music, accent: "#fb7185", ring: "ring-rose-400/30", text: "text-rose-300", bg: "bg-rose-400/10" },
};

const stroke = { fill: "none", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Ilustraciones lineales propias por categoría (sin fotos de stock). */
export function CategoryArt({ category, className = "" }: { category: string; className?: string }) {
  const ui = CATEGORY_UI[category as Category] ?? CATEGORY_UI.AUDIO;
  const c = ui.accent;
  return (
    <svg viewBox="0 0 320 180" className={className} aria-hidden>
      <defs>
        <radialGradient id={`ca-glow-${category}`} cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor={c} stopOpacity="0.28" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
        <pattern id={`ca-grid-${category}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="#ffffff" strokeOpacity="0.05" />
        </pattern>
      </defs>
      <rect width="320" height="180" fill={`url(#ca-grid-${category})`} />
      <rect width="320" height="180" fill={`url(#ca-glow-${category})`} />
      {category === "AUDIO" && (
        <g stroke={c} {...stroke}>
          {/* Line array colgado */}
          <path d="M120 18h80M160 18v10" strokeOpacity="0.6" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${126 + i * 1.5} ${30 + i * 22}) rotate(${i * 3})`}>
              <rect width="68" height="18" rx="3" />
              <circle cx="14" cy="9" r="4" strokeOpacity="0.7" />
              <circle cx="54" cy="9" r="4" strokeOpacity="0.7" />
              <path d="M26 9h16" strokeOpacity="0.5" />
            </g>
          ))}
          {/* Ondas */}
          <path d="M218 70c10 12 10 32 0 44M232 60c16 18 16 46 0 64M246 50c22 24 22 60 0 84" strokeOpacity="0.45" />
          <path d="M102 70c-10 12-10 32 0 44M88 60c-16 18-16 46 0 64M74 50c-22 24-22 60 0 84" strokeOpacity="0.45" />
        </g>
      )}
      {category === "VIDEO_LED" && (
        <g>
          <rect x="60" y="28" width="200" height="112" rx="6" fill="none" stroke={c} strokeWidth="2" />
          {Array.from({ length: 7 }).map((_, r) =>
            Array.from({ length: 13 }).map((_, k) => (
              <rect
                key={`${r}-${k}`}
                x={68 + k * 14.6}
                y={36 + r * 14.4}
                width="11"
                height="11"
                rx="2"
                fill={c}
                opacity={0.12 + (((r * 7 + k * 13) % 9) / 9) * 0.55}
              />
            )),
          )}
          <path d="M140 140v18M180 140v18M120 160h80" stroke={c} strokeOpacity="0.6" {...stroke} />
        </g>
      )}
      {category === "ESTRUCTURAS" && (
        <g stroke={c} {...stroke}>
          {/* Techo truss */}
          <path d="M50 30h220M50 44h220" />
          {Array.from({ length: 11 }).map((_, i) => (
            <path key={i} d={`M${50 + i * 22} 30l11 14l11-14`} strokeOpacity="0.55" />
          ))}
          {[50, 256].map((x) => (
            <g key={x}>
              <path d={`M${x} 44v96M${x + 14} 44v96`} />
              {Array.from({ length: 6 }).map((_, i) => (
                <path key={i} d={`M${x} ${48 + i * 16}l14 8l-14 8`} strokeOpacity="0.5" />
              ))}
            </g>
          ))}
          {/* Tarima */}
          <path d="M40 140h240v14H40zM60 154v14M260 154v14M160 154v14" />
          {/* Luces colgadas */}
          {[110, 160, 210].map((x) => (
            <path key={x} d={`M${x} 44v8l-6 10h12l-6-10`} strokeOpacity="0.8" />
          ))}
        </g>
      )}
      {category === "BANDA" && (
        <g stroke={c} {...stroke}>
          {/* Micrófono */}
          <rect x="146" y="30" width="28" height="52" rx="14" />
          <path d="M152 46h16M152 56h16M152 66h16" strokeOpacity="0.5" />
          <path d="M132 64c0 22 12 34 28 34s28-12 28-34M160 98v30M140 128h40" />
          {/* Notas y onda */}
          <path d="M64 110c14-26 28 26 42 0s28 26 42 0" strokeOpacity="0.45" />
          <path d="M172 110c14-26 28 26 42 0s28 26 42 0" strokeOpacity="0.45" />
          <path d="M84 52v28M84 52l18-6v28" strokeOpacity="0.75" />
          <circle cx="78" cy="80" r="6" strokeOpacity="0.75" />
          <circle cx="96" cy="74" r="6" strokeOpacity="0.75" />
          <path d="M238 44v30" strokeOpacity="0.75" />
          <circle cx="232" cy="74" r="6" strokeOpacity="0.75" />
          <path d="M238 44c8 2 12 8 10 14" strokeOpacity="0.75" />
        </g>
      )}
    </svg>
  );
}
