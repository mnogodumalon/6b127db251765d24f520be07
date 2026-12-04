/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "platz-reservieren": {
    "slug": "platz-reservieren",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "subject",
        "entity": "auffuehrungen",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "titel",
        "body": [
          "ort",
          "anzahl_plaetze",
          "preis_erwachsene",
          "preis_ermaessigt",
          "hinweis"
        ],
        "scopedByDoor": false
      },
      {
        "role": "count",
        "entity": "platzbelegungen",
        "per": "auffuehrung",
        "reads": [
          "auffuehrung",
          "platznummer",
          "belegung_status"
        ],
        "readsAlso": []
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "reservierungen",
        "fields": [
          {
            "key": "email",
            "required": false
          },
          {
            "key": "freunde",
            "required": false
          },
          {
            "key": "telefon",
            "required": false
          },
          {
            "key": "besucher_vorname",
            "required": true
          },
          {
            "key": "besucher_nachname",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": "reservierungscode",
        "linkRef": null,
        "shownRef": "auffuehrung",
        "derived": [
          {
            "field": "anzahl_erwachsene",
            "tree": {
              "kind": "count",
              "key": "preiskategorie",
              "value": "erwachsene"
            }
          },
          {
            "field": "anzahl_ermaessigt",
            "tree": {
              "kind": "count",
              "key": "preiskategorie",
              "value": "ermaessigt"
            }
          }
        ],
        "customBlocks": [
          {
            "id": "saalplan",
            "kind": "input",
            "binds": "platzbelegungen",
            "fields": [
              "reihe",
              "platznummer",
              "preiskategorie"
            ],
            "uses": [
              "platzbelegungen"
            ],
            "place": "after"
          }
        ]
      },
      {
        "role": "children",
        "entity": "platzbelegungen",
        "fields": [
          {
            "key": "reihe",
            "required": true,
            "stock": [
              "A",
              "B",
              "C",
              "D",
              "E",
              "F",
              "G",
              "H",
              "I",
              "J",
              "K",
              "L"
            ]
          },
          {
            "key": "platznummer",
            "required": true,
            "stock": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6",
              "7",
              "8",
              "9",
              "10",
              "11",
              "12"
            ]
          },
          {
            "key": "preiskategorie",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "ref": "reservierung",
        "subjectRef": "auffuehrung"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "auffuehrung",
        "source": "auffuehrungen"
      }
    ],
    "counters": [
      {
        "kind": "capacity",
        "stock": "anzahl_plaetze",
        "quantity": null,
        "waitlist": null,
        "mode": "count",
        "of": {
          "entity": "platzbelegungen",
          "per": "auffuehrung"
        },
        "free": {
          "statusField": "belegung_status",
          "freeKeys": [
            "freigegeben"
          ]
        }
      },
      {
        "kind": "unit",
        "of": "platzbelegungen",
        "per": "auffuehrung",
        "keys": [
          "platznummer"
        ],
        "statusField": "belegung_status",
        "freeKeys": [
          "freigegeben"
        ]
      }
    ],
    "previews": [
      {
        "field": "gesamtpreis",
        "tree": {
          "op": "add",
          "left": {
            "op": "mul",
            "left": {
              "kind": "field",
              "key": "anzahl_erwachsene"
            },
            "right": {
              "kind": "applookup",
              "ownKey": "auffuehrung",
              "lookupKey": "preis_erwachsene"
            }
          },
          "right": {
            "op": "mul",
            "left": {
              "kind": "field",
              "key": "anzahl_ermaessigt"
            },
            "right": {
              "kind": "applookup",
              "ownKey": "auffuehrung",
              "lookupKey": "preis_ermaessigt"
            }
          }
        }
      }
    ],
    "extras": [],
    "reads": {
      "auffuehrungen": [
        "preis_erwachsene",
        "preis_ermaessigt",
        "anzahl_plaetze"
      ]
    }
  }
};
