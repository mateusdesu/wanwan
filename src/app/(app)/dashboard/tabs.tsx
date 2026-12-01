"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/dashboard/day", label: "Dia" },
  { href: "/dashboard/week", label: "Semana" },
  { href: "/dashboard/month", label: "Mês" },
];

/** Controle segmentado: alterna o período do mesmo conteúdo. */
export function DashTabs() {
  const path = usePathname();
  const index = Math.max(0, tabs.findIndex((t) => t.href === path));
  return (
    <nav aria-label="Período" className="relative grid grid-cols-3 rounded-full bg-fill p-0.5 text-sm lg:w-80">
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 w-[calc((100%-0.25rem)/3)] rounded-full bg-card shadow-sm transition-transform duration-250 ease-[var(--ease-fill)] dark:bg-control/60"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {tabs.map((t) => {
        const active = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-11 items-center justify-center rounded-full ${active ? "font-semibold" : ""}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
