/**
 * Values the form pre-fills from the District records (workflow audit C1, C6,
 * M5–M7, M13). Pure.
 *
 * A suggestion is never applied silently:
 *  - `high`: used as the answer while the applicant has not answered, shown as
 *    "From District records — Change";
 *  - `medium`: shown with "Yes, that's right" / "No, change it"; it becomes the
 *    answer only when the applicant confirms.
 * The draft keeps only what the applicant did; the record values are worked
 * out again from the parcel on every render, so a changed address never
 * leaves a stale pre-fill behind.
 */
import type { Answers, BuildingType, Parcel, QuestionField, RecordSource } from '../rules/contract';
import { type Derived, deriveFromParcel, recordType, tradeWhereOptions } from '../rules/derive';
import {
  BUILDING_TYPE_LABELS,
  DEMOLITION_STRUCTURE_LABELS,
  EXISTING_LABELS,
  OCCUPANCY_LABELS,
  TRADE_WHERE_LABELS,
} from './labels';

export interface Suggestion {
  field: QuestionField;
  value: string | number | string[];
  confidence: 'high' | 'medium';
  /** Where it comes from, e.g. 'BC Assessment use: “Single family dwelling”'. */
  reason: string;
  /** The value in words. */
  label: string;
  /** 'answers': suggested from the applicant's own answers, not the District records (not listed as a record value). */
  origin?: 'answers';
}

export type Suggestions = Partial<Record<QuestionField, Suggestion>>;

/** Uses Vancouver Coastal Health regulates (BP-MFC-038: food, recreational, personal service, daycare). */
const VCH_USE = /(?<![a-z])(caf[eé]s?|coffee|restaurants?|food|bakery|bar|pub|deli|bistro|kitchen|catering|daycare|child ?care|salon|spa|nails?|barber|tattoo|esthetics?|pool)(?![a-z])/i;

const isTrade = (p: Answers['permit']) => p === 'EL' || p === 'MECH' || p === 'SPR';

export function suggestionsFor(d: Derived, v: Answers): Suggestions {
  const out: Suggestions = {};
  const add = (s: Suggestion) => (out[s.field] = s);
  const asOf = d.reason ?? 'District records';
  if (d.existing !== null) {
    add({ field: 'existing_building', value: d.existing, confidence: 'high', reason: asOf, label: EXISTING_LABELS[d.existing] });
  }
  const recType = recordType(d);
  if (recType && v.permit !== 'DEMO') {
    add({ field: 'building_type', value: recType, confidence: d.confidence === 'high' ? 'high' : 'medium', reason: asOf, label: BUILDING_TYPE_LABELS[recType] });
  }
  const existing = v.existing_building ?? d.existing;
  // M14: also when a building permit demolishes the existing building first.
  const demolishing = v.permit === 'DEMO' || (v.permit === 'BP' && v.demolish_existing === 'yes');
  if (demolishing && d.demolitionStructureHint && existing !== 'none') {
    const conf = d.existing === 'outbuilding_only' || d.confidence === 'high' ? 'high' : d.confidence === 'medium' ? 'medium' : null;
    if (conf) add({ field: 'demolition_structure', value: d.demolitionStructureHint, confidence: conf, reason: asOf, label: DEMOLITION_STRUCTURE_LABELS[d.demolitionStructureHint] });
  }
  const type: BuildingType | undefined = v.building_type ?? recType ?? undefined;
  // M6: an electrical permit asks whether the house has a suite; the record says so for 1,349 houses.
  if (v.permit === 'EL' && d.hasSuite !== null && (type === 'sfd' || type === 'duplex')) {
    add({ field: 'includes_secondary_suite', value: d.hasSuite ? 'yes' : 'no', confidence: 'medium', reason: asOf, label: d.hasSuite ? 'Yes' : 'No' });
  }
  // m12: "will the house be demolished?" is the applicant's plan, not a District record, so it is not pre-filled.
  // M13: code part and occupancy hints for multi-family buildings.
  if (v.permit === 'BP' && d.codePartHint !== null && (v.building_type ?? recType) === recType && recType !== null && recType !== 'sfd' && recType !== 'duplex') {
    add({ field: 'code_part', value: d.codePartHint, confidence: 'medium', reason: asOf, label: `Part ${d.codePartHint}` });
  }
  if (v.permit === 'BP' && d.occupancyHint && !d.mixedUse && (v.building_type ?? recType) === recType && v.work !== 'tenant_improvement') {
    add({ field: 'occupancy_classes', value: d.occupancyHint, confidence: 'medium', reason: asOf, label: d.occupancyHint.map((c) => OCCUPANCY_LABELS[c]).join('; ') });
  }
  // Walkthrough 2, n12: a food, personal-service, pool or daycare business is very likely regulated by
  // Vancouver Coastal Health, so "Yes" is suggested for the applicant to confirm (BP-MFC-038 lists these uses).
  const op = `${v.operation_type ?? ''} ${v.business_name ?? ''}`;
  if (v.permit === 'BP' && VCH_USE.test(op)) {
    add({ field: 'vch_regulated_use', value: 'yes', confidence: 'medium', reason: `you described the business as “${(v.operation_type || v.business_name || '').trim()}”`, label: 'Yes', origin: 'answers' });
  }
  // Table D: on a vacant lot a plumbing or sprinkler permit can only be for a new building.
  if (isTrade(v.permit)) {
    const opts = tradeWhereOptions(v.permit, existing);
    if (opts.length === 1) add({ field: 'trade_where', value: opts[0]!, confidence: 'high', reason: 'District records show no building on the lot', label: TRADE_WHERE_LABELS[opts[0]!] });
  }
  return out;
}

export function suggestions(parcel: Parcel | null, v: Answers): Suggestions {
  if (!parcel) return {};
  const out = suggestionsFor(deriveFromParcel(parcel), v);
  // Walkthrough 2, P4-1: the unit in the address the applicant picked.
  if (parcel.unit) out.unit_number = { field: 'unit_number', value: parcel.unit, confidence: 'high', reason: `the address ${parcel.address_label}`, label: parcel.unit };
  return out;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Apply the high-confidence suggestions the applicant has not answered (into a copy). */
export function applyHigh(v: Answers, s: Suggestions): Answers {
  const out = { ...v } as Record<string, unknown>;
  for (const sug of Object.values(s)) {
    if (sug && sug.confidence === 'high' && out[sug.field] === undefined) out[sug.field] = sug.value;
  }
  return out as Answers;
}

/** Provenance of the record values for the review and the package (m8). Only fields still in the application. */
export function recordSources(answers: Answers, values: Answers, s: Suggestions): RecordSource[] {
  const out: RecordSource[] = [];
  const a = answers as Record<string, unknown>;
  const typed = values as Record<string, unknown>;
  for (const sug of Object.values(s)) {
    if (!sug || sug.origin === 'answers') continue;
    const val = a[sug.field];
    if (val === undefined) continue;
    const str = (x: unknown) => (Array.isArray(x) ? x.join(', ') : String(x));
    const source: RecordSource['source'] = !same(val, sug.value) ? 'changed' : typed[sug.field] === undefined ? 'records' : 'confirmed';
    out.push({ field: sug.field, record: str(sug.value), value: str(val), source });
  }
  return out;
}

/** How the value of a field came about: from the records, confirmed, changed, or none. */
export function sourceOf(field: QuestionField, answers: Answers): RecordSource | undefined {
  return answers.record_sources?.find((r) => r.field === field);
}
