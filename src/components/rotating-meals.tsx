"use client";
import { useEffect, useState } from "react";
import { Apple, CakeSlice, Coffee, Salad, Soup, Sandwich } from "lucide-react";

// "do café à janta", "do almoço ao lanche"... a frase troca de par a cada poucos segundos
const PAIRS = [
  { a: { pre: "do", word: "café", Icon: Coffee, color: "text-fat" }, b: { pre: "à", word: "janta", Icon: Soup, color: "text-protein" } },
  { a: { pre: "do", word: "almoço", Icon: Salad, color: "text-brand" }, b: { pre: "ao", word: "lanche", Icon: Apple, color: "text-over" } },
  { a: { pre: "do", word: "sanduíche", Icon: Sandwich, color: "text-carbs" }, b: { pre: "à", word: "sobremesa", Icon: CakeSlice, color: "text-fat" } },
];

function Word({ pre, word, Icon, color, tilt, end }: (typeof PAIRS)[number]["a"] & { tilt: string; end?: string }) {
  return (
    <span className="block whitespace-nowrap">
      {pre} <span className={`chip ${color}`} style={{ "--tilt": tilt } as React.CSSProperties}><Icon className="h-[0.6em] w-[0.6em]" strokeWidth={2.25} aria-hidden /></span> {word}{end}
    </span>
  );
}

export function RotatingMeals() {
  const [i, setI] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let out: ReturnType<typeof setTimeout>;
    let turns = 0; // uma volta pelos pares e para no primeiro: nada fica se mexendo sem parar
    const t = setInterval(() => {
      if (++turns === PAIRS.length) clearInterval(t);
      setLeaving(true);
      out = setTimeout(() => { setI((n) => (n + 1) % PAIRS.length); setLeaving(false); }, 350);
    }, 3600);
    return () => { clearInterval(t); clearTimeout(out); };
  }, []);

  const p = PAIRS[i];
  return (
    <span className="block">
      <span className="sr-only">do café à janta.</span>
      <span key={i} aria-hidden className={`block ${leaving ? "word-out" : "word-in"}`}>
        {/* uma linha para cada metade, sempre: a altura não muda quando a palavra muda de tamanho */}
        <Word {...p.a} tilt="-7deg" />
        <Word {...p.b} tilt="6deg" end="." />
      </span>
    </span>
  );
}
