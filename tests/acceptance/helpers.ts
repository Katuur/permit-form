/**
 * Shared fixtures and assertion builders for the acceptance tests.
 *
 * The acceptance tests are the specification for src/rules (RULES-CONTRACT.md).
 * They were written blind, from research/requirements-matrix.md,
 * docs/RULES-CONTRACT.md and the types in src/rules/contract.ts only.
 *
 * Tagging convention (checked by coverage.test.ts): every test name carries
 * `[+ROW]` when it asserts that matrix row ROW fires, and `[-ROW]` when it
 * asserts that ROW does not fire. A test may carry several tags.
 *
 * Rules the assertions follow (RULES-CONTRACT.md §15): ids, `when`, `permit`,
 * `department`, `status`, `gate`, `blocks`, `role`, flags, amounts. Never
 * array order, never free text beyond non-emptiness.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { decodeParcels, toRulesParcel, type ParcelsFile, type ParcelTable } from '../../src/data/parcels';
import {
  evaluate,
  outputsForRow,
  type Answers,
  type DepartmentId,
  type DocumentId,
  type DocumentItem,
  type DocumentWhen,
  type Evaluation,
  type FeeId,
  type FeeItem,
  type NextStepId,
  type NextStepItem,
  type Parcel,
  type PermitId,
  type PermitItem,
  type PermitType,
  type PrerequisiteId,
  type PrerequisiteItem,
  type QuestionField,
  type Traceable,
  type WarningId,
  type WarningItem,
} from '../../src/rules/contract';

export const ROOT = join(__dirname, '..', '..');

// ---------------------------------------------------------------- fixtures

/**
 * A clean single-family lot: RS5, built 2005 (not pre-1990), in no DPA, not
 * heritage, not strata, dpa_codes/nesting_buffer unknown as in today's data.
 */
export function parcel(over: Partial<Parcel> = {}): Parcel {
  return {
    row: 0,
    civic_address: '100 Test Street',
    unit: null,
    address_label: '100 Test Street',
    pid: '000-000-001',
    folio: '00-0000',
    legal_description: 'LOT 1 PLAN TEST',
    postal_code: 'V7V 0A0',
    zone: 'RS5',
    zoning_class: 'Single Family Residential',
    zone_bylaw_url: null,
    lot_area_m2: 700,
    year_built: 2005,
    ocp_designation: 'Detached Residential',
    actual_use: 'Single family dwelling',
    neighbourhood: 'Ambleside - Inglewood',
    is_strata_unit: false,
    wildfire_dpa: false,
    foreshore_dpa: false,
    heritage_status: 'none',
    heritage_status_raw: null,
    nesting_buffer: null,
    watercourse: null,
    dpa_codes: null,
    elevation_m: null,
    data_as_of: '2026-12-06',
    ...over,
  };
}

/** The clean lot. */
export const P = parcel();
/** Same lot, house built 1989 (pre-1990). */
export const P1989 = parcel({ year_built: 1989 });
/** Same lot, house built 1990 (not pre-1990). */
export const P1990 = parcel({ year_built: 1990 });
/** Same lot, year built unknown. */
export const PNOYEAR = parcel({ year_built: null });
export const PWILDFIRE = parcel({ wildfire_dpa: true, zone: 'RS3' });
export const PFORESHORE = parcel({ foreshore_dpa: true, zone: 'RS4' });
export const PHERITAGE = parcel({ heritage_status: 'register', heritage_status_raw: 'Registered', year_built: 1925 });
export const PSTRATA = parcel({ is_strata_unit: true, unit: '201', address_label: '201-100 Test Street', zone: 'RM2', year_built: 2001 });
export const PCOMMERCIAL = parcel({ zone: 'C1', zoning_class: 'Commercial', actual_use: 'Stores & service-commercial', year_built: 2005 });
export const PMF = parcel({ zone: 'RM1', zoning_class: 'Multi Family Residential', actual_use: 'Mf - apartment block', year_built: 2005 });

