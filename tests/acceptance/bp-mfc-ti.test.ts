/**
 * Building Permit: multi-family, commercial, institutional (BP-MFC) and tenant
 * improvements (BP-TI) (matrix §11–12, RULES-CONTRACT §13.5).
 */
import { describe, expect, it } from 'vitest';
import {
  COM_NEW3, COM_TI9, MF_NEW3, P, P1989, P1990, PSTRATA, SFD_NEW, SFD_INT, parcel,
  asks, doc, expectEv, hasDoc, hasFee, hasNext, hasWarn, noDoc, noFee, noNext, noWarn, notAsks, silent,
} from './helpers';
import { DISCIPLINES, type Answers } from '../../src/rules/contract';

const com = (a: Answers): Answers => ({ permit: 'BP', building_type: 'commercial', applicant_role: 'owner', ...a });
const mf = (a: Answers): Answers => ({ permit: 'BP', building_type: 'multi_family', applicant_role: 'owner', ...a });
const S32_DISCIPLINES = ['architectural', 'structural', 'mechanical', 'plumbing', 'fire_suppression', 'electrical', 'geotechnical', 'landscaping'] as const;

describe('BP-MFC-001 / BP-TI-001 S32 application form', () => {
  it('[+BP-MFC-001] [-BP-TI-001] new commercial building', () =>
    expectEv(P, COM_NEW3, hasDoc('application-form', { flag: true, rows: ['BP-ALL-001', 'BP-MFC-001'], notRows: ['BP-TI-001'] }) /* C1: generated, flagged */));
  it('[+BP-MFC-001] [+BP-TI-001] tenant improvement', () =>
    expectEv(P, COM_TI9, hasDoc('application-form', { rows: ['BP-MFC-001', 'BP-TI-001'] })));
  it('[+BP-MFC-001] [+BP-TI-001] TI declared on an SFD building type still uses S32', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'tenant_improvement' }, hasDoc('application-form', { rows: ['BP-MFC-001', 'BP-TI-001'] })));
  it('[-BP-MFC-001] [-BP-TI-001] new SFD', () => expectEv(P, SFD_NEW, silent('BP-MFC-001'), silent('BP-TI-001')));
});

describe('BP-MFC-002 new multi-family housing form', () => {
  it('[+BP-MFC-002] new multi-family with units', () =>
    expectEv(P, MF_NEW3, hasDoc('housing-form-mf', { when: 'application', department: 'planning', flag: false, rows: ['BP-MFC-002'] }), asks('new_dwelling_units')));
  it('[+BP-MFC-002] commercial building adding one dwelling unit', () =>
    expectEv(P, { ...COM_NEW3, new_dwelling_units: 1 }, hasDoc('housing-form-mf')));
  it('[-BP-MFC-002] commercial with no units; units = 0', () => {
    expectEv(P, COM_NEW3, noDoc('housing-form-mf'));
    expectEv(P, { ...COM_NEW3, new_dwelling_units: 0 }, noDoc('housing-form-mf'), silent('BP-MFC-002'));
  });
});

describe('BP-MFC-003 / BP-MFC-024 Part 3 professionals', () => {
  it('[+BP-MFC-003] [+BP-MFC-024] Part 3 new commercial: all eight S32 RP disciplines, drawings, geotech, Schedule A', () => {
    const e = expectEv(P, COM_NEW3,
      hasDoc('mfc-drawing-sets', { rows: ['BP-MFC-003', 'BP-MFC-021'] }),
      hasDoc('geotechnical-report', { rows: ['BP-MFC-003', 'BP-MFC-036'] }),
      hasDoc('schedule-a', { rows: ['BP-MFC-003'], flag: false }));
    for (const d of S32_DISCIPLINES) {
      expect(doc(e, `rp:${d}`)?.rowIds, d).toEqual(expect.arrayContaining(['BP-MFC-024', 'BP-MFC-007']));
      expect(doc(e, `rp:${d}`)?.staffToConfirm, d).toBe(false);
      expect(doc(e, `rp:${d}`)?.permit, d).toBe('BP');
    }
  });
  it('[+BP-MFC-024] code part not declared: defaults to Part 3, flagged with code_part', () =>
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'new', construction_value: 4_000_000 }, hasDoc('rp:plumbing', { flag: { q: [], unsure: ['code_part'] }, rows: ['BP-MFC-024'] }), asks('code_part', { rows: ['BP-ALL-010'] })));
  it('[+BP-MFC-003] Part 3 TI: contributes to TI drawings', () =>
    expectEv(P, { ...COM_TI9, code_part: 3 }, hasDoc('ti-drawings', { rows: ['BP-MFC-003', 'BP-TI-007'] })));
  it('[-BP-MFC-003] [-BP-MFC-024] Part 9 new commercial', () =>
    expectEv(P, { ...COM_NEW3, code_part: 9 }, silent('BP-MFC-003'), silent('BP-MFC-024'), noDoc('rp:plumbing'), noDoc('rp:landscaping')));
  it('[-BP-MFC-024] Part 3 TI: no blanket eight disciplines', () => expectEv(P, { ...COM_TI9, code_part: 3 }, silent('BP-MFC-024'), noDoc('rp:landscaping')));
  it('rp:<discipline> ids are only from DISCIPLINES', () => {
    const e = expectEv(P, COM_NEW3);
    for (const d of e.documents.filter((x) => x.id.startsWith('rp:'))) expect(DISCIPLINES).toContain(d.id.slice(3));
  });
});

