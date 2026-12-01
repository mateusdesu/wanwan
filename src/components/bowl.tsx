"use client";
import { useEffect, useId, useRef, useState } from "react";

type Props = {
  kcal: number;
  target?: number | null;
  protein: number;
  carbs: number;
  fat: number;
  className?: string;
  /** Falas próprias; sem elas a tigela fala sobre a meta do dia. */
  lines?: string[];
  /** Fecha os olhos (ex.: enquanto alguém digita a senha). */
  shy?: boolean;
  onPoke?: () => void;
};

const SHAPE = "M8 14 H192 C192 72 153 108 100 108 C47 108 8 72 8 14 Z";
const TOP = 14;
const BOTTOM = 108;
const EYE_Y = 60;

type Mood = "sleepy" | "happy" | "full" | "joy" | "wink" | "shy";

/** Traço do rosto com um contorno claro (ou escuro, no tema escuro) para aparecer sobre qualquer camada. */
function Stroke({ d, width }: { d: string; width: number }) {
  const common = { d, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <>
      <path {...common} stroke="var(--card)" strokeWidth={width + 3.5} />
      <path {...common} stroke="var(--foreground)" strokeWidth={width} />
    </>
  );
}

/** Olhos: dorme vazia, sorri no caminho, aperta os olhos quando passa da meta, pisca ao ser tocada. */
function Face({ mood }: { mood: Mood }) {
  const arc = (x: number, up: boolean) =>
    up ? `M${x - 7} ${EYE_Y + 3} Q${x} ${EYE_Y - 8} ${x + 7} ${EYE_Y + 3}` : `M${x - 7} ${EYE_Y} Q${x} ${EYE_Y + 6} ${x + 7} ${EYE_Y}`;
  const squeeze = (x: number, side: 1 | -1) => `M${x - 5 * side} ${EYE_Y - 6} L${x + 4 * side} ${EYE_Y} L${x - 5 * side} ${EYE_Y + 6}`; // ">" e "<"
  const eyes =
    mood === "full" ? [squeeze(78, 1), squeeze(122, -1)]
    : mood === "wink" ? [arc(78, true), squeeze(122, -1)]
    : mood === "sleepy" || mood === "shy" ? [arc(78, false), arc(122, false)]
    : [arc(78, true), arc(122, true)];
  const blush = mood !== "sleepy";
  const mouth = mood === "joy" || mood === "wink";

  return (
    <>
      <g className={mood === "happy" ? "bowl-eyes" : undefined}>
        {eyes.map((d, i) => <Stroke key={i} d={d} width={4} />)}
      </g>
      {mouth && <Stroke d={`M92 ${EYE_Y + 9} Q100 ${EYE_Y + 20} 108 ${EYE_Y + 9}`} width={3.5} />}
      {blush && [64, 136].map((x) => (
        <ellipse key={x} cx={x} cy={EYE_Y + 13} rx={mood === "shy" ? 10 : 7} ry={mood === "shy" ? 5 : 3.5} fill="var(--over)" opacity={mood === "shy" ? 0.5 : 0.3} />
      ))}
    </>
  );
}

/**
 * Tigela do dia, a personagem do app: a altura é o quanto da meta foi consumido e as camadas,
 * a parcela de kcal de cada macro. Os olhos acompanham o ponteiro, ela pula quando é alimentada
 * e responde ao toque com uma fala curta.
 */
