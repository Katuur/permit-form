/**
 * What the District records already say about a property, and what that
 * means for the questions the form asks (docs/reviews/workflow-audit.md
 * §3–§4, Tables A–D and F).
 *
 * Pure: everything here is a function of the parcel (and, for the option
 * filters, of the answers so far). Nothing is applied silently: the form shows
 * every suggestion as "From District records — Change", and an applicant who
 * changes a record value is flagged for staff (warnings
 * `building-differs-from-records`, `work-conflicts-with-parcel`).
 *
 * Table A is keyed by the exact BC Assessment `actual_use` strings in the data.
 * tests/unit/derive.test.ts fails when a data refresh adds a value that is not
 * in USE_TABLE, so a new use can never fall through unnoticed.
 */
import type {
  ApplicantRole,
  BuildingType,
  DemolitionStructure,
  OccupancyClass,
  Parcel,
  PermitType,
  WorkType,
} from './contract';

/** high = pre-filled with a Change link; medium = pre-filled only after "Yes, that's right"; low/none = not pre-filled. */
export type Confidence = 'high' | 'medium' | 'low' | 'none';
/** What stands on the lot. */
export type ExistingBuilding = 'none' | 'principal' | 'outbuilding_only';
export const EXISTING_BUILDINGS: readonly ExistingBuilding[] = ['none', 'principal', 'outbuilding_only'];
/** bare_land = a house or duplex half on a bare-land strata lot; unit = an apartment or townhouse unit; commercial_unit = a commercial strata lot. */
export type StrataKind = 'bare_land' | 'unit' | 'commercial_unit';
/**
 * Property state for the allowed-work table (Table C): V vacant, H house,
 * D duplex, SU residential strata unit, MF whole multi-family building,
 * C commercial / institutional / industrial building, CU commercial strata unit.
 */
export type PropertyState = 'V' | 'H' | 'D' | 'SU' | 'MF' | 'C' | 'CU';
/** Zone family (Table B), from the zone code prefix. NZ = "NOT ZONED". */
export type ZoneFamily = 'RS' | 'RD' | 'RG' | 'RM' | 'C' | 'PA' | 'M' | 'CU' | 'CD' | 'NZ';

interface UseEntry {
  /** null: no building type follows from the use (see Table A); 'zone': use the zone fallback (Table B). */
  type: BuildingType | null | 'zone';
  confidence: Confidence;
  existing: ExistingBuilding;
  suite?: boolean;
  strata?: StrataKind;
  codePart?: 3 | 9;
  occupancy?: OccupancyClass[];
  /** Mixed commercial and residential use. */
  mixed?: boolean;
}

const sfd = (confidence: Confidence, extra: Partial<UseEntry> = {}): UseEntry => ({ type: 'sfd', confidence, existing: 'principal', ...extra });
const mf = (confidence: Confidence, extra: Partial<UseEntry> = {}): UseEntry => ({ type: 'multi_family', confidence, existing: 'principal', occupancy: ['C'], ...extra });
const com = (confidence: Confidence, extra: Partial<UseEntry> = {}): UseEntry => ({ type: 'commercial', confidence, existing: 'principal', ...extra });
const inst = (confidence: Confidence, extra: Partial<UseEntry> = {}): UseEntry => ({ type: 'institutional', confidence, existing: 'principal', ...extra });
const ind: UseEntry = { type: 'industrial', confidence: 'medium', existing: 'principal' };
const vacant: UseEntry = { type: null, confidence: 'none', existing: 'none' };
const noType: UseEntry = { type: null, confidence: 'none', existing: 'principal' };

