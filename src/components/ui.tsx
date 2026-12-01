"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";

export function SubmitButton({ children, className = "btn", pending: p, label }: { children: React.ReactNode; className?: string; pending?: string; label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending || undefined} aria-label={label}>
      {pending ? (p ?? <LoaderCircle size={18} className="animate-spin" aria-label="Salvando" />) : children}
    </button>
  );
}

export function ProgressBar({ value, max, label, color = "bg-brand", warnOver = true }: { value: number; max: number | null | undefined; label: string; color?: string; warnOver?: boolean }) {
  const pct = max && max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const over = warnOver && !!max && value > max;
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-fill"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max ?? undefined}
      aria-valuenow={max ? Math.min(Math.round(value), max) : undefined}
      aria-valuetext={max ? `${Math.round(value)} de ${max}${over ? ", acima da meta" : ""}` : `${Math.round(value)}, sem meta`}
    >
      <div className={`h-full rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-fill)] ${over ? "bg-over" : color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function MacroRow({ label, value, target, color }: { label: string; value: number; target?: number | null; color: string }) {
  const over = !!target && value > target;
  return (
    <div>
      <div className="mb-1.5 flex flex-col">
        <span className="text-xs text-muted">{label}</span>
        <span className="figure text-sm font-semibold">
          <CountUp value={value} />
          {target ? <span className="font-normal text-muted"> / {target}</span> : ""} g
        </span>
        {/* excesso dito em texto, não só pela cor da barra */}
        {over && <span className="text-2xs font-semibold text-over">acima da meta</span>}
      </div>
      <ProgressBar value={value} max={target} color={color} label={label} />
    </div>
  );
}

/**
 * Número que "conta" até o novo valor quando ele muda (ex.: ao marcar um item).
 * Na primeira renderização mostra o valor final direto: quem anima a abertura é a tigela.
 */
export function CountUp({ value, duration = 500 }: { value: number; duration?: number }) {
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

export function DateNav({ base, prev, next, label }: { base: string; prev: string; next: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Link href={`${base}?date=${prev}`} className="icon-btn bg-card !text-brand" aria-label="Período anterior">
        <ChevronLeft size={22} aria-hidden />
      </Link>
      <h2 className="section-title text-center">{label}</h2>
      <Link href={`${base}?date=${next}`} className="icon-btn bg-card !text-brand" aria-label="Próximo período">
        <ChevronRight size={22} aria-hidden />
      </Link>
    </div>
  );
}