describe('BP-MFC-004 contaminated soils', () => {
  it('[+BP-MFC-004] contaminated soils: Site Disclosure Statement, Environment, Q-CP-1; Part 3 warning', () =>
    expectEv(P, { ...COM_NEW3, contaminated_soils: 'yes' },
      hasDoc('site-disclosure-statement', { when: 'application', department: 'environment', flag: { q: ['Q-CP-1'], unsure: [] }, rows: ['BP-MFC-004'] }),
      hasWarn('site-disclosure-may-apply', { severity: 'info', rows: ['BP-MFC-004'] }), asks('contaminated_soils')));
  it('[-BP-MFC-004] Part 9, no contaminated soils', () =>
    expectEv(P, { ...COM_NEW3, code_part: 9, contaminated_soils: 'no' }, noDoc('site-disclosure-statement'), noWarn('site-disclosure-may-apply'), silent('BP-MFC-004')));
});

describe('BP-MFC-005 multi-building Part 9', () => {
  const base = mf({ work: 'new', code_part: 9, building_count: 2, new_dwelling_units: 4 });
  it('[+BP-MFC-005] two buildings, 4 units', () => expectEv(P, base, hasWarn('multi-building-part9', { severity: 'info', rows: ['BP-MFC-005'] }), asks('building_count')));
  it('[+BP-MFC-005] two buildings, 3 units, 1,001 m²', () =>
    expectEv(P, { ...base, new_dwelling_units: 3, building_floor_area_m2: 1001 }, hasWarn('multi-building-part9')));
  it('[-BP-MFC-005] two buildings, 3 units, exactly 1,000 m²', () =>
    expectEv(P, { ...base, new_dwelling_units: 3, building_floor_area_m2: 1000 }, noWarn('multi-building-part9')));
  it('[-BP-MFC-005] one building', () => expectEv(P, { ...base, building_count: 1 }, noWarn('multi-building-part9'), silent('BP-MFC-005')));
});

describe('BP-MFC-006 / BP-TI-008 architect', () => {
  it('[+BP-MFC-006] [-BP-TI-008] Part 9 MF repair with common egress and firewalls', () =>
    expectEv(P, mf({ work: 'repair', code_part: 9, common_egress_firewalls: 'yes' }), hasDoc('rp:architectural', { flag: false, rows: ['BP-MFC-006'], notRows: ['BP-TI-008'] })));
  it('[+BP-MFC-006] [+BP-TI-008] Part 3 TI', () =>
    expectEv(P, { ...COM_TI9, code_part: 3 }, hasDoc('rp:architectural', { rows: ['BP-MFC-006', 'BP-TI-008'] })));
  it('[-BP-MFC-006] [-BP-TI-008] Part 9 TI without common egress', () =>
    expectEv(P, { ...COM_TI9, common_egress_firewalls: 'no' }, noDoc('rp:architectural'), silent('BP-MFC-006'), silent('BP-TI-008'), asks('common_egress_firewalls')));
});

