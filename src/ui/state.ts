/**
 * Draft state and the step from raw form values to the `Answers` the rules
 * engine reads. Pure apart from the localStorage helpers at the end.
 */
import type { Answers, Contractor, ElScope, Evaluation, MechScope, Owner, Parcel, Person } from '../rules/contract';
import { PREREQUISITE_IDS, evaluate } from '../rules/contract';
import { TRADE_WHERE, tradeWork } from '../rules/derive';
import { sanitizeAnswers } from '../rules/sanitize';
import { contactNeeds } from './contacts';
import { applyHigh, recordSources, suggestions } from './prefill';
import { workSummary } from './summary';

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
 * after the scope (see STEPS). Version 3 (workflow audit) keeps the step
 * order and changes values: the trade "Where is the work?" (`trade_where`)
 * replaces `work` on trade permits, the electrical and plumbing scope
 * multi-selects replace their yes/no questions, the typed description becomes
 * the notes under a generated summary, and `expanded` records which
 * "Change" / "My project isn't listed" controls are open (see migrateV2Values).
 * Version 4 (applicant walkthrough) adds "Me (the applicant)" for owner 1 and the
 * architect, which, like the contractor's, is the default when the role matches;
 * older drafts keep what was typed (see migrateV3Values).
 */
export const DRAFT_VERSION = 4;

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
  /**
   * Controls the applicant opened: a field key ("building_type") shows the
   * full radio list instead of the District-records card; "<field>:all" shows
   * the options hidden for this property ("My project isn't listed").
   */
  expanded: string[];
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
    expanded: [],
  };
}

/** Contractor fields that belong to one trade permit: the EC licence or TQ number, and the FSR (S46 J6). */
const TRADE_CONTACT_FIELDS = ['trade_licence', 'fsr_name', 'fsr_number', 'fsr_class'] as const;

/**
 * Applicant walkthrough 2, B-1: set the permit and, when it changes, clear the contractor's
 * permit-specific fields. An electrical contractor licence must not reappear as a plumber's TQ
 * number, and an FSR must not stay in the application with no field on screen. The contractor's
 * name, contact details and business licence stay, for the applicant to check on the contacts step.
 */
export function setPermit(d: Draft, permit: Answers['permit']): void {
  const before = d.values.permit;
  if (permit === undefined) delete d.values.permit;
  else d.values.permit = permit;
  if (before === permit || !d.values.contractor) return;
  const c = { ...d.values.contractor };
  for (const k of TRADE_CONTACT_FIELDS) delete c[k];
  d.values.contractor = c;
}

/** Fields that are always part of the application (never follow-up questions). */
export const CORE_FIELDS: readonly (keyof Answers)[] = [
  'permit', 'applicant_role', 'applicant', 'owners', 'description', 'tenant', 'designer', 'contractor', 'site_contact',
  'inspection_email', 'site_address', 'professionals', 'notes', 'existing_building', 'contractor_is_applicant', 'record_sources',
  'owner_is_applicant', 'designer_is_applicant', 'description_basis',
];

/** M3: "Me (the applicant)" is the default when the role matches; only an explicit "Someone else" (false) turns it off. */
export function ownerIsApplicant(v: Answers): boolean {
  return v.applicant_role === 'owner' && v.owner_is_applicant !== false;
}
export function contractorIsApplicant(v: Answers): boolean {
  return (v.applicant_role === 'contractor' || v.applicant_role === 'demolition_contractor') && v.contractor_is_applicant !== false;
}
export function designerIsApplicant(v: Answers): boolean {
  return v.applicant_role === 'architect_designer' && v.designer_is_applicant !== false;
}

const TRADES = ['EL', 'MECH', 'SPR'];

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
  /** The summary of work generated from the answers (C4); `answers.description` is this unless the applicant edited it. */
  generatedSummary: string;
}

/**
 * Build the Answers for evaluate() from the draft. Follow-up answers are kept
 * only while evaluate() still asks the question; removing a stale answer can
 * remove further questions, so this repeats until nothing changes.
 */
