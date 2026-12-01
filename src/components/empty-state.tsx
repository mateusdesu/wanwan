import { Bowl } from "./bowl";

/** Estado vazio: a tigela com fome, título, o que fazer e a ação. */
export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <Bowl kcal={0} protein={0} carbs={0} fat={0} className="mb-6 w-32" lines={["Que fome…", "Bora montar o plano?"]} />
      <h2 className="section-title">{title}</h2>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
