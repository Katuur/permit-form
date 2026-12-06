/**
 * Draft state and the step from raw form values to the `Answers` the rules
 * engine reads. Pure apart from the localStorage helpers at the end.
 */
import type { Answers, Evaluation, Owner, Parcel, Person, QuestionField } from '../rules/contract';
import { PREREQUISITE_IDS, evaluate } from '../rules/contract';

export type OwnerKind = 'person' | 'company' | 'strata';

export interface OwnerDraft extends Owner {
  kind: OwnerKind;
}

export interface AddressDraft {
  /** Text in the search box. */
  query: string;
  /** Label of the chosen address match, when one was chosen. */
  label: string | null;
  /** Parcel rows for the chosen address (more than one = ask which parcel). */
  rows: number[];
  /** Note shown when a typed unit was not found at the address. */
  unitNote: string | null;
  /** Applicant said the address could not be found. */
  manual: boolean;
  manualStreet: string;
  manualUnit: string;
  manualPostal: string;
}

export interface Draft {
  version: 1;
  step: number;
  address: AddressDraft;
  parcel: Parcel | null;
  /** Everything typed so far, including answers that no longer apply (kept so they come back if the applicant changes their mind). */
  values: Answers;
  owners: OwnerDraft[];
  /** Raw text of number inputs that could not be read as numbers. */
  badNumbers: Partial<Record<string, string>>;
  declaration: { truthful: boolean; signature: string };
  /** Steps on which the applicant pressed Continue (errors are shown only there). */
  attempted: number[];
  showSources: boolean;
}

export function blankDraft(): Draft {
  return {
    version: 1,
    step: 0,
    address: { query: '', label: null, rows: [], unitNote: null, manual: false, manualStreet: '', manualUnit: '', manualPostal: '' },
    parcel: null,
    values: {},
    owners: [{ kind: 'person', name: '' }],
    badNumbers: {},
    declaration: { truthful: false, signature: '' },
    attempted: [],
    showSources: false,
  };
}

/** Fields that are always part of the application (never follow-up questions). */
export const CORE_FIELDS: readonly (keyof Answers)[] = [
  'permit', 'applicant_role', 'applicant', 'owners', 'description', 'tenant', 'designer', 'contractor', 'site_contact',
  'inspection_email', 'mydistrict_access_code', 'site_address',
];

function cleanPerson<T extends Person>(p: T | undefined): T | undefined {
  if (!p) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === 'string') {
      const t = v.trim();
      if (t) out[k] = t;
    } else if (v !== undefined && v !== false) out[k] = v;
  }
  const hasText = Object.values(out).some((v) => typeof v === 'string');
  return hasText ? (out as T) : undefined;
}

export function manualAddressText(a: AddressDraft): string {
  return [a.manualUnit.trim() ? `Unit ${a.manualUnit.trim()}` : '', a.manualStreet.trim(), a.manualPostal.trim().toUpperCase()]
    .filter(Boolean)
    .join(', ');
}

export interface Compiled {
  answers: Answers;
  evaluation: Evaluation;
}

/**
 * Build the Answers for evaluate() from the draft. Follow-up answers are kept
 * only while evaluate() still asks the question; removing a stale answer can
 * remove further questions, so this repeats until nothing changes.
 */
export function compile(d: Draft): Compiled {
  const v = d.values;
  const a: Answers = { ...v };
  for (const k of ['applicant', 'designer', 'site_contact', 'contractor'] as const) {
    const p = cleanPerson(v[k] as Person | undefined);
    if (p) (a as Record<string, unknown>)[k] = p;
    else delete a[k];
  }
  for (const k of ['description', 'inspection_email', 'mydistrict_access_code', 'business_name', 'operation_type'] as const) {
    const s = v[k];
    if (typeof s === 'string' && s.trim()) a[k] = s.trim();
    else delete a[k];
  }
  const owners = d.owners
    .map(({ kind, ...o }) => cleanPerson<Owner>({ ...o, ...(kind === 'company' ? { signing_officer: true } : {}) }))
    .filter((o): o is Owner => o !== undefined);
  if (owners.length) a.owners = owners;
  else delete a.owners;
  const named = d.owners.filter((o) => o.name.trim());
  a.owner_is_corporation = named.some((o) => o.kind === 'company') ? 'yes' : 'no';
  a.owner_is_strata_corporation = named.some((o) => o.kind === 'strata') ? 'yes' : 'no';
  if (v.applicant_role === 'tenant' && a.applicant) a.tenant = { ...a.applicant };
  else delete a.tenant;
  if (d.parcel === null && d.address.manual) {
    const t = manualAddressText(d.address);
    if (t) a.site_address = t;
    else delete a.site_address;
  } else delete a.site_address;

  let cur = a;
  let ev = evaluate(d.parcel, cur);
  for (let i = 0; i < 12; i++) {
    const asked = new Set<string>(ev.questions.map((q) => q.field));
    const next: Answers = {};
    for (const [k, val] of Object.entries(cur)) {
      if (val === undefined) continue;
      if ((CORE_FIELDS as readonly string[]).includes(k) || asked.has(k)) (next as Record<string, unknown>)[k] = val;
    }
    // Multi-selects count as answered once shown (an empty list means "none").
    for (const f of ['registered_professionals', 'approvals_in_hand'] as const) {
      if (asked.has(f) && next[f] === undefined) (next as Record<string, unknown>)[f] = [];
    }
    if (next.approvals_in_hand) {
      const emitted = new Set(ev.prerequisites.filter((p) => p.gate !== 'beforeWork').map((p) => p.id));
      next.approvals_in_hand = next.approvals_in_hand.filter((id) => emitted.has(id) && PREREQUISITE_IDS.includes(id));
    }
    const same = JSON.stringify(next) === JSON.stringify(cur);
    cur = next;
    ev = evaluate(d.parcel, cur);
    if (same) break;
  }
  return { answers: cur, evaluation: ev };
}

/** Questions evaluate() asks that belong on the given step, in display order. */
export function askedFields(ev: Evaluation): Set<QuestionField> {
  return new Set(ev.questions.map((q) => q.field));
}

// ------------------------------------------------------------------ storage

export const DRAFT_KEY = 'dwv-permit-form-draft-v1';

export function loadDraft(storage: Pick<Storage, 'getItem'> | null): Draft {
  try {
    const raw = storage?.getItem(DRAFT_KEY);
    if (raw) {
      const d = JSON.parse(raw) as Draft;
      if (d && d.version === 1) return { ...blankDraft(), ...d };
    }
  } catch {
    // A broken draft is ignored; the form starts blank.
  }
  return blankDraft();
}

export function saveDraft(storage: Pick<Storage, 'setItem'> | null, d: Draft): boolean {
  try {
    // The MyDistrict access code works like a PIN: never stored in the draft.
    const { mydistrict_access_code: _pin, ...values } = d.values;
    storage?.setItem(DRAFT_KEY, JSON.stringify({ ...d, values }));
    return true;
  } catch {
    return false;
  }
}
