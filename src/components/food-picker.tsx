"use client";
import { useEffect, useState } from "react";
import { PencilLine, Search, X } from "lucide-react";
import { SubmitButton } from "./ui";

type Food = { id: string; name: string; baseGrams: string; kcal: string; protein: string; carbs: string; fat: string };

/**
 * Busca alimento (TACO/custom) + gramas, ou modo manual (descrição + macros).
 * `action` é um server action já com argumentos ligados (bind) que recebe FormData.
 */
export function FoodPicker({
  action, label = "Adicionar", children, defaultGrams = "100",
}: {
  action: (fd: FormData) => Promise<void>;
  label?: string;
  children?: React.ReactNode;
  defaultGrams?: string;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Food[]>([]);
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
        .then(setResults)
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, food, manual]);

  const preview = food ? (Number(food.kcal) * Number(grams || 0)) / Number(food.baseGrams) : 0;

  return (
    <form
      action={async (fd) => {
        setError(null);
        try {
          await action(fd);
          setQ(""); setFood(null); setGrams(defaultGrams); setResults([]);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Erro ao salvar");
        }
      }}
      className="space-y-2"
    >
      {children}
      {!manual ? (
        <>
          {food ? (
            <div className="fade-in flex items-center justify-between rounded-2xl border border-brand/40 bg-brand/5 px-3 py-2 text-sm">
              <span>{food.name}</span>
              <button type="button" className="cursor-pointer text-muted transition-colors hover:text-foreground" onClick={() => setFood(null)} aria-label="Trocar alimento"><X size={16} aria-hidden /></button>
              <input type="hidden" name="foodId" value={food.id} />
            </div>
          ) : (
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input className="input !pl-10" placeholder="Buscar alimento (ex.: arroz)" aria-label="Buscar alimento" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
          {q.trim().length >= 2 && results.length > 0 && (
            <ul className="fade-in max-h-48 overflow-auto rounded-2xl border border-border bg-card text-sm">
              {results.map((f) => (
                <li key={f.id}>
                  <button type="button" className="flex w-full cursor-pointer justify-between gap-3 px-3 py-2 text-left transition-colors duration-150 hover:bg-brand/10" onClick={() => setFood(f)}>
                    <span>{f.name}</span>
                    <span className="text-muted">{Math.round(Number(f.kcal))} kcal/{Math.round(Number(f.baseGrams))}g</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {food && (
            <div className="flex items-center gap-2">
              <input className="input w-28" name="grams" type="number" inputMode="decimal" min="1" step="any" value={grams} onChange={(e) => setGrams(e.target.value)} />
              <span className="text-sm text-muted">g ≈ {Math.round(preview)} kcal</span>
            </div>
          )}
        </>
      ) : (
        <div className="fade-in grid grid-cols-2 gap-2 sm:grid-cols-3">
          <input className="input col-span-2" name="description" placeholder="Descrição" required />
          <input className="input" name="grams" type="number" step="any" placeholder="Qtd (g)" />
          <input className="input" name="kcal" type="number" step="any" placeholder="kcal" />
          <input className="input" name="protein" type="number" step="any" placeholder="Prot (g)" />
          <input className="input" name="carbs" type="number" step="any" placeholder="Carb (g)" />
          <input className="input" name="fat" type="number" step="any" placeholder="Gord (g)" />
        </div>
      )}
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <div className="flex items-center justify-between">
        <button type="button" className="link-quiet text-xs" onClick={() => { setManual(!manual); setFood(null); }}>
          {manual ? <Search size={13} aria-hidden /> : <PencilLine size={13} aria-hidden />}
          {manual ? "Buscar na base" : "Informar manualmente"}
        </button>
        <SubmitButton>{label}</SubmitButton>
      </div>
    </form>
  );
}