export function Bowl({ kcal, target, protein, carbs, fat, className = "", lines, shy, onPoke }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const level = target && target > 0 ? Math.min(1, kcal / target) : 0;
  const height = level * (BOTTOM - TOP);
  const over = !!target && kcal > target;

  const [reaction, setReaction] = useState<{ n: number; mood: "joy" | "wink" | null; say: string | null }>({ n: 0, mood: null, say: null });
  const [lastKcal, setLastKcal] = useState(kcal);
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);

  // comeu mais: comemora (ajuste durante o render, sem effect)
  if (kcal !== lastKcal) {
    setLastKcal(kcal);
    if (kcal > lastKcal) setReaction((r) => ({ n: r.n + 1, mood: "joy", say: lines ? r.say : "Nham!" }));
  }

  // pulinho a cada reação; depois o rosto e a fala voltam ao normal
  useEffect(() => {
    if (reaction.n === 0) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.current?.animate(
        [
          { transform: "none" },
          { transform: "translateY(2px) scale(1.07, 0.9)" },
          { transform: "translateY(-9px) scale(0.96, 1.06) rotate(-3deg)" },
          { transform: "translateY(0) scale(1.03, 0.97) rotate(2deg)" },
          { transform: "none" },
        ],
        { duration: 600, easing: "ease-out" },
      );
    }
    const face = setTimeout(() => setReaction((r) => ({ ...r, mood: null })), 1400);
    const talk = setTimeout(() => setReaction((r) => ({ ...r, say: null })), 3500);
    return () => { clearTimeout(face); clearTimeout(talk); };
  }, [reaction.n]);

  // os olhos seguem o mouse ou o dedo; direto no DOM para não re-renderizar a cada movimento
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (e: PointerEvent) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box || !eyes.current) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const far = Math.max(Math.hypot(dx, dy), 160);
      eyes.current.style.transform = `translate(${(dx / far) * 7}px, ${(dy / far) * 5}px)`;
    };
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("pointerdown", look, { passive: true });
    return () => { window.removeEventListener("pointermove", look); window.removeEventListener("pointerdown", look); };
  }, []);

  const defaultLines =
    kcal <= 0 ? ["Que fome…", "Bora marcar a primeira refeição?"]
    : !target ? ["Hmm, gostoso!", "Me diz sua meta no Perfil?"]
    : over ? ["Ufa, tô cheinha!", `Passamos ${Math.round(kcal - target)} kcal.`]
    : [`Ainda cabem ${Math.round(target - kcal)} kcal!`, `Já estou ${Math.round(level * 100)}% cheia.`, "Hihi, faz cócegas!"];
  const speech = lines ?? defaultLines;

  const poke = () => {
    const n = reaction.n + 1;
    setReaction({ n, mood: n % 2 ? "wink" : "joy", say: speech[(n - 1) % speech.length] });
    onPoke?.();
  };

  const mood: Mood = shy ? "shy" : reaction.mood ?? (kcal <= 0 ? "sleepy" : over ? "full" : "happy");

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
      return { color: l.color, y: height > 0 ? BOTTOM - height * (upTo / total) : BOTTOM + 8 };
    })
    .reverse();

  // onda mais larga que a tigela (para balançar sem mostrar a ponta); desenhada em y=0 e deslocada, para o nível subir suave
  const wave = "M-40 0 C-5 -4 25 4 60 0 S125 -4 160 0 S225 4 240 0 V130 H-40 Z";
  const level_ = (y: number) => ({ transform: `translateY(${y}px)`, transition: "transform 0.7s var(--ease-fill)" });

  const status = target ? `${Math.round((kcal / target) * 100)}% da meta de calorias` : "sem meta de calorias";

  return (
    <div className={`relative ${className}`}>
      <button type="button" onClick={poke} className="block w-full cursor-pointer rounded-3xl" aria-label={`Brincar com a tigela (${status})`}>
        <svg ref={svg} viewBox="0 0 200 116" className="w-full origin-bottom overflow-visible" aria-hidden>
          <defs>
            <clipPath id={`${id}c`}><path d={SHAPE} /></clipPath>
            <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* tigela vazia: cerâmica clara com contorno */}
          <path d={SHAPE} fill="color-mix(in oklab, var(--border) 55%, var(--card))" stroke="var(--border)" strokeWidth="1.5" />
          <g clipPath={`url(#${id}c)`}>
            <g className="bowl-fill">
              <g className="bowl-sway">
                {stacked.map((l, i) => <path key={stacked.length - i} fill={l.color} d={wave} style={level_(l.y)} />)}
              </g>
            </g>
            {/* volume */}
            <rect x="0" y="0" width="200" height="116" fill={`url(#${id}l)`} />
          </g>
          <g ref={eyes} style={{ transition: "transform 0.15s ease-out" }}>
            <Face mood={mood} />
          </g>
          {/* borda da tigela; muda de cor quando passa da meta (o texto ao lado também avisa) */}
          <path d="M5 14 H195" stroke={over ? "var(--over)" : "var(--foreground)"} strokeWidth="4" strokeLinecap="round" />
        </svg>
      </button>
      {/* a região fica sempre no DOM para o leitor de tela anunciar a fala */}
      {/* o balão fica no alto: não cobre o rosto nem o conteúdo abaixo */}
      <div role="status" className="pointer-events-none absolute inset-x-0 -top-6 z-10 flex justify-center">
        {reaction.say && (
          <span key={reaction.n} className="bubble-in w-max max-w-52 shrink-0 rounded-2xl border border-border bg-card px-3 py-1.5 text-center text-xs font-bold shadow-md">
            {reaction.say}
          </span>
        )}
      </div>
    </div>
  );
}
