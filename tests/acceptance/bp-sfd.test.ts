/**
 * Building Permit: new SFD/duplex (BP-SFD) and SFD alterations (BP-ALT)
 * (matrix §2–3, RULES-CONTRACT §13.2, §4.2).
 */
import { describe, expect, it } from 'vitest';
import {
  COM_NEW3, P, P1989, P1990, SFD_ADD, SFD_INT, SFD_NEW,
  asks, doc, expectEv, fired, hasDoc, hasFee, hasNext, hasPermit, hasWarn, noDoc, noFee, noNext, noPermit, noWarn, notAsks, silent,
} from './helpers';
import type { Answers } from '../../src/rules/contract';

const sfd = (a: Answers): Answers => ({ permit: 'BP', building_type: 'sfd', applicant_role: 'owner', ...a });

describe('BP-SFD-001 housing form (S36)', () => {
  it('[+BP-SFD-001] new SFD: housing form, Planning', () =>
    expectEv(P, SFD_NEW, hasDoc('housing-form-new', { when: 'application', permit: 'BP', department: 'planning', flag: false, rows: ['BP-SFD-001'] })));
  it('[+BP-SFD-001] new duplex', () => expectEv(P, { ...SFD_NEW, building_type: 'duplex' }, hasDoc('housing-form-new', { rows: ['BP-SFD-001'] })));
  it('[-BP-SFD-001] SFD addition', () => expectEv(P, SFD_ADD, noDoc('housing-form-new'), silent('BP-SFD-001')));
  it('[-BP-SFD-001] new commercial building', () => expectEv(P, COM_NEW3, noDoc('housing-form-new')));
});

describe('BP-SFD-002 / BP-SFD-003 / BP-ALT-002 survey and site plan', () => {
  it('[+BP-SFD-002] [+BP-SFD-003] [-BP-ALT-002] SFD addition: survey and site plan, firm', () =>
    expectEv(P, SFD_ADD,
      hasDoc('site-survey', { when: 'application', permit: 'BP', flag: false, rows: ['BP-SFD-002'], notRows: ['BP-ALT-002'] }),
      hasDoc('site-plan', { when: 'application', flag: false, rows: ['BP-SFD-003'] }),
      silent('BP-ALT-002')));
  it('[+BP-SFD-002] [+BP-SFD-003] [+BP-ALT-002] SFD interior alteration: Q-SFD-1 (waivable)', () =>
    expectEv(P, SFD_INT,
      hasDoc('site-survey', { flag: { q: ['Q-SFD-1'], unsure: [] }, rows: ['BP-SFD-002', 'BP-ALT-002'] }),
      hasDoc('site-plan', { flag: { q: ['Q-SFD-1'], unsure: [] }, rows: ['BP-SFD-003', 'BP-ALT-002'] })));
  it('[+BP-ALT-002] SFD repair', () => expectEv(P, sfd({ work: 'repair' }), hasDoc('site-survey', { rows: ['BP-ALT-002'] })));
  it('[-BP-SFD-002] [-BP-SFD-003] commercial interior alteration', () =>
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'alteration_interior', code_part: 9 }, noDoc('site-survey'), noDoc('site-plan'),
      silent('BP-SFD-002'), silent('BP-SFD-003')));
  it('[-BP-SFD-002] electrical permit', () => expectEv(P, { permit: 'EL', building_type: 'sfd' }, noDoc('site-survey')));
  // Spec review S2: the matrix "Applies to" for BP-SFD-002/003 is BP-SFD, BP-CH, BP-SFD-ALT (SFD_SCOPE).
  // Applicant review M9: a deck or pool gets a site plan (BP-SFD-003, flagged: the row's "Applies to" may
  // not cover it), but still no survey.
  it('[-BP-SFD-002] [+BP-SFD-003] deck on an SFD lot: no survey (BP-ACC-003 asks only when trees are cut); site plan flagged', () =>
    expectEv(P, sfd({ work: 'deck', protected_trees_to_cut: 'no' }), noDoc('site-survey'), silent('BP-SFD-002'), hasDoc('site-plan', { flag: true, rows: ['BP-SFD-003'] })));
  it('[-BP-SFD-002] [-BP-SFD-003] solar panels on an SFD lot', () =>
    expectEv(P, sfd({ work: 'solar', solar_type: 'pv' }), noDoc('site-survey'), silent('BP-SFD-002'), silent('BP-SFD-003')));
  it('[+BP-SFD-002] [+BP-SFD-003] new coach house', () =>
    expectEv(P, sfd({ building_type: 'coach_house', work: 'new' }), hasDoc('site-survey', { rows: ['BP-SFD-002'] }), hasDoc('site-plan', { rows: ['BP-SFD-003'] })));
});

