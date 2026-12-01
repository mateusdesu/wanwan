import { requireUser } from "@/server/session";
import { BottomNav, SideNav } from "@/components/bottom-nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    // O campo colorido aparece como moldura em volta da folha (tablet e desktop)
    <div className="field min-h-dvh md:p-3">
      <div className="sheet min-h-dvh md:min-h-[calc(100dvh-1.5rem)] md:rounded-[2rem] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <SideNav name={user.name} />
      <main className="mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)] md:max-w-2xl md:px-6 lg:max-w-5xl lg:px-10 lg:pb-12 lg:pt-8">
        {children}
      </main>
      </div>
      <BottomNav />
    </div>
  );
}
