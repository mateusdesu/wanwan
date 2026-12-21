"use client";
import { useId, useState } from "react";
import { Check, Ellipsis, Minus, Repeat2, SkipForward } from "lucide-react";
import { SubmitButton } from "./ui";
import { FoodPicker } from "./food-picker";

type Status = "planned_done" | "skipped" | "substituted" | "extra" | null;

const MARK = {
  planned_done: { Icon: Check, style: "border-brand bg-brand text-on-brand", state: "Comido" },
  substituted: { Icon: Repeat2, style: "border-warn bg-warn text-card", state: "Substituído" },
  skipped: { Icon: Minus, style: "border-control bg-fill text-muted", state: "Pulado" },
  extra: { Icon: Check, style: "border-brand bg-brand text-on-brand", state: "Comido" },
} as const;

/**
 * Linha de refeição no padrão de lista de tarefas: o círculo marca (e desmarca) o caso comum;
 * pular e substituir ficam em "mais opções".
 */
export function MealItem({
  name, detail, status, note, done, skip, undo, substitute, hideKcal = false, hideGrams = false,
}: {
  hideKcal?: boolean;
  hideGrams?: boolean;
  name: string;
  detail: string;
  status: Status;
  note?: string;
  done: () => Promise<void>;
  skip: () => Promise<void>;
  undo: () => Promise<void>;
  substitute: (fd: FormData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const mark = status ? MARK[status] : null;
  const Icon = mark?.Icon ?? Check;

  return (
    <li>
      <div className="flex items-center gap-1 py-2">
        <form action={mark ? undo : done}>
          <SubmitButton
            className="group -ml-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full active:opacity-50"
            label={mark ? `Desfazer: ${name}` : `Marcar como comido: ${name}`}
          >
            <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors duration-200 ${mark ? mark.style : "border-control text-transparent group-hover:border-brand group-hover:text-brand"}`}>
              <Icon size={16} strokeWidth={3} aria-hidden />
            </span>
          </SubmitButton>
        </form>
        <div className="min-w-0 flex-1 pl-1">
          <div className={status === "skipped" ? "text-muted line-through" : ""}>{name}</div>
          {detail && <div className="text-xs text-muted">{detail}</div>}
          {note && <div className="text-xs font-medium text-warn">{note}</div>}
          {status === "skipped" && <div className="text-xs font-medium text-muted">Pulado</div>}
          {status === "planned_done" && <span className="sr-only">Comido</span>}
        </div>
        {!mark && (
          <button type="button" className="icon-btn -mr-2" aria-expanded={open} aria-controls={panel} aria-label={`Mais opções: ${name}`} onClick={() => setOpen(!open)}>
            <Ellipsis size={22} aria-hidden />
          </button>
        )}
      </div>
      {!mark && open && (
        <div id={panel} className="mb-3 space-y-3 rounded-2xl bg-background p-3">
          <form action={skip}>
            <SubmitButton className="btn-ghost w-full"><SkipForward size={16} aria-hidden />Pular este item</SubmitButton>
          </form>
          <div>
            <p className="mb-2 text-xs font-medium text-muted">Comeu outra coisa no lugar?</p>
            <FoodPicker action={substitute} label="Substituir" hideKcal={hideKcal} hideGrams={hideGrams} />
          </div>
        </div>
      )}
    </li>
  );
}
