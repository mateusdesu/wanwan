"use client";
import { useActionState } from "react";
import { CircleCheck } from "lucide-react";
import { saveProfile, type ProfileState } from "@/app/actions/profile";
import { SubmitButton } from "@/components/ui";

type P = { weightKg: string | null; heightCm: number | null; goal: string | null; kcalTarget: number | null; proteinTarget: number | null; carbTarget: number | null; fatTarget: number | null; waterTargetMl: number | null; hideKcal: boolean; hideGrams: boolean };

export function ProfileForm({ profile }: { profile: P | null }) {
  const [state, action] = useActionState<ProfileState, FormData>(saveProfile, undefined);
  const f = (name: Exclude<keyof P, "hideKcal" | "hideGrams">, label: string) => (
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

      <fieldset>
        <legend className="section-title mb-2 px-4">O que quero ver</legend>
        <div className="card divide-y divide-border !py-1">
          <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
            <span className="min-w-0">
              <span className="font-medium">Esconder calorias</span>
              <span className="block text-xs text-muted">Tira os kcal do app todo: hoje, plano, resumos, busca e chat.</span>
            </span>
            <input type="checkbox" name="hideKcal" className="switch" defaultChecked={!!profile?.hideKcal} />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
            <span className="min-w-0">
              <span className="font-medium">Esconder gramas</span>
              <span className="block text-xs text-muted">Tira as quantidades em g/ml e os macros. A água continua aparecendo.</span>
            </span>
            <input type="checkbox" name="hideGrams" className="switch" defaultChecked={!!profile?.hideGrams} />
          </label>
        </div>
        <p className="mt-2 px-4 text-xs text-muted">A meta e o objetivo continuam guardados; é só a exibição que muda.</p>
      </fieldset>

      {state?.error && <p className="px-4 text-sm text-over" role="alert">{state.error}</p>}
      <div className="space-y-2">
        <SubmitButton className="btn w-full lg:w-auto lg:min-w-40">Salvar</SubmitButton>
        {state?.ok && <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-brand lg:justify-start" role="status"><CircleCheck size={18} aria-hidden />Salvo!</p>}
      </div>
    </form>
  );
}