describe('BP-MFC-007 / BP-TI-010 declared professionals on S32', () => {
  it('[+BP-MFC-007] [+BP-TI-010] TI with a declared electrical engineer', () =>
    expectEv(P, { ...COM_TI9, registered_professionals: ['electrical'] }, hasDoc('rp:electrical', { flag: false, rows: ['BP-MFC-007', 'BP-TI-010'] })));
  it('[+BP-MFC-007] [-BP-TI-010] new commercial with a declared landscape architect', () =>
    expectEv(P, { ...COM_NEW3, code_part: 9, registered_professionals: ['landscaping'] }, hasDoc('rp:landscaping', { rows: ['BP-MFC-007'], notRows: ['BP-TI-010'] }), silent('BP-TI-010')));
  it('[-BP-MFC-007] SFD with declared professional', () =>
    expectEv(P, { ...SFD_INT, registered_professionals: ['electrical'] }, silent('BP-MFC-007')));
});

describe('BP-MFC-008 / BP-MFC-043 Certified Professional program', () => {
  it('[+BP-MFC-008] [+BP-MFC-043] CP program: S61, checklist, DP-first warning, R3 max $10,000', () =>
    expectEv(P, { ...COM_NEW3, cp_program: 'yes' },
      hasDoc('cp-application', { when: 'application', flag: false, rows: ['BP-MFC-008'] }),
      hasDoc('cp-checklist-items', { when: 'application', rows: ['BP-MFC-043'] }),
      hasWarn('cp-dp-first', { severity: 'warning', rows: ['BP-MFC-008'] }),
      hasFee('F-BP-R3', { amount: null, inputs: { rate: 0.05, max: 10_000 }, rows: ['F-BP-R3', 'BP-MFC-008'] })));
  it('[-BP-MFC-008] [-BP-MFC-043] not in the CP program', () =>
    expectEv(P, { ...COM_NEW3, cp_program: 'no' }, noDoc('cp-application'), noDoc('cp-checklist-items'), noWarn('cp-dp-first'), asks('cp_program')));
  it('[-BP-MFC-008] CP answer on a Part 9 building is ignored', () => expectEv(P, { ...COM_NEW3, code_part: 9, cp_program: 'yes' }, noDoc('cp-application')));
});

describe('BP-MFC-009 radio amplification (Fire)', () => {
  it('[+BP-MFC-009] 4-storey 2,000 m² commercial, not wood-frame exempt: firm', () =>
    expectEv(P, { ...COM_NEW3, storeys: 4, building_floor_area_m2: 2000, radio_exempt_wood_frame: 'no' },
      hasDoc('radio-amplification-loi', { when: 'application', department: 'fire', flag: false, rows: ['BP-MFC-009'] })));
  it('[-BP-MFC-009] 3 storeys and exactly 400 m²: exempt', () =>
    expectEv(P, { ...COM_NEW3, storeys: 3, building_floor_area_m2: 400 }, noDoc('radio-amplification-loi'), notAsks('radio_exempt_wood_frame')));
  it('[+BP-MFC-009] 3 storeys and 401 m²', () =>
    expectEv(P, { ...COM_NEW3, storeys: 3, building_floor_area_m2: 401, radio_exempt_wood_frame: 'no' }, hasDoc('radio-amplification-loi', { flag: false }), asks('radio_exempt_wood_frame')));
  it('[-BP-MFC-009] wood-frame exemption "yes"', () =>
    expectEv(P, { ...COM_NEW3, storeys: 4, building_floor_area_m2: 2000, radio_exempt_wood_frame: 'yes' }, noDoc('radio-amplification-loi')));
  it('[+BP-MFC-009] wood-frame exemption not answered: flagged with radio_exempt_wood_frame', () =>
    expectEv(P, { ...COM_NEW3, storeys: 4, building_floor_area_m2: 2000 }, hasDoc('radio-amplification-loi', { flag: { unsureIncl: ['radio_exempt_wood_frame'] } })));
  it('[+BP-MFC-009] new SFD with no size given: Q-FIRE-3', () =>
    expectEv(P, SFD_NEW, hasDoc('radio-amplification-loi', { flag: { qIncl: ['Q-FIRE-3'] } })));
  it('[-BP-MFC-009] new accessory building; commercial addition', () => {
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new' }, noDoc('radio-amplification-loi'));
    expectEv(P, { ...COM_NEW3, work: 'addition', storeys: 6, building_floor_area_m2: 5000 }, noDoc('radio-amplification-loi'), silent('BP-MFC-009'));
  });
});

