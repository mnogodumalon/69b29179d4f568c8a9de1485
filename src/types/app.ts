// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Notiz {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    inhalt?: string;
    kategorie?: LookupValue;
    prioritaet?: LookupValue;
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    anhaenge?: string;
    erledigt?: boolean;
  };
}

export const APP_IDS = {
  NOTIZ: '69b291658b4290c6636e797a',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  notiz: {
    kategorie: [{ key: "privat", label: "Privat" }, { key: "arbeit", label: "Arbeit" }, { key: "ideen", label: "Ideen" }, { key: "aufgaben", label: "Aufgaben" }, { key: "einkauf", label: "Einkauf" }, { key: "sonstiges", label: "Sonstiges" }],
    prioritaet: [{ key: "niedrig", label: "Niedrig" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'notiz': {
    'titel': 'string/text',
    'inhalt': 'string/textarea',
    'kategorie': 'lookup/select',
    'prioritaet': 'lookup/radio',
    'datum': 'date/date',
    'anhaenge': 'file',
    'erledigt': 'bool',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateNotiz = StripLookup<Notiz['fields']>;