describe('BP-SFD-004..006 drawings', () => {
  it('[+BP-SFD-004] [+BP-SFD-006] [-BP-SFD-005] interior alteration: floor plans and sections, no elevations', () =>
    expectEv(P, SFD_INT,
      hasDoc('floor-roof-plans', { when: 'application', flag: false, rows: ['BP-SFD-004'] }),
      hasDoc('cross-sections', { flag: false, rows: ['BP-SFD-006'] }),
      noDoc('elevations')));
  it('[+BP-SFD-005] exterior alteration: elevations', () =>
    expectEv(P, sfd({ work: 'alteration_exterior' }), hasDoc('elevations', { when: 'application', flag: false, rows: ['BP-SFD-005'] })));
  it('[+BP-SFD-004] [+BP-SFD-005] [+BP-SFD-006] new coach house', () =>
    expectEv(P, { permit: 'BP', building_type: 'coach_house', work: 'new' }, hasDoc('floor-roof-plans'), hasDoc('elevations'), hasDoc('cross-sections')));
  it('[-BP-SFD-004] [-BP-SFD-005] [+BP-SFD-006] SFD lot, new pool (outside SFD_SCOPE): cross sections flagged (M9)', () =>
    expectEv(P, sfd({ work: 'pool_new' }), noDoc('floor-roof-plans'), noDoc('elevations'), hasDoc('cross-sections', { flag: true, rows: ['BP-SFD-006'] })));
  it('[-BP-SFD-004] new accessory building', () =>
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new' }, noDoc('floor-roof-plans'), silent('BP-SFD-004')));
  it('[+BP-SFD-004] [+BP-SFD-006] SFD deck: plans and cross sections, flagged (M9)', () =>
    expectEv(P, sfd({ work: 'deck' }), hasDoc('cross-sections', { flag: true, rows: ['BP-SFD-006'] }), hasDoc('floor-roof-plans', { flag: true, rows: ['BP-SFD-004'] })));
  it('[-BP-SFD-006] SFD solar panels', () => expectEv(P, sfd({ work: 'solar', solar_type: 'pv' }), noDoc('cross-sections'), silent('BP-SFD-006')));
});

describe('BP-SFD-007 / BP-ALT-004 structural', () => {
  it('[+BP-SFD-007] new SFD: structural drawings and rp:structural', () =>
    expectEv(P, SFD_NEW,
      hasDoc('structural-drawings', { when: 'application', flag: false, rows: ['BP-SFD-007'] }),
      hasDoc('rp:structural', { when: 'application', permit: 'BP', flag: false, rows: ['BP-SFD-007', 'BP-SFD-011'] })));
  it('[+BP-SFD-007] [+BP-ALT-004] interior alteration with a structural change', () =>
    expectEv(P, { ...SFD_INT, structural_change: 'yes' },
      hasDoc('structural-drawings', { rows: ['BP-SFD-007'] }), hasDoc('rp:structural', { rows: ['BP-SFD-007', 'BP-ALT-004'] })));
  it('[+BP-ALT-004] structural change "unknown": flagged with structural_change', () =>
    expectEv(P, { ...SFD_INT, structural_change: 'unknown' }, hasDoc('rp:structural', { flag: { q: [], unsure: ['structural_change'] } })));
  it('[-BP-SFD-007] [-BP-ALT-004] interior alteration, no structural change', () =>
    expectEv(P, { ...SFD_INT, structural_change: 'no' }, noDoc('structural-drawings'), noDoc('rp:structural'), silent('BP-SFD-007'), silent('BP-ALT-004')));
  it('[-BP-SFD-007] new commercial: no S01 structural drawings item', () => expectEv(P, COM_NEW3, noDoc('structural-drawings'), silent('BP-SFD-007')));
  it('structural_change is asked for SFD alterations only', () => {
    expectEv(P, SFD_INT, asks('structural_change', { rows: ['BP-SFD-007'] }));
    expectEv(P, SFD_NEW, notAsks('structural_change'));
  });
});

describe('BP-SFD-008 / BP-ALT-005 addition over 55 m² (boundary)', () => {
  it('[+BP-SFD-008] [+BP-ALT-005] addition 56 m²: rp:structural and Schedule A', () =>
    expectEv(P, { ...SFD_ADD, addition_area_m2: 56 },
      hasDoc('rp:structural', { flag: false, rows: ['BP-SFD-008', 'BP-ALT-005'] }),
      hasDoc('schedule-a', { when: 'application', flag: false, rows: ['BP-SFD-008'] })));
  it('[-BP-SFD-008] [-BP-ALT-005] addition exactly 55 m²', () =>
    expectEv(P, { ...SFD_ADD, addition_area_m2: 55, structural_change: 'no' }, silent('BP-SFD-008'), silent('BP-ALT-005'), noDoc('rp:structural')));
  it('[-BP-SFD-008] [-BP-ALT-005] addition area not entered', () =>
    expectEv(P, { ...SFD_ADD, structural_change: 'no' }, silent('BP-SFD-008'), silent('BP-ALT-005'), asks('addition_area_m2', { answered: false })));
  it('[+BP-SFD-008] new SFD (Part 9)', () => expectEv(P, SFD_NEW, hasDoc('schedule-a', { rows: ['BP-SFD-008'] })));
  it('[-BP-SFD-008] declared Part 3 house', () => expectEv(P, { ...SFD_NEW, code_part: 3 }, silent('BP-SFD-008')));
});

describe('BP-SFD-009 geotechnical (BP-ACC-002 modifier)', () => {
  it('[+BP-SFD-009] [-BP-ACC-002] new SFD Part 9: rp:geotechnical', () =>
    expectEv(P, SFD_NEW, hasDoc('rp:geotechnical', { flag: false, rows: ['BP-SFD-009'] })));
  it('[+BP-SFD-009] addition with excavation steeper than 1:1 to the property line', () =>
    expectEv(P, { ...SFD_ADD, excavation: 'yes', excavation_exceeds_1to1_to_property_line: 'yes' }, hasDoc('rp:geotechnical', { rows: ['BP-SFD-009'] })));
  it('[+BP-ACC-002] [-BP-SFD-009] new accessory building: modifier removes the geotechnical RP and BP-SFD-008', () =>
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new', construction_value: 40_000 },
      noDoc('rp:geotechnical'), silent('BP-SFD-009'), silent('BP-SFD-008'), silent('BP-ACC-002')));
  it('[-BP-SFD-009] addition without steep excavation', () =>
    expectEv(P, { ...SFD_ADD, excavation: 'yes', excavation_exceeds_1to1_to_property_line: 'no' }, noDoc('rp:geotechnical'), silent('BP-SFD-009')));
});