describe('BP-MFC-010..015 Fire and Part 3', () => {
  it('[+BP-MFC-010] [+BP-MFC-011] [+BP-MFC-013] [+BP-MFC-014] new Part 3 commercial', () =>
    expectEv(P, COM_NEW3,
      hasDoc('fire-department-site-plan', { department: 'fire', flag: false, rows: ['BP-MFC-010'] }),
      hasNext('fire-lock-box', { when: 'beforeOccupancy', rows: ['BP-MFC-011'] }),
      // F-FIRE = max(150, 0.0011 × 4,000,000 = 4,400) = 4,400
      hasFee('F-FIRE', { amount: 4400, kind: 'fee', payable: 'issuance', rows: ['F-FIRE', 'BP-MFC-013'] }),
      hasNext('final-package-part3', { when: 'beforeOccupancy', rows: ['BP-MFC-014'] })));
  it('[+BP-MFC-010] Part 9 new MF: Q-FIRE-2', () =>
    expectEv(P, mf({ work: 'new', code_part: 9, new_dwelling_units: 6 }), hasDoc('fire-department-site-plan', { flag: { q: ['Q-FIRE-2'], unsure: [] } })));
  it('[-BP-MFC-010] [-BP-MFC-011] [-BP-MFC-014] Part 9 commercial addition', () =>
    expectEv(P, { ...COM_NEW3, work: 'addition', code_part: 9 }, noDoc('fire-department-site-plan'), noNext('fire-lock-box'), noNext('final-package-part3')));
  it('[-BP-MFC-013] SFD: no Fire review fee', () => expectEv(P, SFD_NEW, noFee('F-FIRE'), silent('BP-MFC-013')));
  it('[+BP-MFC-015] assembly occupancy: fire safety plan', () =>
    expectEv(P, { ...COM_TI9, occupancy_classes: ['A2', 'E'] }, hasNext('fire-safety-plan', { when: 'beforeOccupancy', rows: ['BP-MFC-015'] }), asks('occupancy_classes')));
  it('[-BP-MFC-015] mercantile only', () => expectEv(P, { ...COM_TI9, occupancy_classes: ['E'] }, noNext('fire-safety-plan')));
});

describe('BP-MFC-012 / BP-MFC-016 fees', () => {
  it('[+BP-MFC-012] new commercial V = 4,000,000: F-DEP-1 = min(20,000, 30,000) = 20,000', () =>
    expectEv(P, COM_NEW3, hasFee('F-DEP-1', { amount: 20_000, kind: 'deposit', rows: ['F-DEP-1', 'BP-MFC-012', 'BP-ALL-017'] }), noFee('F-DEP-2')));
  it('[-BP-MFC-012] commercial repair: F-DEP-2 instead', () =>
    expectEv(P, com({ work: 'repair', code_part: 9, construction_value: 100_000 }), noFee('F-DEP-1'), hasFee('F-DEP-2'), silent('BP-MFC-012')));
  it('[+BP-MFC-016] Part 3 with RPs: R3 unpriced, max $500, Q-FEE-2', () =>
    expectEv(P, COM_NEW3, hasFee('F-BP-R3', { amount: null, kind: 'reduction', payable: 'issuance', inputs: { rate: 0.05, max: 500 }, flag: { qIncl: ['Q-FEE-2'] }, rows: ['F-BP-R3', 'BP-MFC-016'] })));
  it('[-BP-MFC-016] Part 9 SFD: R3 max $250, no BP-MFC-016', () =>
    expectEv(P, SFD_NEW, hasFee('F-BP-R3', { inputs: { max: 250 }, notRows: ['BP-MFC-016'] }), silent('BP-MFC-016')));
});

