"use client";
import { useActionState } from "react";
import { CircleCheck } from "lucide-react";
import { saveProfile, type ProfileState } from "@/app/actions/profile";
import { SubmitButton } from "@/components/ui";

type P = { weightKg: string | null; heightCm: number | null; goal: string | null; kcalTarget: number | null; proteinTarget: number | null; carbTarget: number | null; fatTarget: number | null; waterTargetMl: number | null };

export function ProfileForm({ profile }: { profile: P | null }) {
  const [state, action] = useActionState<ProfileState, FormData>(saveProfile, undefined);
  const f = (name: keyof P, label: string, dot?: string) => (
    <label className="flex flex-col gap-1.5 text-xs text-muted">
      <span className="flex items-center gap-1.5">{dot && <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />}{label}</span>
      <input className="input" name={name} type="number" step="any" inputMode="decimal" defaultValue={profile?.[name] ?? ""} />
    </label>
  );
  return (
    <form action={action} className="card space-y-6">
      <fieldset className="space-y-3">
        <legend className="float-left mb-3 w-full font-display text-lg font-semibold">Você</legend>
        <div className="clear-both grid grid-cols-2 gap-3">
          {f("weightKg", "Peso (kg)")}
          {f("heightCm", "Altura (cm)")}
        </div>
        <label className="flex flex-col gap-1.5 text-xs text-muted">
          Objetivo
          <input className="input" name="goal" defaultValue={profile?.goal ?? ""} placeholder="Ex.: emagrecer 5 kg" />
        </label>
      </fieldset>

      <fieldset className="space-y-3 border-t border-border pt-5">
        <legend className="float-left mb-3 w-full font-display text-lg font-semibold">Metas do dia</legend>
        <div className="clear-both grid grid-cols-2 gap-3">
          {f("kcalTarget", "Calorias (kcal)")}
          {f("waterTargetMl", "Água (ml)", "bg-water")}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {f("proteinTarget", "Proteína (g)", "bg-protein")}
          {f("carbTarget", "Carbo (g)", "bg-carbs")}
          {f("fatTarget", "Gordura (g)", "bg-fat")}
        </div>
        <p className="text-xs text-muted">Se informar só as calorias, os macros são calculados (25% proteína, 45% carbo, 30% gordura).</p>
      </fieldset>

      {state?.error && <p className="text-sm text-over" role="alert">{state.error}</p>}
      <div className="flex items-center gap-3">
        <SubmitButton>Salvar</SubmitButton>
        {state?.ok && <p className="fade-in flex items-center gap-1.5 text-sm text-brand" role="status"><CircleCheck size={16} className="pop" aria-hidden />Salvo!</p>}
      </div>
    </form>
  );
}