describe('BP-SFD-010 site class letter', () => {
  it('[+BP-SFD-010] new SFD: Q-SFD-2', () =>
    expectEv(P, SFD_NEW, hasDoc('site-class-letter', { when: 'application', flag: { q: ['Q-SFD-2'], unsure: [] }, rows: ['BP-SFD-010'] })));
  it('[-BP-SFD-010] SFD addition', () => expectEv(P, SFD_ADD, noDoc('site-class-letter')));
});

describe('BP-SFD-011 declared registered professionals; Schedule A fallback; BP-SFD-035 Schedules C', () => {
  it('[+BP-SFD-011] [+BP-SFD-035] declared mechanical engineer on an interior alteration', () =>
    expectEv(P, { ...SFD_INT, structural_change: 'no', registered_professionals: ['mechanical'] },
      hasDoc('rp:mechanical', { when: 'application', permit: 'BP', flag: false, rows: ['BP-SFD-011'] }),
      // No row in §4.2 contributes to schedule-a here: single flagged fallback contribution BP-SFD-011.
      hasDoc('schedule-a', { flag: { q: [], unsure: [] }, rows: ['BP-SFD-011'] }),
      hasDoc('schedules-c', { when: 'beforeInspection', rows: ['BP-SFD-035'] })));
  it('[-BP-SFD-011] MF/commercial form: BP-MFC-007 instead of BP-SFD-011', () =>
    expectEv(P, { ...COM_TI9(), registered_professionals: ['electrical'] },
      hasDoc('rp:electrical', { rows: ['BP-MFC-007'], notRows: ['BP-SFD-011'] }), silent('BP-SFD-011')));
  it('[-BP-SFD-011] [-BP-SFD-035] no professionals at all', () =>
    expectEv(P, { ...SFD_INT, structural_change: 'no' }, silent('BP-SFD-011'), noDoc('schedule-a'), noDoc('schedules-c'), silent('BP-SFD-035')));
  it('[-BP-SFD-035] Part 3 building: no Schedules C-A/C-B', () => expectEv(P, COM_NEW3, noDoc('schedules-c'), silent('BP-SFD-035')));
  // Spec review S1: the matrix "Applies to" for BP-SFD-035 is "Part 9 BP".
  it('[+SPR-002] [-BP-SFD-035] sprinkler-only permit: rp:fire_suppression but no BP Schedules C', () =>
    expectEv(P, { permit: 'SPR', sprinkler_heads_new_or_relocated: 30 }, hasDoc('rp:fire_suppression', { permit: 'SPR' }), noDoc('schedules-c'), silent('BP-SFD-035')));
  it('every rp:* item on an S01 application carries BP-SFD-011 as context', () => {
    const e = expectEv(P, SFD_NEW);
    const rps = e.documents.filter((d) => d.id.startsWith('rp:'));
    expect(rps.length).toBeGreaterThanOrEqual(4);
    for (const d of rps) expect(d.rowIds, d.id).toContain('BP-SFD-011');
  });
});

