"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, ClipboardList, MessageCircle, Sprout, UserRound, Utensils } from "lucide-react";

const items = [
  { href: "/today", label: "Hoje", icon: Utensils },
  { href: "/plan", label: "Plano", icon: ClipboardList },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/dashboard/day", label: "Dashboard", icon: ChartColumn, match: "/dashboard" },
  { href: "/profile", label: "Perfil", icon: UserRound },
];

function useActive() {
  const path = usePathname();
  return (i: (typeof items)[number]) => path.startsWith(i.match ?? i.href);
}

/** Celular e tablet: pílula flutuante embaixo. */
export function BottomNav() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-20 mx-auto max-w-md rounded-full border border-border/80 bg-card/85 p-1.5 backdrop-blur-xl lg:hidden"
      style={{ boxShadow: "0 12px 32px -12px rgb(40 34 18 / 0.35)" }}
    >
      <ul className="flex">
        {items.map((i) => {
          const active = isActive(i);
          return (
            <li key={i.href} className="flex-1">
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center rounded-full py-1.5 text-[11px] transition-[background-color,color] duration-300 ease-out ${active ? "bg-brand/15 font-bold text-brand" : "text-muted"}`}
              >
                <i.icon size={20} strokeWidth={active ? 2.25 : 1.75} className={`transition-transform duration-300 ease-out ${active ? "-translate-y-px" : ""}`} aria-hidden />
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Desktop: coluna lateral dentro da folha, presa ao rolar. */
export function SideNav({ name }: { name: string }) {
  const isActive = useActive();
  const first = name.trim().split(/\s+/)[0] || "Você";
  return (
    <aside className="sticky top-3 hidden h-[calc(100dvh-1.5rem)] self-start flex-col border-r border-border/70 px-4 py-8 lg:flex">
      <Link href="/today" className="mb-10 flex items-center gap-2.5 px-3">
        <Sprout size={28} strokeWidth={1.75} className="text-brand" aria-hidden />
        <span className="figure text-2xl font-semibold tracking-tight">Wanwan</span>
      </Link>
      <nav aria-label="Principal">
        <ul className="space-y-1">
          {items.map((i) => {
            const active = isActive(i);
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-full px-3 py-2.5 text-sm transition-[background-color,color] duration-200 ease-out ${
                    active ? "bg-brand/15 font-bold text-brand" : "text-muted hover:bg-card hover:text-foreground"
                  }`}
                >
                  <i.icon size={20} strokeWidth={active ? 2.25 : 1.75} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden />
                  {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <Link
        href="/profile"
        className="mt-auto flex items-center gap-2.5 self-start rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 text-sm transition-colors duration-200 hover:border-brand/50"
        style={{ boxShadow: "var(--shadow)" }}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-on-brand">{first[0].toUpperCase()}</span>
        <span className="max-w-32 truncate font-semibold">{first}</span>
      </Link>
    </aside>
  );
}
