// Auto-generated. Per-entity form-enhancements config for "Reservierungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["reservierungscode", "auffuehrung", {"row": ["besucher_vorname", "besucher_nachname"]}, "status", {"row": ["anzahl_erwachsene", "anzahl_ermaessigt"], "cols": "1fr 1fr"}, "gesamtpreis", {"row": ["reserviert_am", "bezahlt_am"], "cols": "1fr 1fr"}, {"row": ["email", "telefon"], "cols": "1fr 1fr"}, "freunde"],
  defaults: {
    'status': { kind: 'lookup', key: 'reserviert', label: 'Reserviert' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
