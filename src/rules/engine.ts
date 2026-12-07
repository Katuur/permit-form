/**
 * Rule engine core: answer semantics (RULES-CONTRACT.md §2.2), derived
 * predicates (§2.4), and the collector that merges contributions into
 * traceable output items (§2.3).
 *
 * Rule modules (common.ts, sfd.ts, …) never build output objects themselves:
 * they call `out.doc(id, rowId, hit, branch)` and friends, naming the matrix
 * row that fires. A `Hit` is the result of a trigger: `null` when the trigger
 * is false, otherwise the list of answer fields the trigger relied on while
 * they were 'unknown' (or an absent exemption input). An empty list is a firm
 * hit.
 */
import type {
  Answers,
  DepartmentId,
  DocumentId,
  HomeWarrantyRoute,
  NextStepId,
  Parcel,
  PermitId,
  PermitType,
  PrerequisiteId,
  PrerequisiteItem,
  QuestionField,
  RowId,
  StaffQuestionId,
  WarningId,
  WarningItem,
  YesNoUnknown,
} from './contract';
import { ROW_SOURCES } from './row-sources';
import { deriveFromParcel, homeownerAllowed, type Derived, type ExistingBuilding } from './derive';

export type Field = QuestionField;
export type Q = StaffQuestionId;

/** null = trigger false; otherwise the unsure fields the trigger relied on ([] = firm). */
export type Hit = Field[] | null;

/** Staff flag of one row or branch (the "Staff" column of RULES-CONTRACT.md §13). */
export interface Branch {
  q?: Q[];
  /** Flag with no Q id (medium/low confidence, stricter reading, NEEDS-STAFF). */
  flag?: boolean;
  unsure?: Field[];
  /** Plain-language reason staff must confirm this branch (shown to the applicant with the "Staff to confirm" badge). */
  note?: string;
}

export interface Contribution {
  row: RowId;
  flag: boolean;
  q: Q[];
  unsure: Field[];
  notes: string[];
}

const uniq = <T>(xs: readonly T[]): T[] => [...new Set(xs)];

export function contribution(row: RowId, hit: Field[] = [], b: Branch = {}): Contribution {
  const q = uniq(b.q ?? []);
  const unsure = uniq([...hit, ...(b.unsure ?? [])]);
  return { row, q, unsure, notes: b.note ? [b.note] : [], flag: Boolean(b.flag) || q.length > 0 || unsure.length > 0 };
}

// ---------------------------------------------------------------- Hit algebra

export const T: Hit = [];
export const F: Hit = null;
export const bool = (b: boolean): Hit => (b ? [] : null);

/** Every operand must hold; unsure fields add up. */
export function and(...hits: (Hit | boolean)[]): Hit {
  const out: Field[] = [];
  for (const h of hits) {
    if (h === false || h === null) return null;
    if (h === true) continue;
    out.push(...h);
  }
  return uniq(out);
}

/** Any operand; a firm operand makes the result firm, else the unsure fields of all holding operands. */
export function or(...hits: (Hit | boolean)[]): Hit {
  let any = false;
  const out: Field[] = [];
  for (const h of hits) {
    if (h === false || h === null) continue;
    if (h === true || h.length === 0) return [];
    any = true;
    out.push(...h);
  }
  return any ? uniq(out) : null;
}

// ---------------------------------------------------------------- scope multi-selects (§2.2)

/**
 * The electrical and plumbing scope multi-selects (`el_scope`, `mech_scope`)
 * replace several yes/no questions. When a scope list is present, the yes/no
 * answers the rules read are derived from it (and override any stale value);
 * when it is absent, the yes/no answers are read as given. Pure: returns a copy.
 */
