"use client";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { SubmitButton } from "./ui";

type Food = { id: string; name: string; baseGrams: string; kcal: string; protein: string; carbs: string; fat: string };

const MANUAL_FIELDS = [
  { name: "grams", label: "Quantidade (g)" },
  { name: "kcal", label: "Calorias (kcal)" },
  { name: "protein", label: "Proteína (g)" },
  { name: "carbs", label: "Carboidrato (g)" },
  { name: "fat", label: "Gordura (g)" },
];

/**
 * Busca alimento (TACO/custom) + gramas, ou modo manual (descrição + macros).
 * `action` é um server action já com argumentos ligados (bind) que recebe FormData.
 */
export function FoodPicker({
  action, label = "Adicionar", children, defaultGrams = "100", hideKcal = false, hideGrams = false,
}: {
  action: (fd: FormData) => Promise<void>;
  label?: string;
  children?: React.ReactNode;
  defaultGrams?: string;
  /** quem esconde calorias no app não precisa vê-las nem ao escolher o alimento */
  hideKcal?: boolean;
  /** idem para a base em gramas ("100 g") na lista; o campo de quantidade continua em gramas, pois é assim que se digita */
  hideGrams?: boolean;
}) {
  const [q, setQ] = useState("");
  // guarda a que busca os resultados pertencem, para só dizer "nada encontrado" quando a resposta é da busca atual
  const [found, setFound] = useState<{ q: string; items: Food[] }>({ q: "", items: [] });
  const [food, setFood] = useState<Food | null>(null);
  const [grams, setGrams] = useState(defaultGrams);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (food || manual || q.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/foods/search?q=${encodeURIComponent(q)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((items: Food[]) => setFound({ q, items }))
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, food, manual]);

  const searching = !food && q.trim().length >= 2;
  const preview = food ? (Number(food.kcal) * Number(grams || 0)) / Number(food.baseGrams) : 0;

  return (
    <form
      action={async (fd) => {
        setError(null);
        try {
          await action(fd);
          setQ(""); setFood(null); setGrams(defaultGrams); setFound({ q: "", items: [] });
        } catch (e) {
          setError(e instanceof Error ? e.message : "Não foi possível salvar. Tente de novo.");
        }
      }}
      className="space-y-3"
    >
      {children}
      {!manual ? (
        <>
          {food ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-brand bg-card pl-3.5 text-sm">
              <span className="min-w-0 py-2 font-medium">{food.name}</span>
              <button type="button" className="icon-btn" onClick={() => setFood(null)} aria-label="Trocar alimento"><X size={20} aria-hidden /></button>
              <input type="hidden" name="foodId" value={food.id} />
            </div>
          ) : (
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input type="search" className="input !pl-10" placeholder="Buscar alimento (ex.: arroz)" aria-label="Buscar alimento" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
          {searching && found.items.length > 0 && (
            <ul className="max-h-60 divide-y divide-border overflow-auto rounded-xl border border-border bg-card text-sm">
              {found.items.map((f) => (
                <li key={f.id}>
                  <button type="button" className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-fill" onClick={() => setFood(f)}>
                    <span>{f.name}</span>
                    {/* o valor é por base em gramas: sem gramas, "N kcal" sozinho enganaria; a prévia vem após a quantidade */}
                    {!hideGrams && (
                      <span className="shrink-0 text-xs text-muted">
                        {hideKcal
                          ? `${Math.round(Number(f.baseGrams))} g`
                          : `${Math.round(Number(f.kcal))} kcal em ${Math.round(Number(f.baseGrams))} g`}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {searching && found.q === q && found.items.length === 0 && (
            <p className="text-sm text-muted" role="status">Nenhum alimento encontrado. Tente outro nome ou informe os valores manualmente.</p>
          )}
          {food && (
            <label className="field-label">
              Quantidade (g)
              <span className="flex items-center gap-3">
                <input className="input !w-28" name="grams" type="number" inputMode="decimal" min="1" step="any" value={grams} onChange={(e) => setGrams(e.target.value)} />
                {!hideKcal && <span className="figure text-sm" aria-live="polite">cerca de {Math.round(preview)} kcal</span>}
              </span>
            </label>
          )}
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label className="field-label col-span-2 sm:col-span-3">Descrição<input className="input" name="description" placeholder="Ex.: Brigadeiro" required /></label>
          {MANUAL_FIELDS.map((f) => (
            <label key={f.name} className="field-label">{f.label}<input className="input" name={f.name} type="number" inputMode="decimal" step="any" /></label>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <button type="button" className="btn-plain" onClick={() => { setManual(!manual); setFood(null); }}>
          {manual ? "Buscar na base" : "Informar manualmente"}
        </button>
        <SubmitButton className="btn !text-sm">{label}</SubmitButton>
      </div>
    </form>
  );
}
