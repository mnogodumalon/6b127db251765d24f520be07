// block-brief: a4ec9129ac8b
import type { UnitsBlockContract } from '@/lib/journey/usePublicEntry';
import { Button } from '@/components/ui/button';

const PRICES = [14, 9];
const NAMES = ['Erwachsene', 'ermäßigt'];

export default function PlatzReservierenSaalplan(props: UnitsBlockContract) {
  const { stock, taken, value, max, rejected, locked, onChange } = props;
  const rows = stock.reihe ?? [];
  const nums = stock.platznummer ?? [];
  const cats = stock.preiskategorie?.length ? stock.preiskategorie : ['erwachsene', 'ermaessigt'];

  const same = (a: Record<string, string>, r: string, n: string) =>
    String(a.reihe) === r && String(a.platznummer) === n;
  const catIndex = (c: string) => Math.max(0, cats.indexOf(c));
  const catLabel = (c: string) => {
    const i = catIndex(c);
    return NAMES[i] ?? c;
  };
  const price = (c: string) => PRICES[catIndex(c)] ?? PRICES[0];
  const total = value.reduce((s, u) => s + price(u.preiskategorie), 0);
  const limitReached = max !== null && value.length >= max;

  const toggle = (r: string, n: string) => {
    if (locked) return;
    if (taken.some((t) => same(t, r, n))) return;
    const exists = value.some((u) => same(u, r, n));
    if (exists) {
      onChange(value.filter((u) => !same(u, r, n)));
      return;
    }
    if (limitReached) return;
    onChange([...value, { reihe: r, platznummer: n, preiskategorie: cats[0] }]);
  };

  const setCat = (r: string, n: string, c: string) => {
    if (locked) return;
    onChange(value.map((u) => (same(u, r, n) ? { ...u, preiskategorie: c } : u)));
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className="mx-auto w-max space-y-1 p-1">
          <div className="mb-3 rounded-md bg-muted py-2 text-center text-sm font-medium text-muted-foreground">
            Bühne
          </div>
          {rows.map((r) => (
            <div key={r} className="flex items-center gap-1">
              <span className="w-8 text-center text-sm font-medium text-muted-foreground">{r}</span>
              {nums.map((n) => {
                const isTaken = taken.some((t) => same(t, r, n));
                const chosen = value.find((u) => same(u, r, n));
                const refused = rejected.some((x) => same(x.value, r, n) && (x.value.preiskategorie ?? cats[0]) === cats[0]);
                const unit = chosen ?? { reihe: r, platznummer: n, preiskategorie: cats[0] };
                const disabled = locked || isTaken || (!chosen && limitReached);
                const state = isTaken ? 'belegt' : chosen ? 'gewählt' : 'frei';
                const cls = isTaken
                  ? 'bg-muted text-muted-foreground border-border line-through opacity-60 cursor-not-allowed'
                  : chosen
                    ? 'bg-primary text-primary-foreground border-primary font-semibold'
                    : 'bg-background text-foreground border-border hover:bg-muted';
                const main = (
                  <button
                    key={n}
                    type="button"
                    data-block-value={JSON.stringify(unit)}
                    {...(isTaken ? { 'data-block-unavailable': '' } : {})}
                    {...(chosen ? { 'data-block-chosen': '' } : {})}
                    {...(refused ? { 'data-block-rejected': '' } : {})}
                    aria-pressed={!!chosen}
                    aria-disabled={disabled}
                    aria-label={`Reihe ${r}, Platz ${n}, ${state}`}
                    onClick={() => toggle(r, n)}
                    className={`flex h-11 min-w-11 items-center justify-center rounded-md border text-sm ${cls} ${refused ? 'ring-2 ring-destructive' : ''}`}
                  >
                    {isTaken ? '✕' : n}
                  </button>
                );
                const extras = cats.slice(1).map((c) => {
                  const ex = { reihe: r, platznummer: n, preiskategorie: c };
                  const isChosen = chosen?.preiskategorie === c;
                  const exTaken = isTaken;
                  return (
                    <button
                      key={`${n}-${c}`}
                      type="button"
                      tabIndex={-1}
                      data-block-value={JSON.stringify(ex)}
                      {...(exTaken ? { 'data-block-unavailable': '' } : {})}
                      {...(isChosen ? { 'data-block-chosen': '' } : {})}
                      {...(rejected.some((x) => same(x.value, r, n) && x.value.preiskategorie === c) ? { 'data-block-rejected': '' } : {})}
                      aria-pressed={isChosen}
                      aria-label={`Reihe ${r}, Platz ${n}, ${catLabel(c)}`}
                      disabled={disabled && !isChosen}
                      onClick={() => {
                        if (exTaken || locked) return;
                        if (chosen) setCat(r, n, c);
                        else if (!limitReached) onChange([...value, ex]);
                      }}
                      className="sr-only"
                    />
                  );
                });
                return [main, ...extras];
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="inline-block h-4 w-4 rounded border border-border bg-background" /> frei</span>
        <span className="flex items-center gap-1"><span className="inline-block h-4 w-4 rounded border border-primary bg-primary" /> gewählt</span>
        <span className="flex items-center gap-1"><span className="inline-block h-4 w-4 rounded border border-border bg-muted" /> ✕ belegt</span>
      </div>

      {rejected.length > 0 && (
        <ul className="space-y-1 text-sm text-destructive" role="alert">
          {rejected.map((x, i) => (
            <li key={i}>{x.reason}</li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {value.length} von {max ?? '∞'} Plätzen gewählt
        </p>
        {value.map((u) => (
          <div key={`${u.reihe}-${u.platznummer}`} className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
            <span className="min-w-28 text-sm font-medium">Reihe {u.reihe}, Platz {u.platznummer}</span>
            <div className="flex gap-1">
              {cats.map((c) => (
                <Button
                  key={c}
                  type="button"
                  size="sm"
                  variant={u.preiskategorie === c ? 'default' : 'outline'}
                  aria-pressed={u.preiskategorie === c}
                  disabled={locked}
                  className="min-h-11 min-w-11"
                  onClick={() => setCat(u.reihe, u.platznummer, c)}
                >
                  {catLabel(c)} ({price(c)} €)
                </Button>
              ))}
            </div>
          </div>
        ))}
        <p className="text-base font-semibold">Gesamtpreis: {total} €</p>
      </div>
    </div>
  );
}
