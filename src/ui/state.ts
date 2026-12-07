/**
 * Draft state and the step from raw form values to the `Answers` the rules
 * engine reads. Pure apart from the localStorage helpers at the end.
 */
import type { Answers, Evaluation, Owner, Parcel, Person } from '../rules/contract';
import { PREREQUISITE_IDS, evaluate } from '../rules/contract';
import { sanitizeAnswers } from '../rules/sanitize';
import { contactNeeds } from './contacts';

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
  /** dataAsOf of the address list `rows` came from (rows are only valid for that snapshot). */
  dataAsOf: string | null;
}

/**
 * Draft format. Version 1 had the steps in the order Property, Applicant and
 * contacts, Project, Scope, Documents, Review; version 2 moved the contacts
 * after the scope (see STEPS).
 */
export const DRAFT_VERSION = 2;

/** Version-1 step index → current step index. */
export const V1_STEP_MAP: readonly number[] = [0, 3, 1, 2, 4, 5];

export interface Draft {
  version: typeof DRAFT_VERSION;
  /** Index into STEPS. */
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
    version: DRAFT_VERSION,
    step: 0,
    address: { query: '', label: null, rows: [], unitNote: null, manual: false, manualStreet: '', manualUnit: '', manualPostal: '', dataAsOf: null },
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
  'inspection_email', 'site_address', 'professionals',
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
  for (const k of ['applicant', 'designer', 'site_contact', 'contractor', 'tenant'] as const) {
    const p = cleanPerson(v[k] as Person | undefined);
    if (p) (a as Record<string, unknown>)[k] = p;
    else delete a[k];
  }
  for (const k of ['description', 'inspection_email', 'business_name', 'operation_type'] as const) {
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
  const pros: NonNullable<Answers['professionals']> = {};
  for (const [disc, p] of Object.entries(v.professionals ?? {})) {
    const c = cleanPerson(p);
    if (c) pros[disc as keyof typeof pros] = c;
  }
  if (Object.keys(pros).length) a.professionals = pros;
  else delete a.professionals;
  // A tenant applicant is the tenant; otherwise the optional tenant block (tenant improvements).
  if (v.applicant_role === 'tenant') {
    if (a.applicant) a.tenant = { ...a.applicant };
    else delete a.tenant;
  }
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
    // Contacts the permit and scope no longer ask for are left out too (they stay in the draft).
    const needs = contactNeeds(next, ev);
    if (!needs.designer.shown) delete next.designer;
    if (!needs.contractor.shown) delete next.contractor;
    else if (!needs.contractor.tradeLicence && next.contractor?.trade_licence) {
      const { trade_licence: _t, ...rest } = next.contractor;
      void _t;
      if (cleanPerson(rest)) next.contractor = rest;
      else delete next.contractor;
    }
    if (!needs.siteContact.shown) delete next.site_contact;
    if (!needs.inspectionEmail.shown) delete next.inspection_email;
    if (!needs.tenant.shown && next.applicant_role !== 'tenant') delete next.tenant;
    if (next.professionals) {
      const keep = new Set(needs.professionals.map((p) => p.discipline));
      const pr = Object.fromEntries(Object.entries(next.professionals).filter(([k]) => keep.has(k as never)));
      if (Object.keys(pr).length) next.professionals = pr;
      else delete next.professionals;
    }
    const same = JSON.stringify(next) === JSON.stringify(cur);
    cur = next;
    ev = evaluate(d.parcel, cur);
    if (same) break;
  }
  return { answers: cur, evaluation: ev };
}

// ------------------------------------------------------------------ storage

export const DRAFT_KEY = 'dwv-permit-form-draft-v1';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, dflt = ''): string => (typeof v === 'string' ? v : dflt);
const ints = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n) && n >= 0) : []);

/** A stored parcel is used only if it has the shape the rules read; otherwise it is dropped. */
function parcelOk(p: unknown): p is Parcel {
  if (!isObj(p)) return false;
  const nullable = (k: string, t: string) => p[k] === null || typeof p[k] === t;
  return (
    typeof p.address_label === 'string' &&
    typeof p.data_as_of === 'string' &&
    typeof p.row === 'number' &&
    typeof p.wildfire_dpa === 'boolean' &&
    typeof p.foreshore_dpa === 'boolean' &&
    typeof p.is_strata_unit === 'boolean' &&
    typeof p.heritage_status === 'string' &&
    nullable('year_built', 'number') &&
    nullable('lot_area_m2', 'number') &&
    nullable('zone', 'string') &&
    (p.dpa_codes === null || (Array.isArray(p.dpa_codes) && p.dpa_codes.every((c) => typeof c === 'string')))
  );
}

