/**
 * Input hardening for `evaluate` and `buildPackage` (RULES-CONTRACT.md §2.2).
 *
 * `Answers` can come from a hand-edited or out-of-date localStorage draft, so
 * the engine must not trust the shape: `evaluate` "never throws for any
 * `Answers` object". This returns a copy in which
 *  - every value that should be a list is a list of known values (anything
 *    else is dropped; `registered_professionals` keeps only `DISCIPLINES`, so
 *    no `rp:<anything>` document id, and no zip directory, can be invented);
 *  - person, professionals and mechanical blocks are plain objects;
 *  - negative or non-finite numbers are treated as absent.
 */
import type { Answers } from './contract';
import { DISCIPLINES, OCCUPANCY_CLASSES, PREREQUISITE_IDS } from './contract';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const okNumber = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0;

// A function, not a constant: contract.ts imports this module (through evaluate.ts), so
// its lists are not initialised yet when this module is first evaluated.
const lists = (): Partial<Record<keyof Answers, readonly string[]>> => ({
  registered_professionals: DISCIPLINES,
  occupancy_classes: OCCUPANCY_CLASSES,
  approvals_in_hand: PREREQUISITE_IDS,
});

const PEOPLE: (keyof Answers)[] = ['applicant', 'tenant', 'designer', 'contractor', 'site_contact'];

export function sanitizeAnswers(input: unknown): Answers {
  if (!isObj(input)) return {};
  const out: Record<string, unknown> = {};
  const LISTS = lists();
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || v === null) continue;
    const allowed = LISTS[k as keyof Answers];
    if (allowed) {
      if (Array.isArray(v)) out[k] = [...new Set(v.filter((x): x is string => typeof x === 'string' && allowed.includes(x)))];
      continue;
    }
    if (k === 'owners') {
      if (Array.isArray(v)) out[k] = v.filter(isObj);
      continue;
    }
    if ((PEOPLE as string[]).includes(k)) {
      if (isObj(v)) out[k] = v;
      continue;
    }
    if (k === 'professionals') {
      // Only known disciplines, each a plain object (no invented keys).
      if (!isObj(v)) continue;
      const pr: Record<string, unknown> = {};
      for (const [d, person] of Object.entries(v)) if ((DISCIPLINES as readonly string[]).includes(d) && isObj(person)) pr[d] = person;
      out[k] = pr;
      continue;
    }
    if (k === 'mech') {
      if (!isObj(v)) continue;
      const m: Record<string, unknown> = {};
      for (const [mk, mv] of Object.entries(v)) {
        if (mk === 'utility_services_m') {
          if (Array.isArray(mv)) m[mk] = mv.filter(okNumber);
        } else if (typeof mv === 'number') {
          if (okNumber(mv)) m[mk] = mv;
        } else if (typeof mv === 'boolean') m[mk] = mv;
      }
      out[k] = m;
      continue;
    }
    if (typeof v === 'number') {
      // C6: a negative or non-finite count, area or value is treated as absent.
      if (okNumber(v)) out[k] = v;
      continue;
    }
    if (Array.isArray(v) || isObj(v)) continue; // no other answer is a list or an object
    out[k] = v;
  }
  return out as Answers;
}