export function expandScopes(A: Answers): Answers {
  const out: Answers = { ...A };
  const yn = (b: boolean) => (b ? 'yes' : 'no') as YesNoUnknown;
  if (A.permit === 'EL' && Array.isArray(A.el_scope)) {
    const s = new Set(A.el_scope);
    out.heat_pump_generator_ac_ev = yn(s.has('heat_pump') || s.has('air_conditioner') || s.has('generator') || s.has('ev_charger'));
    out.ev_charger = yn(s.has('ev_charger'));
    out.el_new_or_relocated_service = yn(s.has('main_service') || s.has('service_relocation'));
    out.el_temporary_service = yn(s.has('temporary_service'));
    out.is_heat_pump_only = yn(s.size === 1 && s.has('heat_pump'));
  }
  // m10: a sprinkler permit in a new building is a new sprinkler system.
  if (A.permit === 'SPR' && A.work === 'new' && A.new_sprinkler_system === undefined) out.new_sprinkler_system = 'yes';
  if (A.permit === 'MECH' && Array.isArray(A.mech_scope)) {
    const s = new Set(A.mech_scope);
    out.drainage_work = yn(s.has('drainage'));
    out.hydronic_heating = yn(s.has('hydronic'));
    out.lawn_sprinkler_backflow = yn(s.has('lawn_sprinkler'));
    out.grease_interceptor = yn(s.has('grease_interceptor'));
    // Walkthrough 2, n14: the pool, spa or hot tub is a scope tick, not a box under the fixture count.
    const { pool_hot_tub: _pool, ...mech } = A.mech ?? {};
    void _pool;
    out.mech = s.has('pool_hot_tub') ? { ...mech, pool_hot_tub: true } : mech;
    if (!Object.keys(out.mech).length) delete out.mech;
    if (!s.has('geothermal')) out.geothermal = 'none';
    else if (out.geothermal === 'none') delete out.geothermal;
    if (!s.has('drainage')) {
      delete out.storm_outlet;
      delete out.infiltration_system;
    }
  }
  return out;
}

// ---------------------------------------------------------------- home warranty (BP-ALL-016)

/**
 * Who builds the new home (applicant review M8): the `home_warranty_route` answer, else the older yes/no
 * `residential_hpa_applies` ('yes' = covered, route not given; 'unknown' = not sure). null = no document.
 */
export function homeWarrantyRoute(A: Answers): HomeWarrantyRoute | 'covered' | null {
  if (A.home_warranty_route !== undefined) return A.home_warranty_route;
  if (A.residential_hpa_applies === 'yes') return 'covered';
  if (A.residential_hpa_applies === 'unknown') return 'unknown';
  return null;
}

// ---------------------------------------------------------------- context

export const RENO_WORK = [
  'addition', 'alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'tenant_improvement', 'secondary_suite',
] as const;

export interface Ctx {
  A: Answers;
  P: Parcel | null;
  /** What the parcel record says (src/rules/derive.ts). */
  D: Derived;
  /** What stands on the lot: the answer, else the parcel record; null = unknown. */
  existing: ExistingBuilding | null;
  permit: PermitType | undefined;
  isBP: boolean;
  isDEMO: boolean;
  isEL: boolean;
  isMECH: boolean;
  isSPR: boolean;
  isTrade: boolean;
  V: number | null;
  /** `A.work` is one of `ws`. */
  work: (...ws: NonNullable<Answers['work']>[]) => boolean;
  /** `A.building_type` is one of `ts`. */
  type: (...ts: NonNullable<Answers['building_type']>[]) => boolean;
  /** `num(f)` is the number or null when absent / not a finite number. */
  num: (f: keyof Answers) => number | null;
  yes: (f: Field) => Hit;
  no: (f: Field) => boolean;
  /** Exemption fields: Hit for "not exempt" (null when 'yes'). */
  notExempt: (f: Field) => Hit;