/** Table A: every BC Assessment actual use in the data (62 values in the 2026-12-06 snapshot). */
export const USE_TABLE: Readonly<Record<string, UseEntry>> = {
  'Single family dwelling': sfd('high', { suite: false }),
  'Residential dwelling with suite': sfd('high', { suite: true }),
  '2 acres or more - sfd duplex': sfd('medium'),
  'Seasonal dwelling': sfd('medium'),
  '2 acres or more - seasonal dwelling': sfd('medium'),
  // All "NOT ZONED" (workflow audit M17): no type suggested.
  'Mobile home (not in manufactured home park)': { type: null, confidence: 'none', existing: 'principal' },
  'Property subject to sec 19(8)': { type: 'zone', confidence: 'low', existing: 'principal' },
  'Duplex - non-strata side by side or front/back': { type: 'duplex', confidence: 'high', existing: 'principal' },
  'Duplex - non-strata up/down': { type: 'duplex', confidence: 'high', existing: 'principal' },
  'Duplex - strata side by side': { type: 'duplex', confidence: 'high', existing: 'principal', strata: 'bare_land' },
  Triplex: mf('high', { codePart: 9 }),
  Fourplex: mf('high', { codePart: 9 }),
  'Mf - garden appt & row housing': mf('high', { codePart: 9 }),
  'Row housing(single unit owner)': mf('high', { strata: 'unit', codePart: 9 }),
  'Mf - apartment block': mf('high'),
  'Mf - high rise': mf('high', { codePart: 3 }),
  'Strata-lot res. (condo)': mf('high', { strata: 'unit' }),
  'Strata lot (parking residential)': mf('medium', { strata: 'unit' }),
  'Stratified operational facility areas': mf('medium'),
  'Seniors independent & assisted living': mf('medium'),
  'Seniors licensed care': inst('medium', { occupancy: ['B3'] }),
  'Group home': inst('medium', { occupancy: ['B3'] }),
  'Commercial strata lot': com('high', { strata: 'commercial_unit' }),
  'Store(s) and offices': com('high'),
  'Stores & service-commercial': com('high'),
  'Office building (primary use)': com('high'),
  Bank: com('high'),
  'Restaurant only': com('high'),
  'Shopping centre - neighbourhood': com('high'),
  'Retail strip': com('high'),
  'Motel and auto court': com('high'),
  'Service station': com('high'),
  'Self serve service station': com('high'),
  'Parking garage': com('high'),
  'Marine facilities-marina': com('high'),
  'Store(s) & living quarters': com('high', { mixed: true }),
  'Stores and/or offices w. apts.': com('high', { mixed: true }),
  'Automobile paint shop, garages, etc': com('medium'),
  'Schools & universities, college or technical schools': inst('high'),
  'Churches & bible schools': inst('high'),
  'Government buildings (includes courthouse, post office)': inst('high'),
  'Hall(community, lodge, club)': inst('high'),
  'Recreational & cultural buildings (includes curling)': inst('high'),
  'Government research centres (includes nurseries & )': inst('high'),
  'Golf courses (includes public & private)': noType,
  'Cemetaries (includes public or private)': noType,
  'Greenhouses & nurseries (not farm class)': noType,
  'Works yards': ind,
  'Electrical power systems (including non utility)': ind,
  'Garbage dumps, sanitary fills, sewer lagoons, etc.': ind,
  Telephone: ind,
  'Telecommunications (other than telephone)': ind,
  'Marine & navigational facilities (includes ferry)': ind,
  'Res. outbuilding only': { type: null, confidence: 'none', existing: 'outbuilding_only' },
  'Vacant res. less than 2 acres': vacant,
  '2 acres or more - vacant': vacant,
  'Mf - vacant multi-fam': vacant,
  'Civic, institutional & recreational (vacant)': vacant,
  'Vacant ic & i': vacant,
  'Industrial - vacant': vacant,
  'Parking (lot only, paved or gravel-com)': vacant,
  'Parks and playing fields': vacant,
};

/** Table B: zone family of a zone code. Split zones ("RS6/M1") use the first part. */
export function zoneFamily(zone: string | null | undefined): ZoneFamily | null {
  if (!zone) return null;
  const z = zone.split('/')[0]!.trim().toUpperCase();
  if (z === 'NOT ZONED') return 'NZ';
  for (const fam of ['RS', 'RD', 'RG', 'RM', 'CU', 'CD', 'PA', 'PU', 'AC', 'CR'] as const) {
    if (z.startsWith(fam)) return fam === 'PU' ? 'PA' : fam === 'AC' || fam === 'CR' ? 'C' : fam;
  }
  if (z.startsWith('C')) return 'C';
  if (z.startsWith('M')) return 'M';
  return null;
}

