"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";

export function SubmitButton({ children, className = "btn", pending: p }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending || undefined}>
      {pending ? (p ?? <LoaderCircle size={16} className="animate-spin" aria-label="Salvando" />) : children}
    </button>
  );
}

export function ProgressBar({ value, max, color = "bg-brand", delay }: { value: number; max: number | null | undefined; color?: string; delay?: number }) {
  const pct = max && max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const over = max && value > max;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemax={max ?? undefined}>
      <div
        className={`grow-x h-full rounded-full transition-[width,background-color] duration-700 ease-[var(--ease-fill)] ${over ? "bg-over" : color}`}
        style={{ width: `${pct}%`, ...(delay !== undefined && { "--delay": `${delay}s` }) } as React.CSSProperties}
      />
    </div>
  );
}

export function MacroRow({ label, value, target, color, delay }: { label: string; value: number; target?: number | null; color: string; delay?: number }) {
  return (
    <div>
      <div className="mb-1 flex flex-col text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-bold">
          <CountUp value={value} />
          {target ? ` / ${target}` : ""} g
        </span>
      </div>
      <ProgressBar value={value} max={target} color={color} delay={delay} />
    </div>
  );
}

/**
 * Número que "conta" até o novo valor quando ele muda (ex.: ao marcar "Comi").
 * Na primeira renderização mostra o valor final direto: quem anima a abertura é a tigela.
 */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const target = Math.round(value);
  const [shown, setShown] = useState(target);
  const from = useRef(target);

  useEffect(() => {
    const start = from.current;
    from.current = target;
    if (start === target) return;
    const d = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = d === 0 ? 1 : Math.min(1, (now - t0) / d);
      const eased = 1 - Math.pow(1 - t, 4);
      setShown(Math.round(start + (target - start) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return <>{shown}</>;
}

export function DateNav({ base, prev, next, label }: { base: string; date?: string; prev: string; next: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Link href={`${base}?date=${prev}`} className="btn-ghost group w-11 !px-0" aria-label="Anterior">
        <ChevronLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
      </Link>
      <div key={label} className="figure fade-in text-center text-lg font-semibold lg:text-xl">{label}</div>
      <Link href={`${base}?date=${next}`} className="btn-ghost group w-11 !px-0" aria-label="Próximo">
        <ChevronRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}
