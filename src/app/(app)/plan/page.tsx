import Link from "next/link";
import { Fragment } from "react";
import { ChevronDown, FileSpreadsheet, Info, Plus, X } from "lucide-react";
import { requireUser } from "@/server/session";
import { getPlan, listPlans } from "@/server/services/plan";
import { getProfile } from "@/server/services/profile";
import { displayOf, macrosText, portionText } from "@/lib/display";
import { groupByOption, hasOptions } from "@/lib/plan-options";
import { FoodPicker } from "@/components/food-picker";
import { SubmitButton } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState } from "@/components/empty-state";
import { activatePlanAction, addItemAction, addMealAction, createPlanAction, deleteItemAction, deleteMealAction, deletePlanAction, setItemOptionAction } from "@/app/actions/plan";
import { sumMacros } from "@/lib/nutrition";

export const metadata = { title: "Plano" };

/** Nomes de opção já usados nesta refeição, sem repetir. */
const optionLabels = (items: { optionLabel: string | null }[]) =>
  [...new Set(items.map((i) => (i.optionLabel ?? "").trim()).filter(Boolean))];

export default async function PlanPage({ searchParams }: PageProps<"/plan">) {
  const user = await requireUser();
  const imported = (await searchParams).imported;
  const [plans, profile] = await Promise.all([listPlans(user.id), getProfile(user.id)]);
  const current = plans.find((p) => p.active) ?? plans[0];
  const plan = current ? await getPlan(user.id, current.id) : null;
  const d = displayOf(profile);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="title-large">Plano</h1>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p className="text-sm text-muted">{plan ? `${plan.name}${plan.active ? " · ativo" : ""}` : "Plano alimentar"}</p>
          <Link href="/plan/import" className="btn-plain"><FileSpreadsheet size={18} aria-hidden />Importar planilha</Link>
        </div>
      </header>

      {imported === "ai" && (
        <p className="card flex gap-3 text-sm" role="status">
          <Info size={20} className="shrink-0 text-warn" aria-hidden />
          <span>
            <b>A planilha foi interpretada por IA.</b> Ela não estava no padrão. Confira os itens: os valores que faltavam
            vieram da tabela TACO ou foram <b>estimados</b>. Você pode remover ou adicionar qualquer item.
          </span>
        </p>
      )}
      {imported === "1" && (
        <p className="card flex gap-3 text-sm" role="status">
          <Info size={20} className="shrink-0 text-brand" aria-hidden />Plano importado.
        </p>
      )}

      {plans.length > 1 && (
        <section>
          <h2 className="section-title mb-2 px-4">Seus planos</h2>
          <ul className="card divide-y divide-border !py-1">
            {plans.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-3 py-2">
                <span className="min-w-0">{p.name}{p.active && <span className="ml-2 text-xs font-semibold text-brand">Ativo</span>}</span>
                <span className="ml-auto flex items-center gap-3">
                  {!p.active && <form action={activatePlanAction.bind(null, p.id)}><SubmitButton className="btn-plain min-w-11 justify-center">Ativar</SubmitButton></form>}
                  <ConfirmButton
                    action={deletePlanAction.bind(null, p.id)}
                    title="Excluir plano?"
                    message={`“${p.name}” e todas as suas refeições serão apagados. Não dá para desfazer.`}
                    confirmLabel="Excluir"
                    className="btn-plain btn-destructive"
                  >
                    Excluir<span className="sr-only"> {p.name}</span>
                  </ConfirmButton>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!plan ? (
        <section className="card mx-auto max-w-xl">
          <EmptyState title="Nenhum plano ainda">
            Crie um plano e monte as refeições aqui, ou importe a planilha da sua nutricionista (XLSX ou CSV).
          </EmptyState>
          <form action={createPlanAction} className="flex items-end gap-2">
            <label className="field-label min-w-0 flex-1">Nome do plano<input className="input" name="name" defaultValue="Meu plano" required /></label>
            <SubmitButton>Criar plano</SubmitButton>
          </form>
        </section>
      ) : (
        // Desktop: as refeições fluem em duas colunas (alturas diferentes, sem buracos)
        <div className="space-y-6 lg:columns-2 lg:gap-6 lg:space-y-0 lg:[&>*]:mb-6 [&>*]:break-inside-avoid">
          {plan.meals.map((m) => {
            const t = sumMacros(m.items.map((i) => ({ kcal: Number(i.kcal), protein: Number(i.protein), carbs: Number(i.carbs), fat: Number(i.fat) })));
            return (
              <section key={m.id}>
                <div className="mb-2 flex items-baseline justify-between gap-3 px-4">
                  <h2 className="section-title">{m.name}{m.time && <span className="ml-2 text-sm font-normal text-muted">{m.time.slice(0, 5)}</span>}</h2>
                  {!d.hideKcal && !hasOptions(m.items) && <span className="figure text-xs text-muted">{Math.round(t.kcal)} kcal</span>}
                </div>
                <div className="card !py-1">
                  <ul className="divide-y divide-border">
                    {groupByOption(m.items).map((g) => (
                      <Fragment key={g.label ?? "base"}>
                        {g.label !== null && (
                          <li className="flex items-baseline justify-between gap-3 pt-3">
                            <span className="text-2xs font-semibold uppercase tracking-wide text-brand">{g.label}</span>
                            {!d.hideKcal && (
                              <span className="figure text-xs text-muted">
                                {Math.round(sumMacros(g.items.map((i) => ({ kcal: Number(i.kcal), protein: Number(i.protein), carbs: Number(i.carbs), fat: Number(i.fat) }))).kcal)} kcal
                              </span>
                            )}
                          </li>
                        )}
                        {g.items.map((i) => {
                          const detail = portionText(i.quantity, i.unit, i.kcal, d);
                          const macros = macrosText({ protein: i.protein, carbs: i.carbs, fat: i.fat }, d);
                          return (
                            <li key={i.id} className="py-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  {i.description}
                                  {detail && <div className="text-xs text-muted">{detail}</div>}
                                  {macros && <div className="text-xs text-muted">{macros}</div>}
                                </div>
                                <form action={deleteItemAction.bind(null, i.id)}>
                                  <SubmitButton className="icon-btn -mr-2" label={`Remover ${i.description}`}><X size={20} aria-hidden /></SubmitButton>
                                </form>
                              </div>
                              <details className="mt-1">
                                <summary className="cursor-pointer text-2xs text-muted">{i.optionLabel ? "mudar opção" : "definir opção"}</summary>
                                <form action={setItemOptionAction.bind(null, i.id)} className="mt-2 flex items-end gap-2">
                                  <label className="field-label min-w-0 flex-1">
                                    Opção
                                    <input className="input !min-h-9 !py-1 !text-sm" name="option" list={`opts-${m.id}`} defaultValue={i.optionLabel ?? ""} placeholder="Ex.: Opção 1 (vazio = sem opção)" />
                                  </label>
                                  <SubmitButton className="btn-ghost !min-h-9 !text-xs">Salvar</SubmitButton>
                                </form>
                              </details>
                            </li>
                          );
                        })}
                      </Fragment>
                    ))}
                  </ul>
                  <datalist id={`opts-${m.id}`}>{optionLabels(m.items).map((l) => <option key={l} value={l} />)}</datalist>
                  <details className={m.items.length > 0 ? "border-t border-border" : ""}>
                    <summary className="btn-plain flex w-full">
                      <Plus size={20} aria-hidden />Adicionar item<ChevronDown size={16} className="summary-chevron ml-auto text-muted" aria-hidden />
                    </summary>
                    <div className="pb-3 pt-1">
                      <FoodPicker action={addItemAction.bind(null, m.id)} hideKcal={d.hideKcal}>
                        <label className="field-label">
                          Opção (opcional)
                          <input className="input" name="option" list={`opts-${m.id}`} placeholder="Ex.: Opção 2 — deixe vazio se a refeição não tem opções" />
                        </label>
                      </FoodPicker>
                    </div>
                  </details>
                  <div className="border-t border-border">
                    <ConfirmButton
                      action={deleteMealAction.bind(null, m.id)}
                      title="Remover refeição?"
                      message={`“${m.name}” e os itens dela saem do plano. Não dá para desfazer.`}
                      confirmLabel="Remover"
                      className="btn-plain btn-destructive"
                    >
                      Remover refeição<span className="sr-only"> {m.name}</span>
                    </ConfirmButton>
                  </div>
                </div>
              </section>
            );
          })}
          <section>
            <h2 className="section-title mb-2 px-4">Nova refeição</h2>
            <form action={addMealAction.bind(null, plan.id)} className="card flex flex-wrap items-end gap-3">
              <label className="field-label min-w-40 flex-1">Nome<input className="input" name="name" placeholder="Ex.: Jantar" required /></label>
              <label className="field-label">Horário<input className="input !w-32" name="time" type="time" /></label>
              <SubmitButton className="btn w-full">Adicionar refeição</SubmitButton>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