function COM_TI9(): Answers {
  return { permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', code_part: 9, construction_value: 100_000 };
}

describe('BP-SFD-012 / BP-ALT-006 / BP-SFD-013 building envelope (46 m² boundary)', () => {
  it('[+BP-SFD-012] new SFD: rp:building_envelope, firm', () =>
    expectEv(P, SFD_NEW, hasDoc('rp:building_envelope', { flag: false, rows: ['BP-SFD-012'] })));
  it('[+BP-SFD-012] [+BP-ALT-006] addition 47 m²', () =>
    expectEv(P, { ...SFD_ADD, addition_area_m2: 47 }, hasDoc('rp:building_envelope', { flag: false, rows: ['BP-SFD-012', 'BP-ALT-006'] })));
  it('[-BP-SFD-012] [-BP-ALT-006] addition exactly 46 m²', () =>
    expectEv(P, { ...SFD_ADD, addition_area_m2: 46 }, noDoc('rp:building_envelope'), silent('BP-SFD-012'), silent('BP-ALT-006')));
  it('[+BP-SFD-012] [+BP-ALT-006] interior alteration area 47 m²: Q-SFD-5', () =>
    expectEv(P, { ...SFD_INT, alteration_area_m2: 47 }, hasDoc('rp:building_envelope', { flag: { q: ['Q-SFD-5'], unsure: [] } })));
  it('[-BP-ALT-006] interior alteration area 46 m²', () =>
    expectEv(P, { ...SFD_INT, alteration_area_m2: 46 }, noDoc('rp:building_envelope'), silent('BP-ALT-006')));
  it('[+BP-ALT-006] non-prescriptive envelope on an alteration', () =>
    expectEv(P, { ...SFD_INT, envelope_nonprescriptive: 'yes' }, hasDoc('rp:building_envelope', { flag: false, rows: ['BP-ALT-006'] })));
  it('[+BP-SFD-012] Part 3 MF/commercial', () => expectEv(P, COM_NEW3, hasDoc('rp:building_envelope', { rows: ['BP-SFD-012'] })));
  it('[+BP-SFD-012] more than one dwelling unit (Part 9 multi-family addition)', () =>
    expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'addition', code_part: 9, new_dwelling_units: 2 }, hasDoc('rp:building_envelope', { rows: ['BP-SFD-012'] })));
  it('[+BP-SFD-013] [-BP-SFD-012] deck with no roof overhangs (Part 9)', () =>
    expectEv(P, sfd({ work: 'deck', no_roof_overhangs: 'yes' }), hasDoc('rp:building_envelope', { flag: false, rows: ['BP-SFD-013'], notRows: ['BP-SFD-012'] })));
  it('[-BP-SFD-013] roof overhangs present', () => expectEv(P, sfd({ work: 'deck', no_roof_overhangs: 'no' }), noDoc('rp:building_envelope'), silent('BP-SFD-013')));
});

