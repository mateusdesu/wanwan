"use client";
import { useActionState } from "react";
import { CircleCheck } from "lucide-react";
import { saveProfile, type ProfileState } from "@/app/actions/profile";
import { SubmitButton } from "@/components/ui";

type P = { weightKg: string | null; heightCm: number | null; goal: string | null; kcalTarget: number | null; proteinTarget: number | null; carbTarget: number | null; fatTarget: number | null; waterTargetMl: number | null };

export function ProfileForm({ profile }: { profile: P | null }) {
  const [state, action] = useActionState<ProfileState, FormData>(saveProfile, undefined);
  const f = (name: keyof P, label: string) => (
    <label className="field-label justify-between">
      {label}
      <input className="input" name={name} type="number" step="any" inputMode="decimal" defaultValue={profile?.[name] ?? ""} />
    </label>
  );
  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="section-title mb-2 px-4">Você</legend>
        <div className="card space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {f("weightKg", "Peso (kg)")}
            {f("heightCm", "Altura (cm)")}
          </div>
          <label className="field-label">
            Objetivo
            <input className="input" name="goal" defaultValue={profile?.goal ?? ""} placeholder="Ex.: emagrecer 5 kg" />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend className="section-title mb-2 px-4">Metas do dia</legend>
        <div className="card space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {f("kcalTarget", "Calorias (kcal)")}
            {f("waterTargetMl", "Água (ml)")}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {f("proteinTarget", "Proteína (g)")}
            {f("carbTarget", "Carbo (g)")}
            {f("fatTarget", "Gordura (g)")}
          </div>
        </div>
        <p className="mt-2 px-4 text-xs text-muted">Se informar só as calorias, os macros são calculados: 25% proteína, 45% carboidrato e 30% gordura.</p>
      </fieldset>

      {state?.error && <p className="px-4 text-sm text-over" role="alert">{state.error}</p>}
      <div className="space-y-2">
        <SubmitButton className="btn w-full lg:w-auto lg:min-w-40">Salvar</SubmitButton>
        {state?.ok && <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-brand lg:justify-start" role="status"><CircleCheck size={18} aria-hidden />Salvo!</p>}
      </div>
    </form>
  );
}