const ZONE_SUGGESTION: Record<ZoneFamily, { type: BuildingType | null; confidence: Confidence }> = {
  RS: { type: 'sfd', confidence: 'medium' },
  RD: { type: 'duplex', confidence: 'low' },
  RG: { type: null, confidence: 'none' },
  RM: { type: 'multi_family', confidence: 'medium' },
  C: { type: 'commercial', confidence: 'medium' },
  PA: { type: 'institutional', confidence: 'medium' },
  M: { type: 'commercial', confidence: 'low' },
  CU: { type: 'sfd', confidence: 'low' },
  CD: { type: null, confidence: 'none' },
  NZ: { type: null, confidence: 'none' },
};

/** Table B, third column: building types normally allowed for new construction in the zone family. */
const NEW_TYPES: Record<ZoneFamily, BuildingType[]> = {
  RS: ['sfd', 'coach_house'],
  RD: ['duplex', 'sfd', 'coach_house'],
  RG: ['duplex', 'multi_family', 'sfd'],
  RM: ['multi_family'],
  C: ['commercial', 'multi_family'],
  PA: ['institutional'],
  M: ['commercial', 'industrial'],
  CU: ['sfd'],
  CD: [],
  NZ: [],
};

export interface Derived {
  /** The BC Assessment use, or null. */
  use: string | null;
  /** The use is not in USE_TABLE (a data refresh added it). Treated as unknown. */
  unmappedUse: boolean;
  buildingType: BuildingType | null;
  confidence: Confidence;
  /** Plain-language source, e.g. 'BC Assessment use: "Single family dwelling"'. */
  reason: string | null;
  /** null = unknown. */
  existing: ExistingBuilding | null;
  hasSuite: boolean | null;
  strataKind: StrataKind | null;
  codePartHint: 3 | 9 | null;
  occupancyHint: OccupancyClass[] | null;
  demolitionStructureHint: DemolitionStructure | null;
  zoneFamily: ZoneFamily | null;
  /** Building types normally allowed for new construction; empty = no restriction known (CD, NOT ZONED, unknown zone). */
  newTypesAllowed: BuildingType[];
  /** Table C property state, or null when unknown. */
  state: PropertyState | null;
  /** Zone "NOT ZONED" (possibly reserve land; workflow audit M17). */
  notZoned: boolean;
  /** The address is a parking stall (workflow audit m5). */
  parkingStall: boolean;
  /** Mixed commercial and residential use. */
  mixedUse: boolean;
}

/** m9: demolition structure for a building type (coach house → accessory building; institutional and industrial → commercial). */
export function demolitionStructureFor(type: BuildingType): DemolitionStructure {
  switch (type) {
    case 'sfd':
    case 'duplex':
    case 'multi_family':
    case 'commercial':
      return type;
    case 'institutional':
    case 'industrial':
      return 'commercial';
    case 'coach_house':
    case 'accessory':
      return 'accessory';
  }
}

export function deriveFromParcel(P: Parcel | null): Derived {
  const fam = zoneFamily(P?.zone);
  const use = P?.actual_use ?? null;
  const entry = use !== null ? USE_TABLE[use] : undefined;
  const unmappedUse = use !== null && entry === undefined;
  let buildingType: BuildingType | null = null;
  let confidence: Confidence = 'none';
  let reason: string | null = null;
  let existing: ExistingBuilding | null = null;
  if (P && entry && entry.type !== 'zone') {
    buildingType = entry.type;
    confidence = entry.type === null ? 'none' : entry.confidence;
    reason = `BC Assessment use: “${use}”`;
    existing = entry.existing;
  } else if (P) {
    // No (usable) use: fall back to the zone (Table B), never above the entry's own confidence.
    const z = fam ? ZONE_SUGGESTION[fam] : { type: null, confidence: 'none' as Confidence };
    buildingType = z.type;
    confidence = z.type === null ? 'none' : entry?.confidence === 'low' ? 'low' : z.confidence;
    reason = z.type ? `zone ${P.zone ?? ''}` : null;
    existing = entry ? entry.existing : P.year_built !== null ? 'principal' : null;
  }
  let strataKind: StrataKind | null = null;
  if (P?.is_strata_unit) {
    strataKind = entry?.strata ?? (buildingType === 'sfd' || buildingType === 'duplex' ? 'bare_land' : buildingType === 'commercial' || buildingType === 'institutional' || buildingType === 'industrial' ? 'commercial_unit' : 'unit');
  }
  let codePartHint: 3 | 9 | null = entry?.codePart ?? null;
  if (codePartHint === null && buildingType === 'multi_family') {
    const ocp = P?.ocp_designation ?? '';
    if (/high-rise|mid-rise/i.test(ocp)) codePartHint = 3;
    else if (/ground-oriented/i.test(ocp)) codePartHint = 9;
  }
  const state = stateOf(existing, buildingType, strataKind);
  const demolitionStructureHint = existing === 'outbuilding_only' ? 'accessory' : buildingType ? demolitionStructureFor(buildingType) : null;
  return {
    use,
    unmappedUse,
    buildingType,
    confidence,
    reason,
    existing,
    hasSuite: entry?.suite ?? null,
    strataKind,
    codePartHint,
    occupancyHint: entry?.occupancy ?? null,
    demolitionStructureHint,
    zoneFamily: fam,
    newTypesAllowed: fam ? NEW_TYPES[fam] : [],
    state,
    notZoned: fam === 'NZ',
    parkingStall: use === 'Strata lot (parking residential)',
    mixedUse: entry?.mixed === true,
  };
}