describe('BP-MFC-017 / BP-MFC-018', () => {
  it('[+BP-MFC-017] MF with a form-and-character DP: planning acceptance before final', () =>
    expectEv(P, { ...MF_NEW3, form_character_dpa: 'yes' }, hasNext('planning-acceptance-before-final', { when: 'beforeInspection', rows: ['BP-MFC-017'] })));
  it('[-BP-MFC-017] MF with no prerequisite', () => expectEv(P, { ...MF_NEW3, form_character_dpa: 'no' }, noNext('planning-acceptance-before-final')));
  it('[-BP-MFC-017] SFD with a wildfire DP (not MFC)', () =>
    expectEv(parcel({ wildfire_dpa: true }), SFD_NEW, noNext('planning-acceptance-before-final'), silent('BP-MFC-017')));
  it('[+BP-MFC-018] new building: tree protection 20 cm', () => expectEv(P, COM_NEW3, hasWarn('tree-protection-20cm', { rows: ['BP-MFC-018'] })));
  it('[-BP-MFC-018] TI', () => expectEv(P, COM_TI9, noWarn('tree-protection-20cm')));
});

describe('BP-MFC-019 strata approval', () => {
  it('[+BP-MFC-019] strata unit, interior alteration: Q-MFC-5', () =>
    expectEv(PSTRATA, mf({ work: 'alteration_interior', code_part: 9 }), hasDoc('strata-approval-letter', { when: 'application', flag: { q: ['Q-MFC-5'], unsure: [] }, rows: ['BP-MFC-019'] })));
  it('[+BP-MFC-019] strata unit, SFD-type interior alteration (row housing on S01)', () =>
    expectEv(PSTRATA, SFD_INT, hasDoc('strata-approval-letter')));
  it('[-BP-MFC-019] not a strata unit', () => expectEv(P, mf({ work: 'alteration_interior', code_part: 9 }), noDoc('strata-approval-letter')));
  it('[-BP-MFC-019] no parcel matched', () => expectEv(null, mf({ work: 'alteration_interior', code_part: 9 }), noDoc('strata-approval-letter')));
  it('[-BP-MFC-019] strata unit, BP demolition_only', () =>
    expectEv(PSTRATA, mf({ work: 'demolition_only' }), noDoc('strata-approval-letter'), silent('BP-MFC-019')));
});

describe('BP-MFC-020 awnings', () => {
  it('[+BP-MFC-020] commercial awning over public property', () =>
    expectEv(P, { ...COM_TI9, interior_only: 'no', awning_over_public_property: 'yes' }, hasDoc('awning-encroachment', { department: 'land_development', rows: ['BP-MFC-020'] }), asks('awning_over_public_property')));
  it('[-BP-MFC-020] multi-family "awning" answer is ignored', () =>
    expectEv(P, mf({ work: 'alteration_exterior', code_part: 9, awning_over_public_property: 'yes' }), noDoc('awning-encroachment'), notAsks('awning_over_public_property')));
});

describe('BP-MFC-021..041 new and additions (MFC_NEW_ADD)', () => {
  it('[+BP-MFC-021] [+BP-MFC-022] [+BP-MFC-023] [+BP-MFC-025] [+BP-MFC-026] [+BP-MFC-027] [+BP-MFC-028] [+BP-MFC-029] [+BP-MFC-032] [+BP-MFC-033] [+BP-MFC-036] [+BP-MFC-040] [+BP-MFC-041] [+BP-MFC-045] new MF', () =>
    expectEv(P, MF_NEW3,
      hasDoc('mfc-drawing-sets', { when: 'application', rows: ['BP-MFC-021'] }),
      hasDoc('site-survey', { rows: ['BP-MFC-022'], flag: false }),
      hasDoc('site-plan', { rows: ['BP-MFC-023'], flag: false }),
      hasDoc('landscape-grading-plan', { department: 'planning', rows: ['BP-MFC-025'] }),
      hasDoc('swmp', { department: 'land_development', rows: ['BP-MFC-026'], flag: false }),
      hasDoc('esc-plan', { rows: ['BP-MFC-027'], flag: false }),
      hasDoc('tmp', { rows: ['BP-MFC-028'], flag: false }),
      hasDoc('civil-offsite-drawings', { department: 'land_development', rows: ['BP-MFC-029'] }),
      hasDoc('code-zoning-summary-sheet', { rows: ['BP-MFC-032'] }),
      hasDoc('code-report', { rows: ['BP-MFC-033'] }),
      hasDoc('geotechnical-report', { rows: ['BP-MFC-036'] }),
      hasDoc('dcc-form', { department: 'land_development', rows: ['BP-MFC-040'] }),
      hasNext('dcc-payment', { when: 'beforeIssuance', rows: ['BP-MFC-040'] }),
      hasDoc('wall-assemblies-stc', { rows: ['BP-MFC-041'] }),
      hasDoc('works-services-agreement', { when: 'beforeIssuance', department: 'land_development', flag: { q: [], unsure: [] }, rows: ['BP-MFC-045'] }),
      hasFee('F-LD-1:WS', { amount: null, payable: 'application', rows: ['F-LD-1', 'BP-MFC-045'] })));
  it('[-BP-MFC-021] [-BP-MFC-022] [-BP-MFC-023] [-BP-MFC-025] [-BP-MFC-026] [-BP-MFC-027] [-BP-MFC-028] [-BP-MFC-029] [-BP-MFC-032] [-BP-MFC-033] [-BP-MFC-036] [-BP-MFC-040] [-BP-MFC-041] [-BP-MFC-045] tenant improvement', () =>
    expectEv(P, COM_TI9,
      noDoc('mfc-drawing-sets'), noDoc('site-survey'), noDoc('site-plan'), noDoc('landscape-grading-plan'), noDoc('swmp'), noDoc('esc-plan'),
      noDoc('tmp'), noDoc('civil-offsite-drawings'), noDoc('code-zoning-summary-sheet'), noDoc('code-report'), noDoc('geotechnical-report'),
      noDoc('dcc-form'), noNext('dcc-payment'), noDoc('wall-assemblies-stc'), noDoc('works-services-agreement'), noFee('F-LD-1:WS'),
      silent('BP-MFC-022'), silent('BP-MFC-045')));
  it('[+BP-MFC-021] commercial addition counts too', () => expectEv(P, { ...COM_NEW3, work: 'addition' }, hasDoc('mfc-drawing-sets'), hasDoc('dcc-form')));
});

