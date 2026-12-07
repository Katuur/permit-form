/**
 * src/rules/derive.ts: what the District records say about a property
 * (docs/reviews/workflow-audit.md Tables A–D and F).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  USE_TABLE,
  allowedBuildingTypes,
  allowedDemolitionStructures,
  allowedRoles,
  allowedWork,
  demolitionStructureFor,
  deriveFromParcel,
  homeownerAllowed,
  tradeWhereOptions,
  tradeWork,
  workConflictsWithState,
  workNeedsStaff,
  workTypeConflict,
  zoneFamily,
  zoneMismatch,
} from '../../src/rules/derive';
import { BUILDING_TYPES, type Parcel } from '../../src/rules/contract';
import { parcel } from '../acceptance/helpers';

const root = join(__dirname, '..', '..');
const data = JSON.parse(readFileSync(join(root, 'public/data/parcels.json'), 'utf8')) as { lookups: { use: string[] } };

const withUse = (use: string | null, over: Partial<Parcel> = {}) => parcel({ actual_use: use, ...over });

describe('Table A: every BC Assessment use in the data is mapped', () => {
  it('every value in parcels.json lookups.use has a USE_TABLE entry (a data refresh with a new use fails here)', () => {
    const missing = data.lookups.use.filter((u) => !(u in USE_TABLE));
    expect(missing, 'add these uses to USE_TABLE in src/rules/derive.ts').toEqual([]);
  });
  it('USE_TABLE has no stale keys (every key is a value in the data)', () => {
    const stale = Object.keys(USE_TABLE).filter((u) => !data.lookups.use.includes(u));
    expect(stale).toEqual([]);
  });
  it('an unknown use is reported and treated as unknown', () => {
    const d = deriveFromParcel(withUse('Brand new use', { zone: 'RS4', year_built: null }));
    expect(d.unmappedUse).toBe(true);
    expect(d.buildingType).toBe('sfd'); // zone fallback
    expect(d.confidence).toBe('medium');
  });
});

describe('Table A rows', () => {
  const cases: [string, Partial<ReturnType<typeof deriveFromParcel>>][] = [
    ['Single family dwelling', { buildingType: 'sfd', confidence: 'high', existing: 'principal', hasSuite: false, state: 'H' }],
    ['Residential dwelling with suite', { buildingType: 'sfd', confidence: 'high', hasSuite: true, state: 'H' }],
    ['2 acres or more - sfd duplex', { buildingType: 'sfd', confidence: 'medium' }],
    ['Seasonal dwelling', { buildingType: 'sfd', confidence: 'medium' }],
    ['Mobile home (not in manufactured home park)', { buildingType: null, confidence: 'none', existing: 'principal' }],
    ['Duplex - non-strata up/down', { buildingType: 'duplex', confidence: 'high', state: 'D' }],
    ['Triplex', { buildingType: 'multi_family', codePartHint: 9, state: 'MF' }],
    ['Mf - apartment block', { buildingType: 'multi_family', occupancyHint: ['C'], state: 'MF' }],
    ['Mf - high rise', { buildingType: 'multi_family', codePartHint: 3 }],
    ['Seniors licensed care', { buildingType: 'institutional', confidence: 'medium', occupancyHint: ['B3'] }],
    ['Stores & service-commercial', { buildingType: 'commercial', confidence: 'high', state: 'C' }],
    ['Store(s) & living quarters', { buildingType: 'commercial', mixedUse: true }],
    ['Automobile paint shop, garages, etc', { buildingType: 'commercial', confidence: 'medium' }],
    ['Churches & bible schools', { buildingType: 'institutional', confidence: 'high', state: 'C' }],
    ['Works yards', { buildingType: 'industrial', confidence: 'medium' }],
    ['Golf courses (includes public & private)', { buildingType: null, confidence: 'none', existing: 'principal', state: null }],
    ['Res. outbuilding only', { buildingType: null, existing: 'outbuilding_only', demolitionStructureHint: 'accessory', state: 'V' }],
    ['Vacant res. less than 2 acres', { buildingType: null, confidence: 'none', existing: 'none', state: 'V' }],
    ['Parks and playing fields', { existing: 'none' }],
  ];
  for (const [use, want] of cases) {
    it(use, () => expect(deriveFromParcel(withUse(use))).toMatchObject(want));
  }
  it('use beats zone: RD zone with "Single family dwelling" is a house', () => {
    expect(deriveFromParcel(withUse('Single family dwelling', { zone: 'RD1' })).buildingType).toBe('sfd');
  });
  it('strata kinds (m4): bare-land house, condo unit, commercial strata lot', () => {
    expect(deriveFromParcel(withUse('Single family dwelling', { is_strata_unit: true })).strataKind).toBe('bare_land');
    expect(deriveFromParcel(withUse('Duplex - strata side by side', { is_strata_unit: true })).strataKind).toBe('bare_land');
    const condo = deriveFromParcel(withUse('Strata-lot res. (condo)', { is_strata_unit: true, zone: 'RM2', ocp_designation: 'High-Rise' }));
    expect(condo).toMatchObject({ strataKind: 'unit', state: 'SU', codePartHint: 3 });
    expect(deriveFromParcel(withUse('Commercial strata lot', { is_strata_unit: true, zone: 'C2' }))).toMatchObject({ strataKind: 'commercial_unit', state: 'CU' });
    expect(deriveFromParcel(withUse('Single family dwelling')).strataKind).toBeNull();
  });
  it('parking stall and NOT ZONED notes', () => {
    expect(deriveFromParcel(withUse('Strata lot (parking residential)', { is_strata_unit: true })).parkingStall).toBe(true);
    expect(deriveFromParcel(withUse('Mf - high rise', { zone: 'NOT ZONED' })).notZoned).toBe(true);
  });
});

describe('Table B: zone fallback when the use is null', () => {
  const at = (zone: string, year: number | null = 1990) => deriveFromParcel(withUse(null, { zone, year_built: year }));
  it('zone families', () => {
    expect(['RS4', 'RD2', 'RG1', 'RM2', 'C2', 'AC1', 'CR1', 'PA2', 'PU1', 'M1', 'CU3', 'CD72', 'NOT ZONED', 'RS6/M1'].map(zoneFamily))
      .toEqual(['RS', 'RD', 'RG', 'RM', 'C', 'C', 'C', 'PA', 'PA', 'M', 'CU', 'CD', 'NZ', 'RS']);
    expect(zoneFamily(null)).toBeNull();
  });
  it('suggested types and confidence', () => {
    expect(at('RS5')).toMatchObject({ buildingType: 'sfd', confidence: 'medium', existing: 'principal' });
    expect(at('RD1')).toMatchObject({ buildingType: 'duplex', confidence: 'low' });
    expect(at('RG1')).toMatchObject({ buildingType: null, confidence: 'none' });
    expect(at('RM2')).toMatchObject({ buildingType: 'multi_family', confidence: 'medium' });
    expect(at('C2')).toMatchObject({ buildingType: 'commercial', confidence: 'medium' });
    expect(at('PA2')).toMatchObject({ buildingType: 'institutional' });
    expect(at('M1')).toMatchObject({ buildingType: 'commercial', confidence: 'low' });
    expect(at('CD43')).toMatchObject({ buildingType: null, newTypesAllowed: [] });
  });
  it('no year built and no use: whether a building exists is unknown', () => {
    expect(at('RS5', null).existing).toBeNull();
  });
  it('no parcel: nothing derived', () => {
    expect(deriveFromParcel(null)).toMatchObject({ buildingType: null, confidence: 'none', existing: null, state: null, zoneFamily: null });
  });
});

describe('Table C: allowed building-permit work', () => {
  it('vacant lot: no addition, alteration, repair, suite, deck or solar; new, retaining wall and power pole offered', () => {
    const w = allowedWork('V');
    for (const x of ['addition', 'alteration_interior', 'repair', 'secondary_suite', 'deck', 'solar', 'pool_new'] as const) expect(w).not.toContain(x);
    for (const x of ['new', 'retaining_wall', 'power_pole', 'building_move', 'temporary_building', 'garage_carport'] as const) expect(w).toContain(x);
    expect(workNeedsStaff('garage_carport', 'V')).toBe(true);
  });
  it('condo unit: interior work and repair, no new building, addition, pool or suite', () => {
    const w = allowedWork('SU');
    expect(w).toEqual(['alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'deck']);
    expect(workNeedsStaff('alteration_exterior', 'SU')).toBe(true);
    expect(workConflictsWithState('new', 'SU')).toBe(true);
  });
  it('house: everything but tenant improvement', () => {
    const w = allowedWork('H');
    expect(w).not.toContain('tenant_improvement');
    expect(w).toContain('secondary_suite');
    expect(w).toContain('new');
  });
  it('commercial unit: interior, exterior (staff), repair, tenant improvement', () => {
    expect(allowedWork('CU')).toEqual(['alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'tenant_improvement']);
  });
  it('demolition only is never offered (M4); unknown state offers the rest', () => {
    for (const s of ['V', 'H', 'D', 'SU', 'MF', 'C', 'CU', null] as const) expect(allowedWork(s)).not.toContain('demolition_only');
    expect(allowedWork(null)).toHaveLength(19);
  });
  it('M3: impossible building type × work pairs', () => {
    expect(workTypeConflict('secondary_suite', 'commercial')).toBe(true);
    expect(workTypeConflict('secondary_suite', 'accessory')).toBe(true);
    expect(workTypeConflict('secondary_suite', 'sfd')).toBe(false);
    expect(workTypeConflict('tenant_improvement', 'sfd')).toBe(true);
    expect(workTypeConflict('tenant_improvement', 'commercial')).toBe(false);
    expect(workTypeConflict(undefined, 'sfd')).toBe(false);
  });
  it('M2: new building types by zone; accessory never offered as a type', () => {
    const rs = deriveFromParcel(withUse('Single family dwelling', { zone: 'RS4' }));
    expect(allowedBuildingTypes('new', rs)).toEqual(['sfd', 'coach_house']);
    expect(allowedBuildingTypes('alteration_interior', rs)).not.toContain('accessory');
    expect(zoneMismatch('new', 'commercial', rs)).toBe(true);
    expect(zoneMismatch('new', 'sfd', rs)).toBe(false);
    expect(zoneMismatch('alteration_interior', 'commercial', rs)).toBe(false);
    const vacant = deriveFromParcel(withUse('Vacant res. less than 2 acres', { zone: 'RS3' }));
    expect(allowedBuildingTypes('new', vacant)).toEqual(['sfd']);
    const cd = deriveFromParcel(withUse(null, { zone: 'CD43' }));
    expect(allowedBuildingTypes('new', cd)).toEqual(BUILDING_TYPES.filter((t) => t !== 'accessory'));
  });
});

describe('Table D: "Where is the work?" on trade permits', () => {
  it('options by permit and whether a building exists', () => {
    expect(tradeWhereOptions('EL', 'principal')).toEqual(['existing_building', 'new_building', 'service_only']);
    expect(tradeWhereOptions('MECH', 'principal')).toEqual(['existing_building', 'new_building']);
    expect(tradeWhereOptions('EL', 'none')).toEqual(['new_building', 'service_only']);
    expect(tradeWhereOptions('SPR', 'none')).toEqual(['new_building']);
  });
  it('maps onto work so RENO and EL-011 keep working', () => {
    expect(tradeWork('existing_building')).toBe('alteration_interior');
    expect(tradeWork('new_building')).toBe('new');
    expect(tradeWork('service_only')).toBeUndefined();
  });
});

describe('demolition (C6, M5, m9)', () => {
  it('vacant lot: only accessory, garage, retaining wall, other', () => {
    expect(allowedDemolitionStructures('none')).toEqual(['garage_carport', 'accessory', 'retaining_wall', 'other']);
    expect(allowedDemolitionStructures('principal')).toContain('sfd');
  });
  it('structure hint from the use', () => {
    expect(deriveFromParcel(withUse('Single family dwelling')).demolitionStructureHint).toBe('sfd');
    expect(deriveFromParcel(withUse('Mf - apartment block')).demolitionStructureHint).toBe('multi_family');
    expect(deriveFromParcel(withUse('Churches & bible schools')).demolitionStructureHint).toBe('commercial');
  });
  it('m9: building type → demolition structure mapping', () => {
    expect(BUILDING_TYPES.map(demolitionStructureFor)).toEqual(['sfd', 'duplex', 'accessory', 'multi_family', 'commercial', 'commercial', 'commercial', 'accessory']);
  });
});

describe('Table F and C5: roles and homeowner permits', () => {
  it('roles by permit', () => {
    expect(allowedRoles('DEMO', undefined, undefined)).toEqual(['owner', 'demolition_contractor', 'agent']);
    expect(allowedRoles('EL', 'sfd', undefined)).toEqual(['owner', 'contractor', 'agent']);
    expect(allowedRoles('EL', 'commercial', undefined)).toContain('tenant');
    expect(allowedRoles('BP', 'sfd', 'alteration_interior')).not.toContain('tenant');
    expect(allowedRoles('BP', 'sfd', 'alteration_interior')).not.toContain('demolition_contractor');
    expect(allowedRoles('BP', 'commercial', 'tenant_improvement')).toContain('tenant');
    expect(allowedRoles('SPR', 'sfd', undefined)).toContain('architect_designer');
  });
  it('homeowner permits: own house, duplex or coach house only', () => {
    expect(homeownerAllowed('EL', 'owner', 'sfd', null)).toBe(true);
    expect(homeownerAllowed('MECH', 'owner', 'duplex', 'bare_land')).toBe(true);
    expect(homeownerAllowed('EL', 'owner', 'multi_family', null)).toBe(false);
    expect(homeownerAllowed('EL', 'owner', 'commercial', null)).toBe(false);
    expect(homeownerAllowed('EL', 'owner', 'sfd', 'unit')).toBe(false);
    expect(homeownerAllowed('EL', 'contractor', 'sfd', null)).toBe(false);
    expect(homeownerAllowed('SPR', 'owner', 'sfd', null)).toBe(false);
  });
});