describe('BP-SFD-014 / BP-SFD-015 energy', () => {
  it('[+BP-SFD-014] new SFD: Step Code documents', () =>
    expectEv(P, SFD_NEW, hasDoc('step-code', { when: 'application', flag: false, rows: ['BP-SFD-014'] }), noDoc('passive-house')));
  it('[+BP-SFD-015] [-BP-SFD-014] Passive House path: PH documents and F-BP-R4 context', () =>
    expectEv(P, { ...SFD_NEW, energy_path: 'passive_house' },
      noDoc('step-code'), silent('BP-SFD-014'),
      hasDoc('passive-house', { when: 'application', flag: false, rows: ['BP-SFD-015'] }),
      hasFee('F-BP-R4', { amount: null, kind: 'reduction', payable: 'issuance', inputs: { rate: 0.1 }, rows: ['F-BP-R4', 'BP-SFD-015'] })));
  it('[-BP-SFD-015] step code path: no PH documents, no F-BP-R4', () =>
    expectEv(P, { ...SFD_NEW, energy_path: 'step_code' }, noDoc('passive-house'), noFee('F-BP-R4')));
  it('[-BP-SFD-014] new accessory building', () => expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new' }, noDoc('step-code')));
  it('[-BP-SFD-014] Part 3 new building', () => expectEv(P, COM_NEW3, silent('BP-SFD-014')));
});

describe('BP-SFD-016 / BP-SFD-033 / BP-SFD-034 / BP-SFD-036 / BP-SFD-037 guidance', () => {
  it('[+BP-SFD-016] [+BP-SFD-033] new building: energy target, occupancy certificate', () =>
    expectEv(P, SFD_NEW,
      hasWarn('energy-target', { severity: 'info', rows: ['BP-SFD-016'] }),
      hasNext('occupancy-certificate', { when: 'beforeOccupancy', rows: ['BP-SFD-033'] })));
  it('[-BP-SFD-016] [-BP-SFD-033] addition', () => expectEv(P, SFD_ADD, noWarn('energy-target'), noNext('occupancy-certificate')));
  it('[+BP-SFD-034] [+BP-SFD-037] any BP: contractor list, climatic data (flagged)', () =>
    // m4: the climatic-data note is for work outside or in the structure, so an addition, not an interior alteration.
    expectEv(P, SFD_ADD,
      hasNext('contractor-list', { when: 'beforeOccupancy', rows: ['BP-SFD-034'] }),
      hasWarn('climatic-data', { severity: 'info', flag: true, rows: ['BP-SFD-037'] })));
  it('[-BP-SFD-034] [-BP-SFD-037] electrical permit', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd' }, noNext('contractor-list'), noWarn('climatic-data')));
  it('[+BP-SFD-036] new SFD: zoning pre-check, Q-ZON-1', () =>
    expectEv(P, SFD_NEW, hasWarn('zoning-precheck', { severity: 'info', flag: { q: ['Q-ZON-1'] }, rows: ['BP-SFD-036'] })));
  it('[+BP-SFD-036] duplex addition', () => expectEv(P, { ...SFD_ADD, building_type: 'duplex' }, hasWarn('zoning-precheck')));
  it('[-BP-SFD-036] new coach house; SFD interior alteration', () => {
    expectEv(P, { permit: 'BP', building_type: 'coach_house', work: 'new' }, noWarn('zoning-precheck'));
    expectEv(P, SFD_INT, noWarn('zoning-precheck'));
  });
});

describe('BP-SFD-017 / BP-SFD-020 stormwater', () => {
  it('[+BP-SFD-017] [+BP-SFD-020] new SFD: SWMP, civil RP, as-builts, firm', () =>
    expectEv(P, SFD_NEW,
      hasDoc('swmp', { when: 'application', department: 'land_development', flag: false, rows: ['BP-SFD-017'] }),
      hasDoc('rp:civil_stormwater', { flag: false, rows: ['BP-SFD-017'] }),
      hasDoc('stormwater-as-built', { when: 'beforeInspection', department: 'land_development', flag: false, rows: ['BP-SFD-020'] })));
  it('[+BP-SFD-017] [+BP-SFD-020] SFD addition: Q-LD-1', () =>
    expectEv(P, SFD_ADD,
      hasDoc('swmp', { flag: { q: ['Q-LD-1'], unsure: [] } }),
      hasDoc('rp:civil_stormwater', { flag: { q: ['Q-LD-1'], unsure: [] } }),
      hasDoc('stormwater-as-built', { flag: { q: ['Q-LD-1'], unsure: [] } })));
  it('[-BP-SFD-017] [-BP-SFD-020] new coach house', () =>
    expectEv(P, { permit: 'BP', building_type: 'coach_house', work: 'new' }, noDoc('swmp'), noDoc('stormwater-as-built'), silent('BP-SFD-017')));
  it('[-BP-SFD-020] new multi-family: SWMP via BP-MFC-026 only, no as-built', () =>
    expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3 }, hasDoc('swmp', { notRows: ['BP-SFD-017'] }), noDoc('stormwater-as-built')));
});