describe('BP-MFC-030 / BP-MFC-031 excavation, underpinning, flood', () => {
  it('[+BP-MFC-030] excavation and a tower crane', () =>
    expectEv(P, { ...MF_NEW3, excavation: 'yes', tower_crane: 'yes' },
      hasDoc('excavation-shoring-drawings', { flag: false, rows: ['BP-MFC-030'] }),
      hasDoc('underpinning-crane-legal-documents', { department: 'land_development', flag: { q: ['Q-MFC-8'], unsure: [] }, rows: ['BP-MFC-030'] })));
  it('[+BP-MFC-030] underpinning only', () => expectEv(P, { ...MF_NEW3, underpinning: 'yes' }, hasDoc('underpinning-crane-legal-documents'), noDoc('excavation-shoring-drawings')));
  it('[-BP-MFC-030] none of them', () =>
    expectEv(P, { ...MF_NEW3, excavation: 'no', underpinning: 'no', tower_crane: 'no' }, noDoc('excavation-shoring-drawings'), noDoc('underpinning-crane-legal-documents'), silent('BP-MFC-030')));
  it('[+BP-MFC-031] flood hazard: Q-MFC-8', () =>
    expectEv(P, { ...MF_NEW3, flood_hazard: 'yes' }, hasDoc('flood-hazard-report', { flag: { q: ['Q-MFC-8'], unsure: [] }, rows: ['BP-MFC-031'] }), asks('flood_hazard')));
  it('[-BP-MFC-031] no flood hazard', () => expectEv(P, { ...MF_NEW3, flood_hazard: 'no' }, noDoc('flood-hazard-report')));
});

describe('BP-MFC-034 / 035 / 037 / 038 / 039 energy, DP, VCH, grease', () => {
  it('[+BP-MFC-034] [+BP-MFC-035] Part 3 new with LCES', () =>
    expectEv(P, { ...MF_NEW3, energy_lces: 'yes' }, hasDoc('part3-energy-forms', { rows: ['BP-MFC-034'] }), hasDoc('lces-verification', { rows: ['BP-MFC-035'] }), asks('energy_lces')));
  it('[-BP-MFC-034] [-BP-MFC-035] Part 9 new MF without LCES', () =>
    expectEv(P, mf({ work: 'new', code_part: 9, energy_lces: 'no' }), noDoc('part3-energy-forms'), noDoc('lces-verification')));
  it('[+BP-MFC-037] DP issued: architect compliance letter', () =>
    expectEv(P, { ...MF_NEW3, dp_issued: 'yes' }, hasDoc('dp-compliance-letter', { department: 'planning', rows: ['BP-MFC-037'] }), asks('dp_issued')));
  it('[-BP-MFC-037] no DP', () => expectEv(P, { ...MF_NEW3, dp_issued: 'no' }, noDoc('dp-compliance-letter')));
  it('[+BP-MFC-038] [+BP-MFC-039] restaurant TI', () =>
    expectEv(P, { ...COM_TI9, vch_regulated_use: 'yes', grease_interceptor: 'yes' },
      hasDoc('vch-approval', { rows: ['BP-MFC-038'] }), hasDoc('grease-interceptor-letter', { rows: ['BP-MFC-039'] })));
  it('[-BP-MFC-038] [-BP-MFC-039] SFD form ignores VCH / grease answers', () =>
    expectEv(P, { ...SFD_INT, vch_regulated_use: 'yes', grease_interceptor: 'yes' }, noDoc('vch-approval'), noDoc('grease-interceptor-letter'), notAsks('vch_regulated_use')));
});

