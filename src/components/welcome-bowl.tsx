"use client";
import { useEffect, useState } from "react";
import { Bowl } from "./bowl";

// cada toque serve mais uma porção; depois de cheia, esvazia e recomeça
const PORTIONS = [
  { kcal: 700, protein: 35, carbs: 90, fat: 20 },
  { kcal: 1300, protein: 80, carbs: 145, fat: 40 },
  { kcal: 1900, protein: 120, carbs: 210, fat: 62 },
  { kcal: 2300, protein: 140, carbs: 260, fat: 75 },
  { kcal: 0, protein: 0, carbs: 0, fat: 0 },
];
const LINES = ["Mais uma colherada!", "Nham, nham…", "Ufa, tô cheinha!", "Cadê minha comida?", "Oi! Eu sou sua tigela."];

/** Tigela das telas de entrada: dá para alimentar, e ela fecha os olhos enquanto a senha é digitada. */
export function WelcomeBowl({ className }: { className?: string }) {
  const [step, setStep] = useState(1);
  const [pokes, setPokes] = useState(0);
  const [shy, setShy] = useState(false);

  useEffect(() => {
    const check = () => {
      const el = document.activeElement;
      setShy(el instanceof HTMLInputElement && el.type === "password");
    };
    // no focusout o próximo elemento ainda não recebeu o foco
    const later = () => setTimeout(check, 0);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", later);
    return () => { document.removeEventListener("focusin", check); document.removeEventListener("focusout", later); };
  }, []);

  const p = PORTIONS[step];
  return (
    <Bowl
      {...p}
      target={2000}
      shy={shy}
      className={className}
      // a fala acompanha a porção que acabou de ser servida
      lines={[LINES[pokes % LINES.length]]}
      onPoke={() => { setStep((s) => (s + 1) % PORTIONS.length); setPokes((n) => n + 1); }}
    />
  );
}