/** Common answer sets. */
export const SFD_NEW: Answers = { permit: 'BP', building_type: 'sfd', work: 'new', construction_value: 900_000, applicant_role: 'owner' };
export const SFD_ADD: Answers = { permit: 'BP', building_type: 'sfd', work: 'addition', construction_value: 200_000, applicant_role: 'owner' };
export const SFD_INT: Answers = { permit: 'BP', building_type: 'sfd', work: 'alteration_interior', construction_value: 80_000, applicant_role: 'owner' };
export const COM_NEW3: Answers = { permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3, construction_value: 4_000_000, applicant_role: 'owner' };
export const COM_TI9: Answers = { permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', code_part: 9, construction_value: 100_000, applicant_role: 'owner' };
export const MF_NEW3: Answers = { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, construction_value: 12_000_000, new_dwelling_units: 40, applicant_role: 'owner' };

// ---------------------------------------------------------------- real parcels

let table: ParcelTable | null = null;

/** A real parcel from the 2026-12-06 snapshot, by row, guarded by its address label. */
export function realParcel(row: number, addressLabel: string): Parcel {
  if (!table) {
    const file = JSON.parse(readFileSync(join(ROOT, 'public/data/parcels.json'), 'utf8')) as ParcelsFile;
    table = decodeParcels(file);
  }
  const p = toRulesParcel(table.get(row), table.dataAsOf);
  if (p.address_label !== addressLabel) {
    throw new Error(`snapshot changed: row ${row} is ${p.address_label}, expected ${addressLabel}`);
  }
  return p;
}

// ---------------------------------------------------------------- lookups

export const ev = (p: Parcel | null, a: Answers): Evaluation => evaluate(p, a);

export const doc = (e: Evaluation, id: DocumentId): DocumentItem | undefined => e.documents.find((d) => d.id === id);
export const pre = (e: Evaluation, id: PrerequisiteId): PrerequisiteItem | undefined => e.prerequisites.find((d) => d.id === id);
export const fee = (e: Evaluation, id: FeeId): FeeItem | undefined => e.fees.find((d) => d.id === id);
export const feesOf = (e: Evaluation, id: FeeId): FeeItem[] => e.fees.filter((d) => d.id === id);
export const warn = (e: Evaluation, id: WarningId): WarningItem | undefined => e.warnings.find((d) => d.id === id);
export const next = (e: Evaluation, id: NextStepId): NextStepItem | undefined => e.nextSteps.find((d) => d.id === id);
export const permit = (e: Evaluation, id: PermitId): PermitItem | undefined => e.permits.find((d) => d.id === id);
export const docIds = (e: Evaluation): string[] => e.documents.map((d) => d.id);

/** Non-question outputs citing the row (questions cite rows too, but are not "output" of a requirement). */
export function rowOutputs(e: Evaluation, rowId: string) {
  return outputsForRow(e, rowId).filter((o) => o.kind !== 'question');
}

// ---------------------------------------------------------------- assertions

export type Check = (e: Evaluation) => void;

/** Evaluate and run every check; returns the evaluation for extra assertions. */
export function expectEv(p: Parcel | null, a: Answers, ...checks: Check[]): Evaluation {
  const e = evaluate(p, a);
  for (const c of checks) c(e);
  return e;
}

export type FlagSpec =
  | boolean
  | {
      /** Exact set of question ids. */
      q?: string[];
      /** Exact set of unsure answer fields. */
      unsure?: string[];
      /** Question ids that must be included. */
      qIncl?: string[];
      /** Unsure fields that must be included. */
      unsureIncl?: string[];
    };

const sorted = (xs: readonly string[]) => [...xs].sort();

export function expectFlag(item: Traceable, f: FlagSpec, label: string): void {
  if (f === false) {
    expect(item.staffToConfirm, `${label}: staffToConfirm`).toBe(false);
    expect(item.questionIds, `${label}: questionIds`).toEqual([]);
    expect(item.unsureAnswers, `${label}: unsureAnswers`).toEqual([]);
    return;
  }
  expect(item.staffToConfirm, `${label}: staffToConfirm`).toBe(true);
  if (f === true) return;
  if (f.q) expect(sorted(item.questionIds), `${label}: questionIds`).toEqual(sorted(f.q));
  if (f.unsure) expect(sorted(item.unsureAnswers as string[]), `${label}: unsureAnswers`).toEqual(sorted(f.unsure));
  for (const q of f.qIncl ?? []) expect(item.questionIds, `${label}: questionIds ⊇ ${q}`).toContain(q);
  for (const u of f.unsureIncl ?? []) expect(item.unsureAnswers as string[], `${label}: unsureAnswers ⊇ ${u}`).toContain(u);
}

interface Common {
  flag?: FlagSpec;
  /** Row ids that must be in rowIds. */
  rows?: string[];
  /** Row ids that must not be in rowIds. */
  notRows?: string[];
}

function common(item: Traceable, spec: Common, label: string, needSources: boolean): void {
  expect(item.rowIds.length, `${label}: rowIds non-empty`).toBeGreaterThan(0);
  if (needSources) expect(item.sourceRefs.length, `${label}: sourceRefs non-empty`).toBeGreaterThan(0);
  for (const r of spec.rows ?? []) expect(item.rowIds, `${label}: rowIds ⊇ ${r}`).toContain(r);
  for (const r of spec.notRows ?? []) expect(item.rowIds, `${label}: rowIds ∌ ${r}`).not.toContain(r);
  if (spec.flag !== undefined) expectFlag(item, spec.flag, label);
}

export interface DocSpec extends Common {
  when?: DocumentWhen;
  permit?: PermitType;
  department?: DepartmentId;
}
export function hasDoc(id: DocumentId, spec: DocSpec = {}): Check {
  return (e) => {
    const d = doc(e, id);
    expect(d, `document ${id} expected; got [${docIds(e).join(', ')}]`).toBeDefined();
    if (!d) return;
    expect(d.name.trim().length, `${id}: name`).toBeGreaterThan(0);
    expect(d.why.trim().length, `${id}: why`).toBeGreaterThan(0);
    if (spec.when) expect(d.when, `${id}: when`).toBe(spec.when);
    if (spec.permit) expect(d.permit, `${id}: permit`).toBe(spec.permit);
    if (spec.department) expect(d.department, `${id}: department`).toBe(spec.department);
    common(d, spec, `document ${id}`, true);
  };
}
export const noDoc = (id: DocumentId): Check => (e) => expect(doc(e, id), `document ${id} not expected`).toBeUndefined();

export interface PreSpec extends Common {
  status?: 'required' | 'obtained';
  gate?: PrerequisiteItem['gate'];
  blocks?: PermitType[];
  department?: DepartmentId;
}
export function hasPre(id: PrerequisiteId, spec: PreSpec = {}): Check {
  return (e) => {
    const d = pre(e, id);
    expect(d, `prerequisite ${id} expected; got [${e.prerequisites.map((x) => x.id).join(', ')}]`).toBeDefined();
    if (!d) return;
    expect(d.name.trim().length).toBeGreaterThan(0);
    if (spec.status) expect(d.status, `${id}: status`).toBe(spec.status);
    if (spec.gate) expect(d.gate, `${id}: gate`).toBe(spec.gate);
    if (spec.blocks) expect(sorted(d.blocks), `${id}: blocks`).toEqual(sorted(spec.blocks));
    if (spec.department) expect(d.department, `${id}: department`).toBe(spec.department);
    common(d, spec, `prerequisite ${id}`, true);
  };
}
export const noPre = (id: PrerequisiteId): Check => (e) => expect(pre(e, id), `prerequisite ${id} not expected`).toBeUndefined();

export interface FeeSpec extends Common {
  /** Exact amount (to the cent) or null. */
  amount?: number | null;
  kind?: FeeItem['kind'];
  payable?: FeeItem['payable'];
  inputs?: Record<string, number | string | boolean | null>;
}
export function hasFee(id: FeeId, spec: FeeSpec = {}): Check {
  return (e) => {
    const all = feesOf(e, id);
    expect(all.length, `fee ${id} expected once; got [${e.fees.map((x) => x.id).join(', ')}]`).toBe(1);
    const f = all[0];
    if (!f) return;
    expect(f.estimate).toBe(true);
    if (spec.amount !== undefined) {
      if (spec.amount === null) {
        expect(f.amount, `${id}: amount`).toBeNull();
        expect(typeof f.reason === 'string' && f.reason.trim().length > 0, `${id}: reason when amount null`).toBe(true);
      } else {
        expect(f.amount, `${id}: amount`).not.toBeNull();
        expect(f.amount ?? NaN, `${id}: amount`).toBeCloseTo(spec.amount, 2);
        expect(f.reason, `${id}: reason`).toBeNull();
      }
    }
    if (spec.kind) expect(f.kind, `${id}: kind`).toBe(spec.kind);
    if (spec.payable) expect(f.payable, `${id}: payable`).toBe(spec.payable);
    for (const [k, v] of Object.entries(spec.inputs ?? {})) expect(f.inputs[k], `${id}: inputs.${k}`).toEqual(v);
    common(f, spec, `fee ${id}`, true);
  };
}
export const noFee = (id: FeeId): Check => (e) => expect(feesOf(e, id), `fee ${id} not expected`).toEqual([]);

export interface WarnSpec extends Common {
  severity?: WarningItem['severity'];
}
export function hasWarn(id: WarningId, spec: WarnSpec = {}): Check {
  return (e) => {
    const w = warn(e, id);
    expect(w, `warning ${id} expected; got [${e.warnings.map((x) => x.id).join(', ')}]`).toBeDefined();
    if (!w) return;
    expect(w.message.trim().length).toBeGreaterThan(0);
    if (spec.severity) expect(w.severity, `${id}: severity`).toBe(spec.severity);
    common(w, spec, `warning ${id}`, false);
  };
}
export const noWarn = (id: WarningId): Check => (e) => expect(warn(e, id), `warning ${id} not expected`).toBeUndefined();

export interface NextSpec extends Common {
  when?: NextStepItem['when'];
}
export function hasNext(id: NextStepId, spec: NextSpec = {}): Check {
  return (e) => {
    const n = next(e, id);
    expect(n, `next step ${id} expected; got [${e.nextSteps.map((x) => x.id).join(', ')}]`).toBeDefined();
    if (!n) return;
    expect(n.text.trim().length).toBeGreaterThan(0);
    if (spec.when) expect(n.when, `${id}: when`).toBe(spec.when);
    common(n, spec, `next step ${id}`, false);
  };
}
export const noNext = (id: NextStepId): Check => (e) => expect(next(e, id), `next step ${id} not expected`).toBeUndefined();

export interface PermitSpec extends Common {
  role?: PermitItem['role'];
  issuer?: PermitItem['issuer'];
  department?: DepartmentId | null;
  url?: string;
}
export function hasPermit(id: PermitId, spec: PermitSpec = {}): Check {
  return (e) => {
    const p = permit(e, id);
    expect(p, `permit ${id} expected; got [${e.permits.map((x) => `${x.id}/${x.role}`).join(', ')}]`).toBeDefined();
    if (!p) return;
    expect(e.permits.filter((x) => x.id === id).length, `permit ${id} once`).toBe(1);
    if (spec.role) expect(p.role, `${id}: role`).toBe(spec.role);
    if (spec.issuer) expect(p.issuer, `${id}: issuer`).toBe(spec.issuer);
    if (spec.department !== undefined) expect(p.department, `${id}: department`).toBe(spec.department);
    if (spec.url) expect(p.url, `${id}: url`).toBe(spec.url);
    common(p, spec, `permit ${id}`, false);
  };
}
export const noPermit = (id: PermitId): Check => (e) => expect(permit(e, id), `permit ${id} not expected`).toBeUndefined();

/** The row produced at least one non-question output. */
export const fired = (rowId: string): Check => (e) =>
  expect(rowOutputs(e, rowId).length, `row ${rowId} expected to fire`).toBeGreaterThan(0);
/** No non-question output cites the row. */
export const silent = (rowId: string): Check => (e) =>
  expect(rowOutputs(e, rowId), `row ${rowId} expected silent`).toEqual([]);
/** No output at all (questions included) cites the row. */
export const absent = (rowId: string): Check => (e) =>
  expect(outputsForRow(e, rowId), `row ${rowId} expected to produce nothing`).toEqual([]);

export function asks(field: QuestionField, spec: { rows?: string[]; answered?: boolean } = {}): Check {
  return (e) => {
    const qs = e.questions.filter((q) => q.field === field);
    expect(qs.length, `question ${String(field)} expected once; got [${e.questions.map((q) => q.field).join(', ')}]`).toBe(1);
    const q = qs[0];
    if (!q) return;
    expect(q.prompt.trim().length).toBeGreaterThan(0);
    for (const r of spec.rows ?? []) expect(q.rowIds, `question ${String(field)}: rowIds ⊇ ${r}`).toContain(r);
    if (spec.answered !== undefined) expect(q.answered, `question ${String(field)}: answered`).toBe(spec.answered);
  };
}
export const notAsks = (field: QuestionField): Check => (e) =>
  expect(e.questions.map((q) => q.field), `question ${String(field)} not expected`).not.toContain(field);
/** No question cites the row. */
export const notAskedFor = (rowId: string): Check => (e) =>
  expect(e.questions.filter((q) => q.rowIds.includes(rowId)).map((q) => q.field), `no question for ${rowId}`).toEqual([]);
