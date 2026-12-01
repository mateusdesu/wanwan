import { DashTabs } from "./tabs";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="space-y-4 lg:space-y-6">
      <header className="space-y-3 lg:flex lg:items-center lg:justify-between lg:space-y-0">
        <h1 className="title-large">Resumo</h1>
        <DashTabs />
      </header>
      {children}
    </div>
  );
}