describe('BP-SFD-018 / BP-SFD-019 / BP-SFD-024 / BP-SFD-025', () => {
  it('[+BP-SFD-018] pumped stormwater', () =>
    expectEv(P, { ...SFD_NEW, stormwater_pumped: 'yes' }, hasDoc('stormwater-pump-covenant', { when: 'beforeIssuance', department: 'land_development', flag: false, rows: ['BP-SFD-018'] })));
  it('[-BP-SFD-018] gravity drainage', () => expectEv(P, { ...SFD_NEW, stormwater_pumped: 'no' }, noDoc('stormwater-pump-covenant')));
  it('[+BP-SFD-019] infiltration system', () =>
    expectEv(P, { ...SFD_NEW, infiltration_system: 'yes' }, hasDoc('infiltration-design', { when: 'application', permit: 'BP', department: 'land_development', rows: ['BP-SFD-019'] })));
  it('[-BP-SFD-019] no infiltration', () => expectEv(P, { ...SFD_NEW, infiltration_system: 'no' }, noDoc('infiltration-design')));
  it('[+BP-SFD-024] work on District land: boulevard plans', () =>
    expectEv(P, { ...SFD_ADD, work_on_district_land: 'yes' }, hasDoc('boulevard-plans', { when: 'application', department: 'land_development', flag: false, rows: ['BP-SFD-024'] })));
  it('[-BP-SFD-024] none', () => expectEv(P, { ...SFD_ADD, work_on_district_land: 'no' }, noDoc('boulevard-plans')));
  it('[+BP-SFD-025] new SFD: site servicing plan', () =>
    expectEv(P, SFD_NEW, hasDoc('site-servicing-plan', { when: 'application', department: 'land_development', flag: false, rows: ['BP-SFD-025'] })));
  it('[-BP-SFD-025] new accessory building; SFD addition', () => {
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new' }, noDoc('site-servicing-plan'));
    expectEv(P, SFD_ADD, noDoc('site-servicing-plan'));
  });
});

describe('BP-SFD-021 ESC plan', () => {
  it('[+BP-SFD-021] new building: firm', () =>
    expectEv(P, SFD_NEW, hasDoc('esc-plan', { when: 'application', permit: 'BP', department: 'land_development', flag: false, rows: ['BP-SFD-021'] })));
  it('[+BP-SFD-021] addition with excavation: flagged (medium), no Q', () =>
    expectEv(P, { ...SFD_ADD, excavation: 'yes' }, hasDoc('esc-plan', { flag: { q: [], unsure: [] } })));
  it('[-BP-SFD-021] interior alteration without excavation', () => expectEv(P, { ...SFD_INT, excavation: 'no' }, noDoc('esc-plan'), silent('BP-SFD-021')));
});

describe('BP-SFD-022 / BP-ALT-008 traffic management plan ($500,000 boundary)', () => {
  it('[+BP-SFD-022] new SFD at exactly $500,000: Q-LD-2, minor TMP fee $565', () =>
    expectEv(P, { ...SFD_NEW, construction_value: 500_000 },
      hasDoc('tmp', { when: 'application', department: 'land_development', flag: { q: ['Q-LD-2'], unsure: [] }, rows: ['BP-SFD-022'] }),
      hasFee('F-LD-1:TMP', { amount: 565 })));
  it('[+BP-SFD-022] new SFD at $500,001: firm, major fee $1,130', () =>
    expectEv(P, { ...SFD_NEW, construction_value: 500_001 }, hasDoc('tmp', { flag: false }), hasFee('F-LD-1:TMP', { amount: 1130 })));
  it('[+BP-SFD-022] new SFD with no value entered: Q-LD-2', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'new' }, hasDoc('tmp', { flag: { qIncl: ['Q-LD-2'] } })));
  it('[+BP-SFD-022] [+BP-ALT-008] SFD addition over $500,000: firm', () =>
    expectEv(P, { ...SFD_ADD, construction_value: 500_001 }, hasDoc('tmp', { flag: false, rows: ['BP-SFD-022', 'BP-ALT-008'] })));
  it('[-BP-SFD-022] [-BP-ALT-008] SFD addition at exactly $500,000', () =>
    expectEv(P, { ...SFD_ADD, construction_value: 500_000 }, noDoc('tmp'), noFee('F-LD-1:TMP'), silent('BP-SFD-022'), silent('BP-ALT-008')));
  it('[+BP-SFD-022] [-BP-ALT-008] commercial alteration over $500,000 (not an SFD alteration)', () =>
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'alteration_exterior', code_part: 9, construction_value: 600_000 },
      hasDoc('tmp', { rows: ['BP-SFD-022'], notRows: ['BP-ALT-008'] })));
});