describe('BP-MFC-042 / 047 / 049 major projects ($500,000 boundary, 20 units)', () => {
  it('[+BP-MFC-042] [+BP-MFC-047] [+BP-MFC-049] commercial Part 3 alteration at $500,001', () =>
    expectEv(P, com({ work: 'alteration_both', code_part: 3, construction_value: 500_001 }),
      hasDoc('traffic-control-signage-plan', { when: 'beforeIssuance', department: 'land_development', flag: { q: ['Q-FEE-6'], unsure: [] }, rows: ['BP-MFC-042'] }),
      hasDoc('bc-building-code-checklist', { flag: { q: ['Q-MFC-9'], unsure: [] }, rows: ['BP-MFC-047'] }),
      hasNext('trade-permits-sequencing', { when: 'afterIssuance', flag: { q: ['Q-MFC-9'] }, rows: ['BP-MFC-049'] })));
  it('[-BP-MFC-042] [-BP-MFC-047] [-BP-MFC-049] same at exactly $500,000', () =>
    expectEv(P, com({ work: 'alteration_both', code_part: 3, construction_value: 500_000 }),
      noDoc('traffic-control-signage-plan'), noDoc('bc-building-code-checklist'), noNext('trade-permits-sequencing')));
  it('[+BP-MFC-042] MF with 20 new units under $500k', () =>
    expectEv(P, mf({ work: 'new', code_part: 3, construction_value: 400_000, new_dwelling_units: 20 }), hasDoc('traffic-control-signage-plan')));
  it('[-BP-MFC-042] MF with 19 units under $500k', () =>
    expectEv(P, mf({ work: 'new', code_part: 3, construction_value: 400_000, new_dwelling_units: 19 }), noDoc('traffic-control-signage-plan')));
  it('[-BP-MFC-042] institutional, $1M (only commercial and MF)', () =>
    expectEv(P, { permit: 'BP', building_type: 'institutional', work: 'new', code_part: 3, construction_value: 1_000_000 }, noDoc('traffic-control-signage-plan'), silent('BP-MFC-042')));
  it('[+BP-MFC-047] CP program regardless of value', () =>
    expectEv(P, { ...COM_NEW3, construction_value: 300_000, cp_program: 'yes' }, hasDoc('bc-building-code-checklist')));
  it('[-BP-MFC-047] Part 9 major project without CP', () =>
    expectEv(P, com({ work: 'new', code_part: 9, construction_value: 900_000 }), noDoc('bc-building-code-checklist')));
});

describe('BP-MFC-044 / BP-MFC-046 / BP-MFC-048', () => {
  it('[+BP-MFC-044] new MF/commercial: address before application', () =>
    expectEv(P, COM_NEW3, hasWarn('address-before-application', { severity: 'warning', rows: ['BP-MFC-044'] })));
  it('[-BP-MFC-044] commercial addition', () => expectEv(P, { ...COM_NEW3, work: 'addition' }, noWarn('address-before-application')));
  it('[+BP-MFC-046] MF with trees near the work: tree management plan, flagged', () =>
    expectEv(P, { ...MF_NEW3, trees_near_work: 'yes' }, hasDoc('tree-management-plan', { department: 'environment', flag: { q: [], unsure: [] }, rows: ['BP-MFC-046'] })));
  it('[-BP-MFC-046] SFD with trees near the work', () => expectEv(P, { ...SFD_NEW, trees_near_work: 'yes' }, noDoc('tree-management-plan')));
  it('[+BP-MFC-048] Part 9 new MF: Step Code DVR, Q-EN-2', () =>
    expectEv(P, mf({ work: 'new', code_part: 9, new_dwelling_units: 6 }), hasDoc('part9-step-code-dvr', { flag: { q: ['Q-EN-2'], unsure: [] }, rows: ['BP-MFC-048'] })));
  it('[-BP-MFC-048] Part 9 new commercial', () => expectEv(P, com({ work: 'new', code_part: 9 }), noDoc('part9-step-code-dvr')));
});

