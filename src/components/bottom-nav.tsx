"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, ClipboardList, MessageCircle, Sprout, UserRound, Utensils } from "lucide-react";

const items = [
  { href: "/today", label: "Hoje", icon: Utensils },
  { href: "/plan", label: "Plano", icon: ClipboardList },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/dashboard/day", label: "Resumo", icon: ChartColumn, match: "/dashboard" },
  { href: "/profile", label: "Perfil", icon: UserRound },
];

function useActive() {
  const path = usePathname();
  return (i: (typeof items)[number]) => path.startsWith(i.match ?? i.href);
}

/** Celular e tablet: barra de abas flutuante. */
export function BottomNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Principal" className="bar fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-20 mx-auto max-w-md rounded-full p-1 lg:hidden">
      <ul className="flex">
        {items.map((i) => {
          const active = isActive(i);
          return (
            <li key={i.href} className="flex-1">
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-2xs transition-colors duration-150 ${active ? "bg-brand/15 font-bold text-brand" : "font-medium text-muted"}`}
              >
                <i.icon size={22} strokeWidth={active ? 2.4 : 1.9} aria-hidden />
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Telas largas: a mesma navegação vira barra lateral. */
export function SideNav({ name }: { name: string }) {
  const isActive = useActive();
  return (
    <aside className="sticky top-3 hidden h-[calc(100dvh-1.5rem)] flex-col self-start border-r border-border px-3 py-6 lg:flex">
      <p className="mb-6 flex items-center gap-2.5 px-3">
        <Sprout size={28} strokeWidth={1.75} className="text-brand" aria-hidden />
        <span className="figure text-2xl font-semibold tracking-tight">Wanwan</span>
      </p>
      <nav aria-label="Principal">
        <ul className="space-y-0.5">
          {items.map((i) => {
            const active = isActive(i);
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 ${active ? "bg-brand/15 font-bold text-brand" : "hover:bg-card"}`}
                >
                  <i.icon size={19} strokeWidth={2} className="text-brand" aria-hidden />
                  {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="mt-auto truncate px-3 text-xs text-muted">{name}</p>
    </aside>
  );
}