/**
 * Check a stored draft field by field (code review C2). Anything with the
 * wrong type falls back to the blank value, so a hand-edited or out-of-date
 * draft cannot stop the form from loading. Returns null for a draft that is
 * not a version-1 or version-2 object at all. A version-1 draft (the old
 * step order) is read with its step indexes mapped to the current order.
 */
export function normalizeDraft(raw: unknown): Draft | null {
  if (!isObj(raw) || (raw.version !== 1 && raw.version !== DRAFT_VERSION)) return null;
  // Version 1 stored step indexes in the old order: map them to the current one.
  const mapStep = (i: number): number => (raw.version === 1 ? (V1_STEP_MAP[i] ?? i) : i);
  const b = blankDraft();
  const a = isObj(raw.address) ? raw.address : {};
  const parcel = parcelOk(raw.parcel) ? raw.parcel : null;
  const address: AddressDraft = {
    query: str(a.query),
    label: typeof a.label === 'string' ? a.label : null,
    rows: ints(a.rows),
    unitNote: typeof a.unitNote === 'string' ? a.unitNote : null,
    manual: a.manual === true,
    manualStreet: str(a.manualStreet),
    manualUnit: str(a.manualUnit),
    manualPostal: str(a.manualPostal),
    dataAsOf: typeof a.dataAsOf === 'string' ? a.dataAsOf : (parcel?.data_as_of ?? null),
  };
  // A stored parcel that was dropped leaves the address to be chosen again.
  if (!parcel && raw.parcel !== null && raw.parcel !== undefined) {
    address.label = null;
    address.rows = [];
  }
  const { mydistrict_access_code: _pin, ...values } = sanitizeAnswers(raw.values);
  void _pin;
  const kinds: OwnerKind[] = ['person', 'company', 'strata'];
  const owners: OwnerDraft[] = Array.isArray(raw.owners)
    ? raw.owners.filter(isObj).map((o) => {
        const out: Record<string, unknown> = { kind: kinds.includes(o.kind as OwnerKind) ? o.kind : 'person', name: str(o.name) };
        for (const [k, v] of Object.entries(o)) if (k !== 'kind' && k !== 'name' && (typeof v === 'string' || typeof v === 'boolean')) out[k] = v;
        return out as unknown as OwnerDraft;
      })
    : [];
  const badNumbers: Draft['badNumbers'] = {};
  if (isObj(raw.badNumbers)) for (const [k, v] of Object.entries(raw.badNumbers)) if (typeof v === 'string') badNumbers[k] = v;
  const decl = isObj(raw.declaration) ? raw.declaration : {};
  const last = V1_STEP_MAP.length - 1;
  const step = Number.isInteger(raw.step) ? mapStep(Math.max(0, Math.min(last, raw.step as number))) : 0;
  return {
    version: DRAFT_VERSION,
    step,
    address,
    parcel,
    values,
    owners: owners.length ? owners : b.owners,
    badNumbers,
    declaration: { truthful: decl.truthful === true, signature: str(decl.signature) },
    attempted: ints(raw.attempted).filter((i) => i <= last).map(mapStep),
    showSources: raw.showSources === true,
  };
}

export function loadDraft(storage: Pick<Storage, 'getItem'> | null): Draft {
  try {
    const raw = storage?.getItem(DRAFT_KEY);
    if (raw) return normalizeDraft(JSON.parse(raw)) ?? blankDraft();
  } catch {
    // A broken draft is ignored; the form starts blank.
  }
  return blankDraft();
}

export function saveDraft(storage: Pick<Storage, 'setItem'> | null, d: Draft): boolean {
  try {
    // The form no longer asks for the MyDistrict access code (code review C8); never store one.
    const { mydistrict_access_code: _pin, ...values } = d.values;
    void _pin;
    storage?.setItem(DRAFT_KEY, JSON.stringify({ ...d, values }));
    return true;
  } catch {
    return false;
  }
}
