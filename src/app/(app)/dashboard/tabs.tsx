"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/dashboard/day", label: "Dia" },
  { href: "/dashboard/week", label: "Semana" },
  { href: "/dashboard/month", label: "Mês" },
];

export function DashTabs() {
  const path = usePathname();
  const index = Math.max(0, tabs.findIndex((t) => t.href === path));
  return (
    <div className="relative grid grid-cols-3 rounded-full border border-border bg-card p-1 text-sm lg:w-80">
      {/* a pílula desliza até a aba escolhida */}
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-brand transition-transform duration-300 ease-[var(--ease-fill)]"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {tabs.map((t) => {
        const active = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`relative rounded-full py-2 text-center transition-colors duration-300 ${active ? "font-bold text-on-brand" : "text-muted hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
