import { redirect } from "next/navigation";
import { Droplet, FileSpreadsheet, MessageCircle, ShieldCheck, Sprout, Utensils } from "lucide-react";
import { getSession } from "@/server/session";
import { RotatingMeals } from "@/components/rotating-meals";
import { WelcomeBowl } from "@/components/welcome-bowl";

const FEATURES = [
  { Icon: Utensils, color: "text-protein", title: "Um toque por refeição", text: "Marque o que comeu do seu plano." },
  { Icon: Droplet, color: "text-water", title: "Macros e água", text: "Acompanhe o dia, a semana e o mês." },
  { Icon: FileSpreadsheet, color: "text-brand", title: "Plano da nutri", text: "Importe a planilha em XLSX ou CSV." },
  { Icon: MessageCircle, color: "text-fat", title: "Registro por conversa", text: "Escreva o que comeu no chat." },
];

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getSession()) redirect("/today"); // sessão validada no servidor
  return (
    <div className="field min-h-dvh p-2 md:p-3">
      {/* Celular: marca, tigela, formulário e recursos. Desktop: apresentação à esquerda, formulário à direita. */}
      <div className="sheet grid min-h-[calc(100dvh-1rem)] content-start gap-8 rounded-[1.75rem] px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] md:min-h-[calc(100dvh-1.5rem)] md:rounded-[2rem] md:px-10 md:pt-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_auto] lg:content-center lg:gap-x-16 lg:px-16">
        <div className="mx-auto w-full max-w-sm lg:col-start-1 lg:row-start-1 lg:max-w-xl">
          <p className="flex items-center justify-center gap-2.5 lg:justify-start">
            <Sprout size={28} strokeWidth={1.75} className="text-brand" aria-hidden />
            <span className="figure text-2xl font-semibold tracking-tight">Wanwan</span>
          </p>
          <p className="figure mt-5 text-center text-[2rem] font-semibold leading-[1.15] tracking-tight md:text-5xl md:leading-[1.1] lg:mt-8 lg:text-left">
            Seu plano alimentar,
            <RotatingMeals />
          </p>
          <p className="mt-3 text-center text-muted lg:text-left">Marque o que comeu e veja a tigela encher.</p>

          <div className="mt-6 flex flex-col items-center gap-10 lg:items-start">
            <div className="relative w-52 lg:ml-12 lg:w-72">
              <div className="glow pointer-events-none absolute -inset-8" aria-hidden />
              <WelcomeBowl />
            </div>
            <p className="relative text-xs font-semibold text-muted lg:ml-12 lg:w-72 lg:text-center">Toque na tigela para dar comida</p>
          </div>
        </div>

        <main className="mx-auto w-full max-w-sm self-center lg:col-start-2 lg:row-span-2 lg:row-start-1">{children}</main>

        <div className="mx-auto w-full max-w-sm lg:col-start-1 lg:row-start-2 lg:max-w-xl">
          <ul className="grid gap-3 sm:grid-cols-2" aria-label="O que o Wanwan faz">
            {FEATURES.map((f) => (
              <li key={f.title} className="card flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-fill">
                  <f.Icon size={20} className={f.color} aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-bold">{f.title}</span>
                  <span className="block text-xs text-muted">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start justify-center gap-2 text-xs text-muted lg:justify-start">
            <ShieldCheck size={16} className="mt-px shrink-0 text-brand" aria-hidden />
            Exporte ou exclua seus dados quando quiser.
          </p>
        </div>
      </div>
    </div>
  );
}