  SFDTYPE: boolean;
  S01TYPE: boolean;
  MFC: boolean;
  RENO: boolean;
  SFD_NEW: boolean;
  CH: boolean;
  SFD_ALT: boolean;
  SFD_SCOPE: boolean;
  SS: boolean;
  ACC: boolean;
  RW: boolean;
  POOL: boolean;
  SOLAR: boolean;
  MFC_NEW_ADD: boolean;
  MFC_TI: boolean;
  MFC_OTHER: boolean;
  TI: boolean;
  MFC_FORM: boolean;
  demolition: Hit;
  separateDemo: boolean;
  /**
   * m15: a separate demolition of a garage, outbuilding, retaining wall or other structure on a lot whose
   * record year is the main building's: the year is asked (`built_pre_1990`) instead of read from the record.
   */
  minorDemolition: boolean;
  /** M10: the work is all inside: the answer, or implied by "Alteration: interior only". */
  interiorOnly: YesNoUnknown | undefined;
  /** Interior-type building-permit work (`INTERIOR` in §2.4). */
  INTERIOR: boolean;
  /** The site, tree, creek and variance questions apply (`SITE` in §2.4). */
  SITE: boolean;
  pre1990: Hit;
  /** 3 or 9 per §2.4. */
  codePart: 3 | 9;
  /** ['code_part'] when codePart defaulted to 3, else []. */
  cpUnsure: Field[];
  cp3: Hit;
  cp9: Hit;
  wildfireDpa: Hit;
  foreshoreDpa: Hit;
  heritageReg: boolean;
  lowerCaulfeild: Hit;
  /** true / false / 'unknown' per §2.4. */
  dpa: (code: string) => boolean | 'unknown';
  dwellingType: boolean;
  majorProject: boolean;
  contractorNamed: boolean;
  homeowner: Hit;
  variance: NonNullable<Answers['variance']>;
  solarHotWater: YesNoUnknown | undefined;
  contractorBusinessLicence: string | undefined;
}