export function compile(d: Draft): Compiled {
  const sugg = suggestions(d.parcel, d.values);
  // High-confidence record values stand in for answers the applicant has not given (C1, C6).
  const v = applyHigh(d.values, sugg);
  const a: Answers = { ...v };
  const trade = TRADES.includes(v.permit ?? '');
  // Trade permits: "Where is the work?" is mapped onto `work`, so RENO and EL-011 keep working (C2).
  if (trade) {
    const w = tradeWork(v.trade_where);
    if (w) a.work = w;
    else delete a.work;
  } else delete a.trade_where;
  for (const k of ['applicant', 'designer', 'site_contact', 'contractor', 'tenant'] as const) {
    const p = cleanPerson(v[k] as Person | undefined);
    if (p) (a as Record<string, unknown>)[k] = p;
    else delete a[k];
  }
  for (const k of ['description', 'notes', 'inspection_email', 'business_name', 'operation_type', 'unit_number'] as const) {
    const s = v[k];
    if (typeof s === 'string' && s.trim()) a[k] = s.trim();
    else delete a[k];
  }
  // M3: an owner applying is owner 1 (their details are entered once, as the applicant).
  const ownerDrafts: OwnerDraft[] = ownerIsApplicant(v)
    ? [{ kind: 'person', ...(a.applicant ?? { name: '' }) }, ...d.owners.slice(1)]
    : d.owners;
  const owners = ownerDrafts
    .map(({ kind, ...o }) => cleanPerson<Owner>({ ...o, ...(kind === 'company' ? { signing_officer: true } : {}) }))
    .filter((o): o is Owner => o !== undefined);
  if (owners.length) a.owners = owners;
  else delete a.owners;
  const named = ownerDrafts.filter((o) => (o.name ?? '').trim());
  a.owner_is_corporation = named.some((o) => o.kind === 'company') ? 'yes' : 'no';
  a.owner_is_strata_corporation = named.some((o) => o.kind === 'strata') ? 'yes' : 'no';
  const pros: NonNullable<Answers['professionals']> = {};
  for (const [disc, p] of Object.entries(v.professionals ?? {})) {
    const c = cleanPerson(p);
    if (c) pros[disc as keyof typeof pros] = c;
  }
  if (Object.keys(pros).length) a.professionals = pros;
  else delete a.professionals;
  // A contractor applying for their own permit enters themselves once (M15); "Me" is the default (M3).
  if (contractorIsApplicant(v) && a.applicant) {
    const { name, company, address, postal_code, phone, cell, email } = a.applicant;
    a.contractor = cleanPerson({ ...(a.contractor ?? { name: '' }), name, company, address, postal_code, phone, cell, email });
    a.contractor_is_applicant = true;
  } else delete a.contractor_is_applicant;
  // M3: an architect or designer applying is the architect or designer.
  if (designerIsApplicant(v) && a.applicant) {
    a.designer = { ...a.applicant };
    a.designer_is_applicant = true;
  } else delete a.designer_is_applicant;
  if (ownerIsApplicant(v)) a.owner_is_applicant = true;
  else delete a.owner_is_applicant;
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
      if ((CORE_FIELDS as readonly string[]).includes(k) || asked.has(k) || (trade && (k === 'work' || k === 'trade_where'))) (next as Record<string, unknown>)[k] = val;
    }
    // Multi-selects count as answered once shown (an empty list means "none").
    for (const f of ['registered_professionals', 'approvals_in_hand', 'el_scope', 'mech_scope'] as const) {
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
    else if (next.contractor) {
      // Applicant walkthrough 2, B-1: only the contractor fields on screen go into the application. The
      // trade licence has a field only on trade permits; the FSR block only on an electrical permit.
      const { trade_licence, fsr_name, fsr_number, fsr_class, ...rest } = next.contractor;
      const kept: Contractor = {
        ...rest,
        ...(needs.contractor.tradeLicence && trade_licence ? { trade_licence } : {}),
        ...(next.permit === 'EL' ? { fsr_name, fsr_number, fsr_class } : {}),
      };
      const clean = cleanPerson(kept);
      if (clean) next.contractor = clean;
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
  // Not read by any rule: the generated summary (unless the applicant edited it) and where record values came from.
  const generated = workSummary(cur, d.parcel);
  if (!cur.description && generated) cur.description = generated;
  if (cur.description === generated) delete cur.description_basis;
  const sources = recordSources(cur, d.values, sugg);
  if (sources.length) cur.record_sources = sources;
  else delete cur.record_sources;
  return { answers: cur, evaluation: ev, generatedSummary: generated };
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
/**
 * Map the values of a version-1 or version-2 draft to version 3 (workflow
 * audit). Nothing the applicant typed is lost: the old answers stay in the
 * draft (they come back if the applicant changes their mind), and the new
 * fields are filled from them where the meaning is the same.
 */
export function migrateV2Values(values: Answers): Answers {
  const v: Answers = { ...values };
  // C4: the typed description becomes the notes; the summary is generated from the answers.
  if (typeof v.description === 'string' && v.description.trim() && v.notes === undefined) {
    v.notes = v.description;
    delete v.description;
  }
  const trade = TRADES.includes(v.permit ?? '');
  // C2: trade permits ask "Where is the work?" instead of the building-permit work list.
  if (trade && v.trade_where === undefined && v.work !== undefined) {
    v.trade_where = v.work === 'new' ? 'new_building' : 'existing_building';
  }
  // M10: the electrical yes/no answers become the scope multi-select (only what they say for sure).
  if (v.permit === 'EL' && v.el_scope === undefined) {
    const s: ElScope[] = [];
    if (v.is_heat_pump_only === 'yes') s.push('heat_pump');
    if (v.ev_charger === 'yes') s.push('ev_charger');
    if (v.el_new_or_relocated_service === 'yes') s.push('main_service');
    if (v.el_temporary_service === 'yes') s.push('temporary_service');
    // "Heat pump, generator, AC or EV" without saying which: left for the applicant to tick.
    if (s.length) v.el_scope = s;
  }
  // M8: the plumbing yes/no answers become the scope multi-select.
  if (v.permit === 'MECH' && v.mech_scope === undefined) {
    const s: MechScope[] = [];
    if (typeof v.mech?.fixtures === 'number') s.push('fixtures');
    if (typeof v.mech?.repipe_units === 'number') s.push('repipe');
    if (v.drainage_work === 'yes') s.push('drainage');
    if (v.hydronic_heating === 'yes') s.push('hydronic');
    if (v.geothermal === 'ground' || v.geothermal === 'ocean') s.push('geothermal');
    if (v.lawn_sprinkler_backflow === 'yes') s.push('lawn_sprinkler');
    if (v.grease_interceptor === 'yes') s.push('grease_interceptor');
    if (s.length) v.mech_scope = s;
  }
  return v;
}

/**
 * Map the values of a version-3 draft (or older, after migrateV2Values) to version 4 (applicant
 * walkthrough). "Me (the applicant)" is now the default for owner 1, the architect and the contractor
 * when the role matches; an older draft had "Someone else" and its typed details, so that is kept.
 * The yes/no home-warranty answer "Not sure" carries over to "Who will build the new home?".
 */
export function migrateV3Values(values: Answers): Answers {
  const v: Answers = { ...values };
  if (v.applicant_role === 'owner' && v.owner_is_applicant === undefined) v.owner_is_applicant = false;
  if (v.applicant_role === 'architect_designer' && v.designer_is_applicant === undefined) v.designer_is_applicant = false;
  if ((v.applicant_role === 'contractor' || v.applicant_role === 'demolition_contractor') && v.contractor_is_applicant === undefined) v.contractor_is_applicant = false;
  if (v.home_warranty_route === undefined && v.residential_hpa_applies === 'unknown') v.home_warranty_route = 'unknown';
  return v;
}

export function normalizeDraft(raw: unknown): Draft | null {
  if (!isObj(raw) || (raw.version !== 1 && raw.version !== 2 && raw.version !== 3 && raw.version !== DRAFT_VERSION)) return null;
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
  const { mydistrict_access_code: _pin, ...clean } = sanitizeAnswers(raw.values);
  void _pin;
  const values = raw.version === DRAFT_VERSION ? clean : migrateV3Values(raw.version === 3 ? clean : migrateV2Values(clean));
  if (typeof values.trade_where === 'string' && !(TRADE_WHERE as readonly string[]).includes(values.trade_where)) delete values.trade_where;
  if (values.existing_building !== undefined && !['none', 'principal', 'outbuilding_only'].includes(values.existing_building)) delete values.existing_building;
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
    expanded: Array.isArray(raw.expanded) ? raw.expanded.filter((x): x is string => typeof x === 'string') : [],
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
