"use client";
import { useActionState } from "react";
import { importPlanAction, type ImportState } from "@/app/actions/plan";
import { Upload } from "lucide-react";
import { SubmitButton } from "@/components/ui";

export function ImportForm() {
  const [state, action] = useActionState<ImportState, FormData>(importPlanAction, undefined);
  return (
    <form action={action} className="card space-y-3">
      <input className="input" name="name" placeholder="Nome do plano (opcional)" />
      <input className="input" name="file" type="file" accept=".xlsx,.csv,.txt" required />
      {state?.error && <p className="text-sm text-over" role="alert">{state.error}</p>}
      <SubmitButton pending="Importando…"><Upload size={16} aria-hidden />Importar</SubmitButton>
    </form>
  );
}
