import { useId } from "react";

type Props = { kcal: number; target?: number | null; protein: number; carbs: number; fat: number; className?: string; face?: boolean };

const SHAPE = "M8 14 H192 C192 72 153 108 100 108 C47 108 8 72 8 14 Z";
const TOP = 14;
const BOTTOM = 108;
const EYE_Y = 60;

type Mood = "sleepy" | "happy" | "full";

/** Olhos da tigela: dorme vazia, sorri no caminho, aperta os olhos quando passa da meta. */
function Eyes({ mood }: { mood: Mood }) {
  const eye = (x: number, side: 1 | -1) => {
    if (mood === "happy") return `M${x - 7} ${EYE_Y + 3} Q${x} ${EYE_Y - 8} ${x + 7} ${EYE_Y + 3}`;
    if (mood === "sleepy") return `M${x - 7} ${EYE_Y} Q${x} ${EYE_Y + 6} ${x + 7} ${EYE_Y}`;
    // ">" e "<"
    return `M${x - 5 * side} ${EYE_Y - 6} L${x + 4 * side} ${EYE_Y} L${x - 5 * side} ${EYE_Y + 6}`;
  };
  return (
    <g className={mood === "happy" ? "bowl-eyes" : undefined}>
      <path d={eye(78, 1)} fill="none" stroke="var(--foreground)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d={eye(122, -1)} fill="none" stroke="var(--foreground)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {mood !== "sleepy" && (
        <>
          <ellipse cx="64" cy={EYE_Y + 13} rx="7" ry="3.5" fill="var(--protein)" opacity="0.35" />
          <ellipse cx="136" cy={EYE_Y + 13} rx="7" ry="3.5" fill="var(--protein)" opacity="0.35" />
        </>
      )}
    </g>
  );
}

/** Tigela do dia: a altura é o quanto da meta foi consumido; as camadas, a parcela de kcal de cada macro. */
export function Bowl({ kcal, target, protein, carbs, fat, className, face = true }: Props) {
  const raw = useId();
  const id = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  const level = target && target > 0 ? Math.min(1, kcal / target) : 0;
  const height = level * (BOTTOM - TOP);
  const over = !!target && kcal > target;
  const mood: Mood = kcal <= 0 ? "sleepy" : over ? "full" : "happy";

  // ordem de baixo para cima
  const macros = [
    { color: "var(--fat)", kcal: fat * 9 },
    { color: "var(--protein)", kcal: protein * 4 },
    { color: "var(--carbs)", kcal: carbs * 4 },
  ].filter((p) => p.kcal > 0);
  const layers = macros.length > 0 ? macros : [{ color: "var(--brand)", kcal: 1 }];
  const total = layers.reduce((a, l) => a + l.kcal, 0);

  // desenha de cima para baixo: cada camada vai do seu topo até o fundo e a seguinte a cobre
  const stacked = layers
    .map((l, i) => {
      const upTo = layers.slice(0, i + 1).reduce((a, x) => a + x.kcal, 0);
      return { color: l.color, y: BOTTOM - height * (upTo / total) };
    })
    .reverse();

  // onda mais larga que a tigela, para poder balançar sem mostrar a ponta
  const wave = (y: number) => `M-40 ${y} C-5 ${y - 4} 25 ${y + 4} 60 ${y} S125 ${y - 4} 160 ${y} S225 ${y + 4} 240 ${y} V120 H-40 Z`;

  const label = target ? `${Math.round((kcal / target) * 100)}% da meta de calorias` : "Sem meta de calorias";

  return (
    <svg viewBox="0 0 200 116" className={className} role="img" aria-label={label}>
      <defs>
        <clipPath id={`${id}c`}><path d={SHAPE} /></clipPath>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}g`} x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0" />
        </filter>
      </defs>
      {/* tigela vazia: cerâmica clara com contorno */}
      <path d={SHAPE} fill="color-mix(in oklab, var(--border) 55%, var(--card))" stroke="var(--border)" strokeWidth="1.5" />
      <g clipPath={`url(#${id}c)`}>
        {height > 0 && (
          <g className="bowl-fill">
            <g className="bowl-sway">
              {stacked.map((l, i) => <path key={i} fill={l.color} d={wave(l.y)} />)}
              {/* grão só no líquido; acompanha o balanço */}
              <clipPath id={`${id}t`}><path d={wave(stacked[0].y)} /></clipPath>
              <rect x="-40" y="0" width="280" height="120" clipPath={`url(#${id}t)`} filter={`url(#${id}g)`} opacity="0.4" style={{ mixBlendMode: "multiply" }} />
            </g>
          </g>
        )}
        {/* volume */}
        <rect x="0" y="0" width="200" height="116" fill={`url(#${id}l)`} />
      </g>
      {face && <Eyes mood={mood} />}
      {/* borda da tigela; muda de cor quando passa da meta */}
      <path d="M5 14 H195" stroke={over ? "var(--over)" : "var(--foreground)"} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
