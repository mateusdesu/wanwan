import Link from "next/link";
import { CircleCheck, ChevronDown, FileSpreadsheet, Plus, Sparkles, Trash2, X } from "lucide-react";
import { requireUser } from "@/server/session";
import { getPlan, listPlans } from "@/server/services/plan";
import { FoodPicker } from "@/components/food-picker";
import { SubmitButton } from "@/components/ui";
import { EmptyState } from "@/components/doodle";
import { activatePlanAction, addItemAction, addMealAction, createPlanAction, deleteItemAction, deleteMealAction, deletePlanAction } from "@/app/actions/plan";
import { sumMacros } from "@/lib/nutrition";

export const metadata = { title: "Plano" };

export default async function PlanPage({ searchParams }: PageProps<"/plan">) {
  const user = await requireUser();
  const imported = (await searchParams).imported;
  const plans = await listPlans(user.id);
  const current = plans.find((p) => p.active) ?? plans[0];
  const plan = current ? await getPlan(user.id, current.id) : null;

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold lg:text-3xl">Plano alimentar</h1>
          {plan && <p className="text-sm text-muted">{plan.name}{plan.active ? " · ativo" : ""}</p>}
        </div>
        <Link href="/plan/import" className="btn-ghost text-xs"><FileSpreadsheet size={16} aria-hidden />Importar planilha</Link>
      </div>

      {imported === "ai" && (
        <p className="card fade-in flex gap-3 border-brand/50 text-sm" role="status">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
          <span>
            Sua planilha não estava no padrão, então a <b>IA interpretou</b> o conteúdo. Confira os itens abaixo — valores que não estavam na planilha
            vieram da tabela TACO ou foram <b>estimados</b>. Você pode editar ou remover qualquer item.
          </span>
        </p>
      )}
      {imported === "1" && (
        <p className="card fade-in flex items-center gap-3 border-brand/50 text-sm" role="status">
          <CircleCheck size={18} className="pop shrink-0 text-brand" aria-hidden />Plano importado com sucesso.
        </p>
      )}

      {plans.length > 1 && (
        <section className="card space-y-2">
          <h2 className="text-sm font-semibold">Seus planos</h2>
          {plans.map((p) => (
            <div key={p.id} className="flex items-center justify-between text-sm">
              <span>{p.name} {p.active && <span className="text-xs text-brand">(ativo)</span>}</span>
              <div className="flex gap-1">
                {!p.active && <form action={activatePlanAction.bind(null, p.id)}><SubmitButton className="btn-ghost btn-sm">Ativar</SubmitButton></form>}
                <form action={deletePlanAction.bind(null, p.id)}><SubmitButton className="btn-ghost btn-sm hover:text-over">Excluir</SubmitButton></form>
              </div>
            </div>
          ))}
        </section>
      )}

      {!plan ? (
        <section className="card mx-auto max-w-xl">
          <EmptyState title="Nenhum plano ainda">
            Crie um plano e monte as refeições aqui, ou importe a planilha da sua nutricionista (XLSX ou CSV).
          </EmptyState>
          <form action={createPlanAction} className="flex gap-2">
            <input className="input" name="name" placeholder="Nome do plano" aria-label="Nome do plano" defaultValue="Meu plano" required />
            <SubmitButton>Criar plano</SubmitButton>
          </form>
        </section>
      ) : (
        // Desktop: as refeições fluem em duas colunas (alturas diferentes, sem buracos)
        <div className="space-y-4 lg:columns-2 lg:gap-6 lg:space-y-0 [&>*]:break-inside-avoid lg:[&>*]:mb-6">
          {plan.meals.map((m) => {
            const t = sumMacros(m.items.map((i) => ({ kcal: Number(i.kcal), protein: Number(i.protein), carbs: Number(i.carbs), fat: Number(i.fat) })));
            return (
              <section key={m.id} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">{m.name}{m.time && <span className="ml-2 text-xs font-normal text-muted">{m.time.slice(0, 5)}</span>}</h2>
                  <span className="text-xs text-muted">{Math.round(t.kcal)} kcal</span>
                </div>
                <ul className="divide-y divide-border">
                  {m.items.map((i) => (
                    <li key={i.id} className="group flex items-center justify-between gap-2 py-2 text-sm">
                      <div>{i.description}<div className="text-xs text-muted">{Number(i.quantity)} {i.unit} · {Math.round(Number(i.kcal))} kcal · P{Math.round(Number(i.protein))} C{Math.round(Number(i.carbs))} G{Math.round(Number(i.fat))}</div></div>
                      <form action={deleteItemAction.bind(null, i.id)}>
                        <SubmitButton className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted transition-[color,background-color,opacity] duration-200 hover:bg-over/10 hover:text-over lg:opacity-40 lg:group-hover:opacity-100 lg:focus-visible:opacity-100">
                          <X size={16} aria-label={`Remover ${i.description}`} />
                        </SubmitButton>
                      </form>
                    </li>
                  ))}
                </ul>
                <details>
                  <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand">
                    <Plus size={16} aria-hidden />Adicionar item<ChevronDown size={14} className="summary-chevron" aria-hidden />
                  </summary>
                  <div className="pt-2"><FoodPicker action={addItemAction.bind(null, m.id)} /></div>
                </details>
                <form action={deleteMealAction.bind(null, m.id)}>
                  <SubmitButton className="link-quiet text-xs hover:text-over"><Trash2 size={13} aria-hidden />Remover refeição</SubmitButton>
                </form>
              </section>
            );
          })}
          <form action={addMealAction.bind(null, plan.id)} className="card flex gap-2">
            <input className="input" name="name" placeholder="Nova refeição (ex.: Jantar)" aria-label="Nome da refeição" required />
            <input className="input w-28 shrink-0" name="time" type="time" aria-label="Horário" />
            <SubmitButton className="btn w-11 shrink-0 !px-0"><Plus size={18} aria-label="Adicionar refeição" /></SubmitButton>
          </form>
        </div>
      )}
    </div>
  );
}