export function makeCtx(P: Parcel | null, A: Answers): Ctx {
  const permit = A.permit;
  const isBP = permit === 'BP';
  const isDEMO = permit === 'DEMO';
  const isEL = permit === 'EL';
  const isMECH = permit === 'MECH';
  const isSPR = permit === 'SPR';
  const rec = A as Record<string, unknown>;
  const num = (f: keyof Answers): number | null => {
    const v = rec[f];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const yes = (f: Field): Hit => {
    const v = rec[f];
    if (v === 'yes') return [];
    if (v === 'unknown') return [f];
    return null;
  };
  const no = (f: Field): boolean => rec[f] === 'no';
  const notExempt = (f: Field): Hit => {
    const v = rec[f];
    if (v === 'yes') return null;
    if (v === 'no') return [];
    return [f];
  };
  const work = (...ws: NonNullable<Answers['work']>[]) => A.work !== undefined && ws.includes(A.work);
  const type = (...ts: NonNullable<Answers['building_type']>[]) => A.building_type !== undefined && ts.includes(A.building_type);
  const V = num('construction_value');

  const SFDTYPE = type('sfd', 'duplex', 'coach_house');
  const S01TYPE = type('sfd', 'duplex', 'coach_house', 'accessory');
  const MFC = type('multi_family', 'commercial', 'institutional', 'industrial');
  const RENO = work(...RENO_WORK);
  const TI = isBP && work('tenant_improvement');

  let codePart: 3 | 9;
  let cpUnsure: Field[] = [];
  if (A.code_part === 3 || A.code_part === 9) codePart = A.code_part;
  else if (A.building_type === undefined || S01TYPE) codePart = 9;
  else {
    codePart = 3;
    cpUnsure = ['code_part'];
  }

  const demolition = isDEMO ? T : isBP ? or(yes('demolish_existing'), work('demolition_only')) : F;
  const D0 = deriveFromParcel(P);
  const minorStructure = ['garage_carport', 'accessory', 'retaining_wall', 'other'].includes(A.demolition_structure ?? '');
  const minorDemolition = isDEMO && minorStructure && P !== null && P.year_built !== null && D0.existing !== 'outbuilding_only';
  const pre1990: Hit = P !== null && P.year_built !== null && !minorDemolition ? bool(P.year_built < 1990) : yes('built_pre_1990');
  const INTERIOR = isBP && work('alteration_interior', 'tenant_improvement', 'repair', 'secondary_suite');
  const interiorOnly: YesNoUnknown | undefined = A.interior_only ?? (isBP && work('alteration_interior') ? 'yes' : undefined);
  const SITE = !INTERIOR || interiorOnly === 'no' || interiorOnly === 'unknown';
  const dpa = (code: string): boolean | 'unknown' => (P === null || P.dpa_codes === null ? 'unknown' : P.dpa_codes.includes(code));
  const newUnits = num('new_dwelling_units');
  const solarHotWater: YesNoUnknown | undefined =
    A.solar_hot_water ?? (A.solar_type === 'hot_water' || A.solar_type === 'both' ? 'yes' : A.solar_type === 'pv' ? 'no' : undefined);

  const D = D0;
  const ctx: Ctx = {
    A,
    P,
    D,
    existing: A.existing_building ?? D.existing,
    permit,
    isBP,
    isDEMO,
    isEL,
    isMECH,
    isSPR,
    isTrade: isEL || isMECH || isSPR,
    V,
    work,
    type,
    num,
    yes: (f) => (f === 'solar_hot_water' ? (solarHotWater === 'yes' ? [] : solarHotWater === 'unknown' ? [f] : null) : yes(f)),
    no,
    notExempt,
    SFDTYPE,
    S01TYPE,
    MFC,
    RENO,
    SFD_NEW: isBP && type('sfd', 'duplex') && work('new'),
    CH: isBP && type('coach_house'),
    SFD_ALT: isBP && SFDTYPE && work('addition', 'alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'secondary_suite'),
    SFD_SCOPE:
      isBP && SFDTYPE && work('new', 'addition', 'alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'secondary_suite'),
    SS: isBP && work('secondary_suite'),
    ACC: isBP && (type('accessory') || work('garage_carport', 'accessory_structure', 'deck')),
    RW: isBP && work('retaining_wall'),
    POOL: isBP && work('pool_new', 'pool_repair'),
    SOLAR: isBP && work('solar'),
    MFC_NEW_ADD: isBP && MFC && work('new', 'addition'),
    MFC_TI: isBP && MFC && work('tenant_improvement', 'alteration_interior'),
    MFC_OTHER: isBP && MFC && work('alteration_exterior', 'alteration_both', 'repair'),
    TI,
    MFC_FORM: isBP && (MFC || work('tenant_improvement')),
    demolition,
    separateDemo: isDEMO,
    minorDemolition,
    interiorOnly,
    INTERIOR,
    SITE,
    pre1990,
    codePart,
    cpUnsure,
    cp3: codePart === 3 ? cpUnsure : null,
    cp9: codePart === 9 ? [] : null,
    wildfireDpa: P ? bool(P.wildfire_dpa) : yes('wildfire_dpa'),
    foreshoreDpa: P ? bool(P.foreshore_dpa) : yes('foreshore_dpa'),
    heritageReg: P !== null && P.heritage_status === 'register',
    lowerCaulfeild: or(P !== null && P.heritage_status === 'lower_caulfeild_hca', yes('in_lower_caulfeild_hca')),
    dpa,
    dwellingType: type('sfd', 'duplex', 'coach_house', 'multi_family') || (type('commercial') && newUnits !== null && newUnits > 0),
    majorProject: (V !== null && V > 500_000) || (newUnits !== null && newUnits >= 20),
    contractorNamed: typeof A.contractor?.name === 'string' && A.contractor.name.trim().length > 0,
    // C5: a homeowner permit only where one is possible (own house, duplex or coach house); elsewhere a stale 'yes' does not remove the contractor.
    homeowner: homeownerAllowed(permit, A.applicant_role, A.building_type, D.strataKind) ? yes('homeowner_doing_own_work') : null,
    variance: A.variance ?? 'none',
    solarHotWater,
    contractorBusinessLicence: A.contractor_business_licence ?? A.contractor?.business_licence,
  };
  return ctx;
}

// ---------------------------------------------------------------- collector

export interface Bucket<M> {
  contribs: Contribution[];
  context: RowId[];
  meta: M;
}

export interface PermitMeta {
  role: 'primary' | 'related' | 'external';
  department: DepartmentId | null;
}
export interface PreMeta {
  gate: PrerequisiteItem['gate'];
  blocks: PermitType[];
}
export interface WarnMeta {
  severity: WarningItem['severity'];
}
export type NextMeta = Record<string, never>;
export type DocMeta = Record<string, never>;

class Store<K, M> {
  readonly map = new Map<K, Bucket<M>>();
  add(id: K, c: Contribution, meta: M, merge?: (old: M, next: M) => M): void {
    const b = this.map.get(id);
    if (!b) this.map.set(id, { contribs: [c], context: [], meta });
    else {
      b.contribs.push(c);
      if (merge) b.meta = merge(b.meta, meta);
    }
  }
  context(id: K, row: RowId): void {
    const b = this.map.get(id);
    if (b && !b.context.includes(row)) b.context.push(row);
  }
  has(id: K): boolean {
    return this.map.has(id);
  }
  get(id: K): Bucket<M> | undefined {
    return this.map.get(id);
  }
  delete(id: K): void {
    this.map.delete(id);
  }
}

/**
 * The District application forms the online form replaces (applicant review C1): written from the
 * answers into the package (`when: 'generated'`), never a required upload. Every contribution is flagged,
 * because the District may still ask for its own signed paper form.
 */
export const GENERATED_FORMS: readonly DocumentId[] = ['application-form', 'demolition-application-form', 'electrical-application-form', 'mechanical-application-form'];
export const GENERATED_FORM_NOTE = 'This online application takes the place of the paper form. The District may still ask you to sign its paper form; staff will confirm.';

/** Output collector. Each emit names the matrix row (and branch flags) that fired. */
export class Out {
  readonly permits = new Store<PermitId, PermitMeta>();
  readonly docs = new Store<DocumentId, DocMeta>();
  readonly pres = new Store<PrerequisiteId, PreMeta>();
  readonly warns = new Store<WarningId, WarnMeta>();
  readonly nexts = new Store<NextStepId, NextMeta>();

  permit(id: PermitId, row: RowId, hit: Hit, meta: PermitMeta, b: Branch = {}): void {
    if (hit) this.permits.add(id, contribution(row, hit, b), meta, (old) => old);
  }
  doc(id: DocumentId, row: RowId, hit: Hit, b: Branch = {}): void {
    const branch = GENERATED_FORMS.includes(id) ? { ...b, flag: true, note: b.note ?? GENERATED_FORM_NOTE } : b;
    if (hit) this.docs.add(id, contribution(row, hit, branch), {});
  }
  pre(id: PrerequisiteId, row: RowId, hit: Hit, meta: PreMeta, b: Branch = {}): void {
    if (hit)
      this.pres.add(id, contribution(row, hit, b), meta, (old, n) => ({
        gate: old.gate,
        blocks: uniq([...old.blocks, ...n.blocks]),
      }));
  }
  warn(id: WarningId, row: RowId, hit: Hit, meta: WarnMeta, b: Branch = {}): void {
    if (hit) this.warns.add(id, contribution(row, hit, b), meta, (old) => old);
  }
  next(id: NextStepId, row: RowId, hit: Hit, b: Branch = {}): void {
    if (hit) this.nexts.add(id, contribution(row, hit, b), {});
  }
  hasDoc(id: DocumentId): boolean {
    return this.docs.has(id);
  }
  /** Rows of a document's contributions (to test "fired via row X"). */
  docRows(id: DocumentId): RowId[] {
    return this.docs.get(id)?.contribs.map((c) => c.row) ?? [];
  }
  rpIds(): DocumentId[] {
    return [...this.docs.map.keys()].filter((k) => k.startsWith('rp:'));
  }
}

// ---------------------------------------------------------------- finalising (§2.3)

export interface TraceFields {
  rowIds: RowId[];
  staffToConfirm: boolean;
  questionIds: Q[];
  unsureAnswers: Field[];
  sourceRefs: string[];
  staffNotes?: string[];
}

export function sourcesOf(rows: readonly RowId[]): string[] {
  return uniq(rows.map((r) => ROW_SOURCES[r]).filter((s): s is string => typeof s === 'string' && s.length > 0));
}

/** Merge contributions per §2.3: firm when any contribution is firm. */
export function trace(contribs: readonly Contribution[], context: readonly RowId[] = []): TraceFields {
  const rowIds = uniq([...contribs.map((c) => c.row), ...context]);
  const staffToConfirm = contribs.length > 0 && contribs.every((c) => c.flag);
  const notes = staffToConfirm ? uniq(contribs.flatMap((c) => c.notes)) : [];
  return {
    rowIds,
    staffToConfirm,
    questionIds: staffToConfirm ? uniq(contribs.flatMap((c) => c.q)) : [],
    unsureAnswers: staffToConfirm ? uniq(contribs.flatMap((c) => c.unsure)) : [],
    sourceRefs: sourcesOf(rowIds),
    ...(notes.length ? { staffNotes: notes } : {}),
  };
}

