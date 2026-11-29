/** Broto desenhado a traço; se desenha sozinho quando aparece. Usado em estados vazios. */
export function SproutDoodle({ className = "h-20 w-20" }: { className?: string }) {
  const common = { fill: "none", stroke: "var(--brand)", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, pathLength: 1, className: "draw" };
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      {/* terra */}
      <path {...common} stroke="var(--muted)" d="M14 66 C26 62 54 62 66 66" style={{ "--delay": "0s" } as React.CSSProperties} />
      {/* caule */}
      <path {...common} d="M40 64 C40 52 41 44 40 34" style={{ "--delay": "0.25s" } as React.CSSProperties} />
      {/* folha esquerda */}
      <path {...common} d="M40 44 C30 44 22 38 20 28 C30 27 38 33 40 44 Z" style={{ "--delay": "0.6s" } as React.CSSProperties} />
      {/* folha direita */}
      <path {...common} d="M40 36 C42 25 51 18 62 18 C61 30 52 36 40 36 Z" style={{ "--delay": "0.85s" } as React.CSSProperties} />
      {/* nervuras */}
      <path {...common} strokeWidth={1.6} d="M38 42 C33 38 28 34 24 30" style={{ "--delay": "1.1s" } as React.CSSProperties} />
      <path {...common} strokeWidth={1.6} d="M42 34 C47 29 52 25 58 21" style={{ "--delay": "1.2s" } as React.CSSProperties} />
    </svg>
  );
}

/** Bloco de estado vazio: desenho + texto + ação. */
export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
      <SproutDoodle />
      <h2 className="text-xl font-semibold">{title}</h2>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
      {action}
    </div>
  );
}