/** Table C property state from what is on the lot and the building type. */
export function stateOf(existing: ExistingBuilding | null, type: BuildingType | null | undefined, strata: StrataKind | null): PropertyState | null {
  if (existing === 'none' || existing === 'outbuilding_only') return 'V';
  if (existing === null || !type) return null;
  switch (type) {
    case 'sfd':
    case 'coach_house':
      return 'H';
    case 'duplex':
      return 'D';
    case 'multi_family':
      return strata === 'unit' ? 'SU' : 'MF';
    case 'commercial':
    case 'institutional':
    case 'industrial':
      return strata === 'commercial_unit' ? 'CU' : 'C';
    case 'accessory':
      return null;
  }
}

/** The record's building type when it is trusted enough to pre-fill (high or medium). */
export function recordType(d: Derived): BuildingType | null {
  return d.confidence === 'high' || d.confidence === 'medium' ? d.buildingType : null;
}

/**
 * Table C state for these answers: what stands on the lot (answer, else
 * record), the record's building type (else the answer's) and the strata kind.
 */
export function propertyState(d: Derived, existingAnswer: ExistingBuilding | undefined, typeAnswer: BuildingType | undefined): PropertyState | null {
  return stateOf(existingAnswer ?? d.existing, recordType(d) ?? typeAnswer, d.strataKind);
}

// ------------------------------------------------------------------ Table C: allowed BP work

/** ✓ offered, ◐ offered with a staff-to-confirm note, – hidden (reachable through "My project isn't listed"). */
type Cell = 'y' | 'f' | '-';
const STATES: readonly PropertyState[] = ['V', 'H', 'D', 'SU', 'MF', 'C', 'CU'];
const row = (s: string): Record<PropertyState, Cell> =>
  Object.fromEntries(STATES.map((st, i) => [st, s[i] as Cell])) as Record<PropertyState, Cell>;

/** Columns V H D SU MF C CU. */
export const WORK_TABLE: Readonly<Record<WorkType, Record<PropertyState, Cell>>> = {
  new: row('yyy-yy-'),
  addition: row('-yy-yy-'),
  alteration_interior: row('-yyyyyy'),
  alteration_exterior: row('-yyfyyf'),
  alteration_both: row('-yyfyyf'),
  repair: row('-yyyyyy'),
  tenant_improvement: row('----fyy'),
  secondary_suite: row('-yf----'),
  pool_new: row('-yy-yy-'),
  pool_repair: row('-yy-yy-'),
  pool_decommission: row('-yy-yy-'),
  garage_carport: row('fyy-yy-'),
  accessory_structure: row('fyy-yy-'),
  deck: row('-yyfyy-'),
  retaining_wall: row('yyy-yy-'),
  solar: row('-yy-yy-'),
  power_pole: row('yyy-yy-'),
  building_move: row('yyf--f-'),
  temporary_building: row('yff-yy-'),
  // M4: removed from the list; "Only demolishing? Apply for a demolition permit instead".
  demolition_only: row('-------'),
};