describe('Tenant improvements (BP-TI)', () => {
  it('[+BP-TI-002] TI in a 1989 building: hazmat survey cites BP-TI-002', () =>
    expectEv(P1989, COM_TI9, hasDoc('hazmat-survey', { flag: false, rows: ['BP-TI-002', 'BP-ALL-019'] })));
  it('[-BP-TI-002] TI in a 1990 building', () => expectEv(P1990, COM_TI9, noDoc('hazmat-survey'), silent('BP-TI-002')));

  it('[+BP-TI-003] TI V = 100,000: F-DEP-4 = max(500, 750) = 750', () =>
    expectEv(P, COM_TI9, hasFee('F-DEP-4', { amount: 750, kind: 'deposit', rows: ['F-DEP-4', 'BP-TI-003', 'BP-ALL-017'] })));
  it('[+BP-TI-003] TI V = 50,000: 375 → minimum 500; V = 200,000: 1,500 → maximum 1,000', () => {
    expectEv(P, { ...COM_TI9, construction_value: 50_000 }, hasFee('F-DEP-4', { amount: 500 }));
    expectEv(P, { ...COM_TI9, construction_value: 200_000 }, hasFee('F-DEP-4', { amount: 1000 }));
  });
  it('[-BP-TI-003] commercial interior alteration (not TI): F-DEP-2', () =>
    expectEv(P, com({ work: 'alteration_interior', code_part: 9, construction_value: 100_000 }), noFee('F-DEP-4'), hasFee('F-DEP-2', { amount: 2500 })));

  it('[+BP-TI-004] [+BP-TI-005] TI next steps (flagged)', () =>
    expectEv(P, COM_TI9,
      hasNext('ti-trade-permits', { when: 'beforeInspection', flag: true, rows: ['BP-TI-004'] }),
      hasNext('tenant-business-licence', { when: 'afterFinal', flag: true, rows: ['BP-TI-005'] })));
  it('[-BP-TI-004] [-BP-TI-005] new commercial', () => expectEv(P, COM_NEW3, noNext('ti-trade-permits'), noNext('tenant-business-licence')));

  it('[+BP-TI-006] change of use', () =>
    expectEv(P, { ...COM_TI9, change_of_use: 'yes' }, hasWarn('change-of-use', { severity: 'warning', rows: ['BP-TI-006'] }), asks('change_of_use', { rows: ['BP-TI-006'] })));
  it('[-BP-TI-006] no change of use', () => expectEv(P, { ...COM_TI9, change_of_use: 'no' }, noWarn('change-of-use')));

  it('[+BP-TI-007] [+BP-TI-009] Part 9 TI: drawings and S68 sheet, firm', () =>
    expectEv(P, COM_TI9,
      hasDoc('ti-drawings', { when: 'application', flag: false, rows: ['BP-TI-007'] }),
      hasDoc('ti-code-summary-sheet', { flag: false, rows: ['BP-TI-009'] })));
  it('[+BP-TI-007] [+BP-TI-009] Part 9 commercial exterior alteration (MFC_OTHER): Q-MFC-7', () =>
    expectEv(P, com({ work: 'alteration_exterior', code_part: 9, construction_value: 100_000 }),
      hasDoc('ti-drawings', { flag: { q: ['Q-MFC-7'], unsure: [] } }),
      hasDoc('ti-code-summary-sheet', { flag: { q: ['Q-MFC-7'], unsure: [] }, notRows: ['BP-ALL-010'] }),
      hasDoc('code-compliance-summary', { flag: false })));
  it('[-BP-TI-007] [-BP-TI-009] new commercial', () => expectEv(P, COM_NEW3, noDoc('ti-drawings'), noDoc('ti-code-summary-sheet'), silent('BP-TI-007')));
});
