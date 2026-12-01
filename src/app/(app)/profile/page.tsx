import { requireUser } from "@/server/session";
import { getProfile } from "@/server/services/profile";
import { ProfileForm } from "./profile-form";
import { DangerZone } from "./danger-zone";

export const metadata = { title: "Perfil" };

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const sp = await searchParams;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
      <header className="lg:col-span-2">
        <h1 className="title-large">Perfil</h1>
        <p className="text-sm text-muted">{user.email}</p>
      </header>
      {sp.welcome && <p className="card text-sm lg:col-span-2">Bem-vindo, {user.name}! Defina suas metas para começar.</p>}
      <ProfileForm profile={profile ? {
        weightKg: profile.weightKg, heightCm: profile.heightCm, goal: profile.goal, kcalTarget: profile.kcalTarget,
        proteinTarget: profile.proteinTarget, carbTarget: profile.carbTarget, fatTarget: profile.fatTarget, waterTargetMl: profile.waterTargetMl,
        hideKcal: profile.hideKcal, hideGrams: profile.hideGrams,
      } : null} />
      <DangerZone />
    </div>
  );
}
