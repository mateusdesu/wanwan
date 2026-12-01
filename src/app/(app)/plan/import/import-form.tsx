"use client";
import { useActionState } from "react";
import { importPlanAction, type ImportState } from "@/app/actions/plan";
import { SubmitButton } from "@/components/ui";

export function ImportForm() {
  const [state, action] = useActionState<ImportState, FormData>(importPlanAction, undefined);
  return (
    <form action={action} className="card space-y-4">
      <label className="field-label">
        Planilha
        <input
          className="min-h-11 w-full text-sm text-foreground file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-fill file:px-4 file:font-semibold file:text-foreground"
          name="file" type="file" accept=".xlsx,.csv,.txt" required
        />
      </label>
      <label className="field-label">Nome do plano (opcional)<input className="input" name="name" /></label>
      {state?.error && <p className="text-sm text-over" role="alert">{state.error}</p>}
      <SubmitButton pending="Importando…" className="btn w-full">Importar</SubmitButton>
    </form>
  );
}