/** Building-permit work offered for this property state (unknown state: everything except demolition only). */
export function allowedWork(state: PropertyState | null): WorkType[] {
  return (Object.keys(WORK_TABLE) as WorkType[]).filter((w) => w !== 'demolition_only' && (state === null || WORK_TABLE[w][state] !== '-'));
}

/** The work is offered for this state only with a staff-to-confirm note (◐). */
export function workNeedsStaff(work: WorkType, state: PropertyState | null): boolean {
  return state !== null && WORK_TABLE[work][state] === 'f';
}

/** The work is hidden for this state (the applicant chose it through "My project isn't listed"). */
export function workConflictsWithState(work: WorkType, state: PropertyState | null): boolean {
  return state !== null && WORK_TABLE[work][state] === '-';
}

/**
 * M3: building type × work pairs that cannot go together (blocked with a stop
 * warning). A secondary suite is in a house or duplex; a tenant improvement is
 * in a commercial, institutional, industrial or multi-family building.
 */
export function workTypeConflict(work: WorkType | undefined, type: BuildingType | undefined): boolean {
  if (!work || !type) return false;
  if (work === 'secondary_suite') return !['sfd', 'duplex'].includes(type);
  if (work === 'tenant_improvement') return ['sfd', 'duplex', 'coach_house', 'accessory'].includes(type);
  return false;
}

// ------------------------------------------------------------------ several types of work (applicant review C2)

