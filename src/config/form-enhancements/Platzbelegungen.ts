// Auto-generated. Per-entity form-enhancements config for "Platzbelegungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["reservierung", "auffuehrung", {"row": ["reihe", "platznummer"], "cols": "2fr 1fr"}, "preiskategorie", "belegung_status", "preis"],
  defaults: {
    'belegung_status': { kind: 'lookup', key: 'belegt', label: 'Belegt' },
    'preiskategorie': { kind: 'lookup', key: 'erwachsene', label: 'Erwachsene' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
