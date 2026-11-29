import { redirect } from "next/navigation";
import { Sprout } from "lucide-react";
import { getSession } from "@/server/session";
import { Bowl } from "@/components/bowl";
import { RotatingMeals } from "@/components/rotating-meals";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getSession()) redirect("/today"); // sessão validada no servidor
  return (
    <div className="field min-h-screen p-2 md:p-3">
      <div className="sheet relative flex min-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-[1.75rem] md:min-h-[calc(100dvh-1.5rem)] md:rounded-[2rem] lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="relative flex flex-col px-6 pt-6 md:px-12 md:pt-10 lg:min-h-full lg:pb-0">
          <div className="flex items-center gap-2.5">
            <Sprout size={28} strokeWidth={1.75} className="text-brand" aria-hidden />
            <span className="figure text-2xl font-semibold tracking-tight">Wanwan</span>
          </div>

          <div className="mt-10 lg:mt-[14vh]">
            <h1 className="text-[2.2rem] font-semibold leading-[1.1] tracking-tight md:text-5xl lg:text-6xl">
              Seu plano alimentar,
              <RotatingMeals />
            </h1>
            <p className="mt-4 max-w-md text-muted lg:text-lg">Marque o que comeu e veja a tigela encher. Calorias, macros e água num lugar só.</p>
          </div>

          {/* a tigela espia por baixo da folha (desktop) */}
          <div className="peek pointer-events-none mx-auto mt-auto hidden w-[min(30rem,80%)] translate-y-[38%] lg:block" aria-hidden>
            <div className="relative">
              <div className="glow absolute -inset-10" />
              <Bowl kcal={1450} target={2000} protein={95} carbs={160} fat={45} className="relative w-full" />
            </div>
          </div>
        </div>

        <main className="flex flex-1 flex-col justify-center px-4 pb-6 pt-8 md:px-12 lg:pb-10 lg:pt-10">
          <div className="page-in mx-auto w-full max-w-sm">{children}</div>
        </main>
      </div>
    </div>
  );
}