describe('BP-SFD-023 driveway', () => {
  it('[+BP-SFD-023] new SFD: flagged (inferred)', () =>
    expectEv(P, SFD_NEW, hasDoc('driveway-plan', { when: 'application', department: 'land_development', flag: { q: [], unsure: [] }, rows: ['BP-SFD-023'] })));
  it('[+BP-SFD-023] addition with driveway change: firm', () =>
    expectEv(P, { ...SFD_ADD, driveway_change: 'yes' }, hasDoc('driveway-plan', { flag: false })));
  it('[-BP-SFD-023] addition, no driveway change', () => expectEv(P, { ...SFD_ADD, driveway_change: 'no' }, noDoc('driveway-plan')));
  it('[-BP-SFD-023] new commercial', () => expectEv(P, COM_NEW3, noDoc('driveway-plan')));
});

describe('BP-SFD-026 / BP-SFD-027 landscaping', () => {
  it('[+BP-SFD-026] [+BP-SFD-027] new SFD: plan firm, estimate flagged (medium), landscape security unpriced', () =>
    expectEv(P, SFD_NEW,
      hasDoc('landscape-plan', { when: 'application', department: 'planning', flag: false, rows: ['BP-SFD-026'] }),
      hasDoc('landscape-estimate', { when: 'application', department: 'planning', flag: { q: [], unsure: [] }, rows: ['BP-SFD-027'] }),
      hasFee('F-DEP-6', { amount: null, kind: 'deposit', rows: ['F-DEP-6', 'BP-SFD-027'] })));
  it('[+BP-SFD-026] [+BP-SFD-027] new duplex: Q-SFD-3', () =>
    expectEv(P, { ...SFD_NEW, building_type: 'duplex' },
      hasDoc('landscape-plan', { flag: { q: ['Q-SFD-3'], unsure: [] } }),
      hasDoc('landscape-estimate', { flag: { q: ['Q-SFD-3'], unsure: [] } })));
  it('[-BP-SFD-026] [-BP-SFD-027] SFD addition', () => expectEv(P, SFD_ADD, noDoc('landscape-plan'), noDoc('landscape-estimate'), noFee('F-DEP-6')));
  it('[-BP-SFD-026] new multi-family', () => expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3 }, noDoc('landscape-plan')));
});

describe('BP-SFD-028 grinder pump', () => {
  it('[+BP-SFD-028] grinder pump: info, Q-SFD-4', () =>
    expectEv(P, { ...SFD_NEW, grinder_pump: 'yes' },
      hasWarn('grinder-pump', { severity: 'info', flag: { q: ['Q-SFD-4'] }, rows: ['BP-SFD-028'] }),
      asks('grinder_pump', { rows: ['BP-SFD-028'] })));
  it('[-BP-SFD-028] no grinder pump', () => expectEv(P, { ...SFD_NEW, grinder_pump: 'no' }, noWarn('grinder-pump'), silent('BP-SFD-028')));
});

describe('BP-SFD-029 sprinkler permit for new dwellings', () => {
  it('[+BP-SFD-029] new SFD: related SPR permit, Fire, firm', () =>
    expectEv(P, SFD_NEW, hasPermit('SPR', { role: 'related', issuer: 'district', department: 'fire', flag: false, rows: ['BP-SFD-029', 'SPR-001'] })));
  it('[+BP-SFD-029] new coach house: Q-FIRE-1', () =>
    expectEv(P, { permit: 'BP', building_type: 'coach_house', work: 'new' }, hasPermit('SPR', { flag: { q: ['Q-FIRE-1'], unsure: [] } })));
  it('[-BP-SFD-029] new accessory building; SFD addition', () => {
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new' }, noPermit('SPR'));
    expectEv(P, SFD_ADD, noPermit('SPR'), silent('BP-SFD-029'));
  });
});

describe('BP-SFD-030 SFD damage deposit', () => {
  it('[+BP-SFD-030] SFD addition, V = 400,000: F-DEP-2 = max(2,500, 0.0075 × 400,000 = 3,000) = 3,000', () =>
    expectEv(P, { ...SFD_ADD, construction_value: 400_000 }, hasFee('F-DEP-2', { amount: 3000, kind: 'deposit', payable: 'issuance', flag: false, rows: ['F-DEP-2', 'BP-SFD-030', 'BP-ALL-017'] })));
  it('[-BP-SFD-030] SFD garage (rule #6, BP-ACC-004) and accessory building (F-DEP-3)', () => {
    expectEv(P, sfd({ work: 'garage_carport', construction_value: 60_000 }), hasFee('F-DEP-2', { notRows: ['BP-SFD-030'] }), silent('BP-SFD-030'));
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new', construction_value: 40_000 }, noFee('F-DEP-2'), silent('BP-SFD-030'));
  });
});