/** Works that go with a house, a building or each other on one permit (S01 A31 "Other" ticks). */
const ADD_ONS: readonly WorkType[] = ['deck', 'pool_new', 'pool_repair', 'pool_decommission', 'garage_carport', 'accessory_structure', 'retaining_wall', 'solar', 'power_pole'];
/** Work on the existing building that can be combined (an addition with an alteration, a suite with an addition). */
const BUILDING_WORK: readonly WorkType[] = ['addition', 'alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'secondary_suite'];
/** Only one of each group: the alteration kinds and the pool kinds exclude each other. */
const EXCLUSIVE_GROUPS: readonly (readonly WorkType[])[] = [
  ['alteration_interior', 'alteration_exterior', 'alteration_both'],
  ['pool_new', 'pool_repair', 'pool_decommission'],
];

/**
 * Work that can be added to `primary` on the same building permit. Demolition only, building moves,
 * temporary buildings and tenant improvements stand alone; a new building takes the add-ons (deck, pool,
 * garage, retaining wall, solar, power pole) but not alterations of a building that is not there yet
 * (a suite in a new house is "Will the new home include a secondary suite?"); work on an existing
 * building takes the add-ons and the other kinds of building work.
 */
export function combinableWork(primary: WorkType | undefined): WorkType[] {
  if (!primary || ['demolition_only', 'building_move', 'temporary_building', 'tenant_improvement'].includes(primary)) return [];
  const pool: WorkType[] = primary === 'new' ? [...ADD_ONS] : [...ADD_ONS, ...BUILDING_WORK];
  const group = EXCLUSIVE_GROUPS.find((g) => g.includes(primary)) ?? [];
  return pool.filter((w) => w !== primary && !group.includes(w));
}

/**
 * The additional works that count for these answers: building permits only, combinable with the
 * primary work, and at most one of each exclusive group (the first one listed).
 */
export function additionalWorks(permit: PermitType | undefined, primary: WorkType | undefined, extra: readonly WorkType[] | undefined): WorkType[] {
  if (permit !== 'BP' || !Array.isArray(extra)) return [];
  const ok = combinableWork(primary);
  const out: WorkType[] = [];
  for (const w of extra) {
    if (!ok.includes(w) || out.includes(w)) continue;
    const group = EXCLUSIVE_GROUPS.find((g) => g.includes(w));
    if (group && out.some((x) => group.includes(x))) continue;
    out.push(w);
  }
  return out;
}

/** Building types offered for the work (M2, M3): new work uses the zone list (Table B); `accessory` is implied by the work and not offered. */
export function allowedBuildingTypes(work: WorkType | undefined, d: Derived): BuildingType[] {
  const all: BuildingType[] = ['sfd', 'duplex', 'coach_house', 'multi_family', 'commercial', 'institutional', 'industrial'];
  let types = all.filter((t) => !workTypeConflict(work, t));
  if (work === 'new' && d.newTypesAllowed.length) types = types.filter((t) => d.newTypesAllowed.includes(t));
  // A coach house needs a principal house: not on a vacant lot (Table C note 2).
  if (work === 'new' && d.existing === 'none') types = types.filter((t) => t !== 'coach_house');
  return types;
}

/** M2: a new building of this type is not normally allowed in the zone. */
export function zoneMismatch(work: WorkType | undefined, type: BuildingType | undefined, d: Derived): boolean {
  return work === 'new' && type !== undefined && type !== 'accessory' && d.newTypesAllowed.length > 0 && !d.newTypesAllowed.includes(type);
}

// ------------------------------------------------------------------ Table D: "Where is the work?" (trade permits)

export type TradeWhere = 'existing_building' | 'new_building' | 'service_only';
export const TRADE_WHERE: readonly TradeWhere[] = ['existing_building', 'new_building', 'service_only'];

/** Options of "Where is the work?" for a trade permit (Table D). */
export function tradeWhereOptions(permit: PermitType | undefined, existing: ExistingBuilding | null): TradeWhere[] {
  const out: TradeWhere[] = [];
  if (existing !== 'none') out.push('existing_building');
  out.push('new_building');
  if (permit === 'EL') out.push('service_only');
  return out;
}

/** The answer mapped onto `work`, so RENO and EL-011 (hazmat) keep working. */
export function tradeWork(where: TradeWhere | undefined): WorkType | undefined {
  return where === 'existing_building' ? 'alteration_interior' : where === 'new_building' ? 'new' : undefined;
}

// ------------------------------------------------------------------ demolition (§3 "Demolition", C6)

const DEMO_ALL: DemolitionStructure[] = ['sfd', 'duplex', 'multi_family', 'commercial', 'garage_carport', 'accessory', 'retaining_wall', 'other'];

/** What can be demolished: on a lot with no building, only an accessory building, garage or carport, retaining wall or other. */
export function allowedDemolitionStructures(existing: ExistingBuilding | null): DemolitionStructure[] {
  return existing === 'none' || existing === 'outbuilding_only' ? ['garage_carport', 'accessory', 'retaining_wall', 'other'] : DEMO_ALL;
}

// ------------------------------------------------------------------ Table F: who can apply

const NON_RES: BuildingType[] = ['commercial', 'institutional', 'industrial'];

/** Applicant roles offered for the permit (Table F). */
export function allowedRoles(permit: PermitType | undefined, type: BuildingType | undefined, work: WorkType | undefined): ApplicantRole[] {
  const tenantBP = type !== undefined && (type === 'multi_family' || NON_RES.includes(type) || work === 'tenant_improvement');
  const tenantTrade = type !== undefined && NON_RES.includes(type);
  switch (permit) {
    case 'BP':
      return ['owner', 'architect_designer', 'contractor', 'agent', ...(tenantBP || work === 'tenant_improvement' ? (['tenant'] as const) : [])];
    case 'DEMO':
      return ['owner', 'demolition_contractor', 'agent'];
    case 'EL':
    case 'MECH':
      return ['owner', 'contractor', 'agent', ...(tenantTrade ? (['tenant'] as const) : [])];
    case 'SPR':
      return ['owner', 'architect_designer', 'contractor', 'agent', ...(tenantTrade ? (['tenant'] as const) : [])];
    default:
      return ['owner', 'architect_designer', 'contractor', 'agent', 'tenant', 'demolition_contractor'];
  }
}

/**
 * C5: a homeowner permit (Safety Standards Act; S05 s.14.9, s.15.4) is for the
 * owner's own home: electrical or plumbing, an owner applying, a house, duplex
 * or coach house, not an apartment or townhouse unit in a strata.
 */
export function homeownerAllowed(permit: PermitType | undefined, role: ApplicantRole | undefined, type: BuildingType | undefined, strata: StrataKind | null): boolean {
  return (permit === 'EL' || permit === 'MECH') && role === 'owner' && (type === 'sfd' || type === 'duplex' || type === 'coach_house') && strata !== 'unit';
}

/** The homeowner-permit case staff should confirm (duplex, coach house, bare-land strata). */
export function homeownerNeedsStaff(type: BuildingType | undefined, strata: StrataKind | null): boolean {
  return type === 'duplex' || type === 'coach_house' || strata === 'bare_land';
}
