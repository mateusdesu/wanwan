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
import { activatePlanAction, addItemAction, addMealAction, addOptionAction, createPlanAction, deleteItemAction, deleteMealAction, deleteOptionAction, deletePlanAction, setItemOptionAction } from "@/app/actions/plan";
import { sumMacros } from "@/lib/nutrition";

export const metadata = { title: "Plano" };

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
                  {!d.hideKcal && !hasOptions(m.options) && <span className="figure text-xs text-muted">{Math.round(t.kcal)} kcal</span>}
                </div>
                <div className="card !py-1">
                  <ul className="divide-y divide-border">
                    {groupByOption(m.items, m.options).map((g) => (
                      <Fragment key={g.key}>
                        {g.label !== null && (
                          <li className="flex items-center justify-between gap-2 pt-3">
                            <span className="text-2xs font-semibold uppercase tracking-wide text-brand">{g.label}</span>
                            <span className="flex items-center gap-1">
                              {!d.hideKcal && (
                                <span className="figure text-xs text-muted">
                                  {Math.round(sumMacros(g.items.map((i) => ({ kcal: Number(i.kcal), protein: Number(i.protein), carbs: Number(i.carbs), fat: Number(i.fat) }))).kcal)} kcal
                                </span>
                              )}
                              {g.optionId && (
                                <ConfirmButton
                                  action={deleteOptionAction.bind(null, g.optionId)}
                                  title={`Remover ${g.label}?`}
                                  message={`Os itens de ${g.label} saem do plano e as opções seguintes são renumeradas. Não dá para desfazer.`}
                                  confirmLabel="Remover"
                                  className="icon-btn !h-8 !w-8 !text-muted hover:!text-over"
                                >
                                  <X size={16} aria-hidden /><span className="sr-only">Remover {g.label} de {m.name}</span>
                                </ConfirmButton>
                              )}
                            </span>
                          </li>
                        )}
                        {g.items.length === 0 && g.label !== null && (
                          <li className="py-2 text-xs text-muted">Sem itens nesta opção.</li>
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
                              {m.options.length > 0 && (
                                <details className="mt-1">
                                  <summary className="cursor-pointer text-2xs text-muted">{i.optionId ? "mudar de opção" : "mover para uma opção"}</summary>
                                  <form action={setItemOptionAction.bind(null, i.id)} className="mt-2 flex items-end gap-2">
                                    <label className="field-label min-w-0 flex-1">
                                      Opção
                                      <select className="input !min-h-9 !py-1 !text-sm" name="optionId" defaultValue={i.optionId ?? ""}>
                                        <option value="">Sem opção</option>
                                        {m.options.map((o) => <option key={o.id} value={o.id}>Opção {o.position}</option>)}
                                      </select>
                                    </label>
                                    <SubmitButton className="btn-ghost !min-h-9 !text-xs">Salvar</SubmitButton>
                                  </form>
                                </details>
                              )}
                            </li>
                          );
                        })}
                        {g.label !== null && g.optionId && (
                          <li className="pb-1">
                            <details>
                              <summary className="btn-plain flex w-full !text-xs">
                                <Plus size={16} aria-hidden />Item em {g.label}<ChevronDown size={14} className="summary-chevron ml-auto text-muted" aria-hidden />
                              </summary>
                              <div className="pb-3 pt-1">
                                <FoodPicker action={addItemAction.bind(null, m.id)} hideKcal={d.hideKcal} hideGrams={d.hideGrams}>
                                  <input type="hidden" name="optionId" value={g.optionId} />
                                </FoodPicker>
                              </div>
                            </details>
                          </li>
                        )}
                      </Fragment>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border">
                    <details className="min-w-0">
                      <summary className="btn-plain flex w-full !text-xs">
                        <Plus size={18} aria-hidden />{m.options.length ? "Item sem opção" : "Adicionar item"}
                        <ChevronDown size={14} className="summary-chevron ml-auto text-muted" aria-hidden />
                      </summary>
                      <div className="pb-3 pt-1">
                        <FoodPicker action={addItemAction.bind(null, m.id)} hideKcal={d.hideKcal} hideGrams={d.hideGrams} />
                      </div>
                    </details>
                    <form action={addOptionAction.bind(null, m.id)}>
                      <SubmitButton className="btn-plain !text-xs" label={`Adicionar opção em ${m.name}`}>
                        <Plus size={18} aria-hidden />Adicionar opção
                      </SubmitButton>
                    </form>
                  </div>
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
