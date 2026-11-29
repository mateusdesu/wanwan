import { requireUser } from "@/server/session";
import { BottomNav, SideNav } from "@/components/bottom-nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    // O campo colorido aparece como moldura em volta da folha (tablet e desktop)
    <div className="field min-h-screen md:p-3">
      <div className="sheet min-h-screen md:min-h-[calc(100dvh-1.5rem)] md:rounded-[2rem] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <SideNav name={user.name} />
        <main className="mx-auto w-full max-w-xl px-4 pb-28 pt-5 md:max-w-2xl md:px-6 md:pb-32 lg:max-w-6xl lg:px-10 lg:pb-12 lg:pt-9">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
