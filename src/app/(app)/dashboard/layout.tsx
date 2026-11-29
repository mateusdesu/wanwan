import { DashTabs } from "./tabs";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="space-y-4 lg:flex lg:items-center lg:justify-between lg:space-y-0">
        <h1 className="text-xl font-bold lg:text-3xl">Dashboard</h1>
        <DashTabs />
      </div>
      {children}
    </div>
  );
}