describe('BP-SFD-031 demolition with the BP; BP-SFD-032 site questions', () => {
  it('[+BP-SFD-031] new SFD replacing a house: related DEMO permit and recycling report', () =>
    expectEv(P, { ...SFD_NEW, demolish_existing: 'yes', demolition_structure: 'sfd' },
      hasPermit('DEMO', { role: 'related', issuer: 'district', department: 'permits_inspections', rows: ['BP-SFD-031', 'DEMO-001'] }),
      hasNext('demolition-recycling-report', { rows: ['BP-SFD-031', 'DEMO-012'] })));
  it('[-BP-SFD-031] separate demolition permit (isDEMO)', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd' }, silent('BP-SFD-031')));
  it('[-BP-SFD-031] new SFD, not demolishing', () =>
    expectEv(P, { ...SFD_NEW, demolish_existing: 'no' }, noPermit('DEMO'), silent('BP-SFD-031'), asks('demolish_existing', { rows: ['DEMO-001'] })));
  it('[+BP-SFD-032] BP: creek and top-of-bank questions; DPA fallbacks when no parcel', () => {
    expectEv(P, SFD_ADD, asks('creek_on_site', { rows: ['BP-SFD-032'] }), asks('within_15m_top_of_bank'), notAsks('wildfire_dpa'), notAsks('foreshore_dpa'));
    expectEv(null, SFD_ADD, asks('wildfire_dpa', { rows: ['BP-SFD-032'] }), asks('foreshore_dpa', { rows: ['BP-SFD-032'] }));
  });
  it('[-BP-SFD-032] electrical permit: no site questions', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd' }, notAsks('creek_on_site'), notAsks('within_15m_top_of_bank')));
});

describe('BP-ALT-001 / BP-ALT-003 / BP-ALT-007', () => {
  it('[+BP-ALT-001] SFD alteration: application form cites BP-ALT-001', () =>
    expectEv(P, SFD_INT, hasDoc('application-form', { rows: ['BP-ALL-001', 'BP-ALT-001'], flag: true }) /* C1: generated, flagged */));
  it('[-BP-ALT-001] new SFD', () => expectEv(P, SFD_NEW, hasDoc('application-form', { notRows: ['BP-ALT-001'] }), silent('BP-ALT-001')));
  it('[+BP-ALT-003] SFD alteration, built 1989: hazmat survey and clearance cite BP-ALT-003', () =>
    expectEv(P1989, SFD_INT, hasDoc('hazmat-survey', { flag: false, rows: ['BP-ALT-003', 'BP-ALL-019'] }), hasDoc('hazmat-clearance-letter', { rows: ['BP-ALT-003'] })));
  it('[-BP-ALT-003] SFD alteration, built 1990', () => expectEv(P1990, SFD_INT, noDoc('hazmat-survey'), silent('BP-ALT-003')));
  it('[-BP-ALT-003] new SFD on a pre-1990 lot, existing house kept', () =>
    expectEv(P1989, { ...SFD_NEW, demolish_existing: 'no' }, noDoc('hazmat-survey'), silent('BP-ALT-003')));
  it('[+BP-ALT-007] SFD addition: Step Code documents, Q-SFD-6', () =>
    expectEv(P, SFD_ADD, hasDoc('step-code', { flag: { q: ['Q-SFD-6'], unsure: [] }, rows: ['BP-ALT-007'] })));
  it('[-BP-ALT-007] SFD interior alteration', () => expectEv(P, SFD_INT, noDoc('step-code'), silent('BP-ALT-007')));
  it('alteration area is asked for SFD alterations; addition area for additions', () => {
    expectEv(P, SFD_INT, asks('alteration_area_m2', { rows: ['BP-ALT-006'] }), notAsks('addition_area_m2'));
    expectEv(P, SFD_ADD, asks('addition_area_m2', { rows: ['BP-ALT-005'] }));
  });
  it('rp:structural is a single merged item even when several rows add it', () => {
    const e = expectEv(P, { ...SFD_ADD, addition_area_m2: 80, structural_change: 'yes' }, fired('BP-ALT-005'));
    expect(e.documents.filter((d) => d.id === 'rp:structural').length).toBe(1);
    expect(doc(e, 'rp:structural')?.rowIds).toEqual(expect.arrayContaining(['BP-SFD-008', 'BP-ALT-004', 'BP-ALT-005', 'BP-SFD-007']));
  });
});
