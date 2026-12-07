/**
 * End-to-end scenarios on REAL parcels from the 2026-12-06 snapshot
 * (public/data/parcels.json via src/data/parcels.ts toRulesParcel).
 * Each scenario asserts the full set of permits, the prerequisites and the key
 * documents and fees. Rows are tagged where a scenario is the trigger.
 */
import { describe, expect, it } from 'vitest';
import type { Answers, Evaluation } from '../../src/rules/contract';
import {
  docIds, expectEv, hasDoc, hasFee, hasNext, hasPre, hasWarn, noDoc, noFee, noPre, noWarn, notAsks, asks, realParcel,
} from './helpers';

const permitSet = (e: Evaluation) => e.permits.map((p) => `${p.id}:${p.role}`).sort();
const preSet = (e: Evaluation) => e.prerequisites.map((p) => p.id).sort();

describe('Scenario 1 — RS3 wildfire lot, 1935 11th Place (row 0, built 1979): new house replacing the old one', () => {
  const parcel = () => realParcel(0, '1935 11th Place');
  const answers: Answers = {
    permit: 'BP', building_type: 'sfd', work: 'new', construction_value: 1_200_000, applicant_role: 'architect_designer',
    demolish_existing: 'yes', demolition_structure: 'sfd', wildfire_covenant: 'no', storeys: 2, building_floor_area_m2: 380,
  };
  it('parcel facts', () => {
    const p = parcel();
    expect(p.zone).toBe('RS3');
    expect(p.wildfire_dpa).toBe(true);
    expect(p.year_built).toBe(1979);
  });
  it('[+PRE-WF] [+DEMO-011] permits, wildfire DP, demolition documents', () => {
    const e = expectEv(parcel(), answers,
      hasPre('PRE-WF', { status: 'required', blocks: ['BP'], flag: { q: ['Q-DP-2'], unsure: [] } }),
      hasFee('F-PRE-WF', { amount: 2770 }),
      hasDoc('owner-authorization', { permit: 'BP' }),
      hasDoc('demolition-application-form', { permit: 'DEMO' }),
      hasDoc('housing-form-demolition'),
      hasDoc('hazmat-survey', { permit: 'BP', flag: { q: ['Q-HAZ-1'], unsure: [] }, rows: ['DEMO-011'] }),
      hasDoc('planning-approvals', { when: 'beforeIssuance' }),
      hasNext('wildfire-interface-protocol'),
      noDoc('radio-amplification-loi'), // 2 storeys, 380 m² → exempt
      // F(1,200,000) = 10,439 + 11.60 × ceilK(449,999) = 10,439 + 5,220 = 15,659
      hasFee('F-BP-1', { amount: 15_659 }),
      hasFee('F-BP-2', { amount: 7829.5 }),
      // F-DEP-2 = 0.0075 × 1,200,000 = 9,000
      hasFee('F-DEP-2', { amount: 9000 }),
      hasFee('F-DEMO-2', { amount: 2015 }), noFee('F-DEP-5'));
    expect(permitSet(e)).toEqual(['BP:primary', 'DEMO:related', 'EL:related', 'MECH:related', 'SPR:related']); // M7: new building → electrical permit
    expect(preSet(e)).toEqual(['PRE-WF']);
  });
  it('[-PRE-WF] with a s.219 wildfire covenant on title: no wildfire DP', () =>
    expectEv(parcel(), { ...answers, wildfire_covenant: 'yes' }, noPre('PRE-WF'), noFee('F-PRE-WF'), noDoc('planning-approvals'), hasNext('wildfire-interface-protocol')));
});

describe('Scenario 2 — foreshore lot, 121 28th Street (row 1770, RS4, built 1940): 40 m² addition', () => {
  const answers: Answers = {
    permit: 'BP', building_type: 'sfd', work: 'addition', construction_value: 300_000, addition_area_m2: 40, applicant_role: 'owner',
    within_15m_natural_boundary_ocean: 'no', structural_change: 'no',
  };
  it('[+PRE-FS] foreshore DP (Q-DP-7), hazmat, SWMP (Q-LD-1), step code (Q-SFD-6)', () => {
    const p = realParcel(1770, '121 28th Street');
    expect(p.foreshore_dpa).toBe(true);
    const e = expectEv(p, answers,
      hasPre('PRE-FS', { flag: { q: ['Q-DP-7'], unsure: [] }, blocks: ['BP'] }),
      hasFee('F-PRE-FS', { amount: 2770 }),
      hasDoc('hazmat-survey', { flag: false, rows: ['BP-ALL-019', 'BP-ALT-003'] }),
      hasDoc('hazmat-clearance-letter'),
      hasDoc('hazmat-commitment-letter', { flag: { q: ['Q-HAZ-3'], unsure: [] } }),
      hasDoc('swmp', { flag: { q: ['Q-LD-1'], unsure: [] } }),
      hasDoc('rp:civil_stormwater'),
      hasDoc('step-code', { flag: { q: ['Q-SFD-6'], unsure: [] } }),
      noDoc('rp:structural'), noDoc('rp:building_envelope'), noDoc('housing-form-new'), noDoc('tmp'),
      // F(300,000) = 4,451.50; application fee 2,225.75; deposit max(2,500, 2,250) = 2,500
      hasFee('F-BP-1', { amount: 4451.5 }), hasFee('F-BP-2', { amount: 2225.75 }), hasFee('F-DEP-2', { amount: 2500 }));
    expect(permitSet(e)).toEqual(['BP:primary']);
    expect(preSet(e)).toEqual(['PRE-FS']);
  });
});

describe('Scenario 3 — heritage-registered house, 1252 14th Street (row 246, RS5, built 1916): demolition permit', () => {
  it('[+PRE-HER-REG] [+DEMO-010] separate demolition of a registered house', () => {
    const p = realParcel(246, '1252 14th Street');
    expect(p.heritage_status).toBe('register');
    const e = expectEv(p, { permit: 'DEMO', demolition_structure: 'sfd', applicant_role: 'owner', construction_value: 30_000 },
      hasPre('PRE-HER-REG', { blocks: ['DEMO'], flag: false, rows: ['DEMO-010'] }),
      hasDoc('demolition-application-form', { permit: 'DEMO' }),
      hasDoc('housing-form-demolition', { permit: 'DEMO' }),
      hasDoc('title-search', { permit: 'DEMO' }),
      hasDoc('site-survey', { permit: 'DEMO' }),
      hasDoc('esc-plan', { permit: 'DEMO' }),
      hasDoc('demolition-scope-of-work'),
      hasDoc('construction-fire-safety-plan', { permit: 'DEMO' }),
      hasDoc('hazmat-survey', { permit: 'DEMO', flag: { q: ['Q-HAZ-1'], unsure: [] } }),
      noDoc('application-form'),
      hasNext('no-new-footings-before-permit'), hasNext('demolition-capping'),
      hasFee('F-DEMO-2', { amount: 2015 }), hasFee('F-DEP-5', { amount: 25_000 }), hasFee('F-MISC-5', { amount: 96 }),
      noFee('F-BP-1'), noFee('F-BP-2'));
    expect(permitSet(e)).toEqual(['DEMO:primary']);
    expect(preSet(e)).toEqual(['PRE-HER-REG']);
    // Matrix F-LD-1: land development review fees are "collected at BP application", so a separate DEMO has no
    // ESC review fee (CONTRACT-ISSUES.md, Resolution #3): application fees are F-DEMO-2 + F-MISC-5 only.
    expect(e.fees.map((f) => f.id)).not.toContain('F-LD-1:ESC');
    expect(e.feeSummary.application).toBeCloseTo(2_015 + 96, 2);
    expect(e.feeSummary.deposits).toBeCloseTo(25_000, 2);
  });
});

describe('Scenario 4 — strata unit, 201-475 13th Street (row 56, RM2, year unknown): condo interior renovation', () => {
  const answers: Answers = {
    permit: 'BP', building_type: 'multi_family', work: 'alteration_interior', code_part: 9, construction_value: 60_000,
    applicant_role: 'contractor', contractor: { name: 'Reno Ltd', business_licence: 'WV-123' }, built_pre_1990: 'unknown',
  };
  it('[+BP-MFC-019] strata approval, hazmat flagged on unknown age, TI drawings', () => {
    const p = realParcel(56, '201-475 13th Street');
    expect(p.is_strata_unit).toBe(true);
    expect(p.year_built).toBeNull();
    const e = expectEv(p, answers,
      hasDoc('strata-approval-letter', { flag: { q: ['Q-MFC-5'], unsure: [] } }),
      hasDoc('owner-authorization', { flag: false }),
      hasDoc('application-form', { rows: ['BP-MFC-001'] }),
      hasDoc('hazmat-survey', { flag: { q: [], unsure: ['built_pre_1990'] } }),
      hasDoc('ti-drawings', { flag: false }), hasDoc('ti-code-summary-sheet', { flag: false }),
      noDoc('code-compliance-summary'), noDoc('site-survey'),
      asks('built_pre_1990', { answered: true }), asks('hazmat_acknowledged'), asks('contractor_business_licence'),
      // F-DEP-2 (MF other work, Q-FEE-4) = max(2,500, 450) = 2,500; F-FIRE = max(150, 66) = 150
      hasFee('F-DEP-2', { amount: 2500, flag: { q: ['Q-FEE-4'], unsure: [] } }), hasFee('F-FIRE', { amount: 150 }),
      // F(60,000) = 150 + 14.70 × ceilK(54,999) = 150 + 14.70 × 55 = 958.50
      hasFee('F-BP-1', { amount: 958.5 }));
    expect(permitSet(e)).toEqual(['BP:primary']);
    expect(preSet(e)).toEqual([]);
  });
});

describe('Scenario 5 — commercial C1, 2170 Marine Drive (row 15548, built 1965): restaurant tenant improvement', () => {
  const answers: Answers = {
    permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', code_part: 3, construction_value: 150_000,
    applicant_role: 'tenant', tenant: { name: 'Cafe Inc' }, business_name: 'Cafe', operation_type: 'Restaurant',
    occupancy_classes: ['A2'], vch_regulated_use: 'yes', grease_interceptor: 'yes', change_of_use: 'yes',
  };
  it('[+BP-TI-001] [+BP-TI-002] [+BP-MFC-038] [+BP-MFC-039] TI document set and fees', () => {
    const p = realParcel(15548, '2170 Marine Drive');
    expect(p.zone).toBe('C1');
    const e = expectEv(p, answers,
      hasDoc('application-form', { rows: ['BP-MFC-001', 'BP-TI-001'] }),
      hasDoc('owner-authorization'),
      hasDoc('ti-drawings', { rows: ['BP-TI-007', 'BP-MFC-003'] }),
      hasDoc('ti-code-summary-sheet'),
      hasDoc('rp:architectural', { rows: ['BP-MFC-006', 'BP-TI-008'] }),
      hasDoc('schedule-a', { rows: ['BP-MFC-003'] }),
      hasDoc('hazmat-survey', { rows: ['BP-TI-002'] }),
      hasDoc('hazmat-commitment-letter'),
      hasDoc('owner-acknowledgement-part3', { flag: { q: ['Q-GEN-1'], unsure: [] } }),
      hasDoc('vch-approval'), hasDoc('grease-interceptor-letter'),
      noDoc('mfc-drawing-sets'), noDoc('site-survey'), noDoc('housing-form-new'),
      hasWarn('change-of-use'), noWarn('site-disclosure-may-apply'), // m4: no site or soil work in a TI
      hasNext('ti-trade-permits'), hasNext('tenant-business-licence'), hasNext('final-package-part3'), hasNext('fire-safety-plan'),
      // F(150,000) = 150 + 14.70 × ceilK(144,999) = 150 + 14.70 × 145 = 2,281.50
      hasFee('F-BP-1', { amount: 2281.5 }), hasFee('F-BP-2', { amount: 1140.75 }),
      // F-DEP-4 = min(1,000, max(500, 1,125)) = 1,000; F-FIRE = max(150, 165) = 165
      hasFee('F-DEP-4', { amount: 1000 }), hasFee('F-FIRE', { amount: 165 }),
      hasFee('F-BP-R3', { amount: null, inputs: { max: 500 } }));
    // Applicant review M7: the grease interceptor is plumbing, so the related plumbing permit is listed.
    expect(permitSet(e)).toEqual(['BP:primary', 'MECH:related']);
    expect(preSet(e)).toEqual([]);
  });
});

describe('Scenario 6 — commercial C2, 2168 Marine Drive (row 15543, built 2005): Part 9 exterior renovation', () => {
  it('[+BP-TI-007] MFC_OTHER renovation flagged Q-MFC-7; no hazmat', () => {
    const e = expectEv(realParcel(15543, '2168 Marine Drive'),
      { permit: 'BP', building_type: 'commercial', work: 'alteration_exterior', code_part: 9, construction_value: 400_000, form_character_dpa: 'no' },
      hasDoc('ti-drawings', { flag: { q: ['Q-MFC-7'], unsure: [] } }),
      hasDoc('code-compliance-summary', { flag: false }),
      noDoc('hazmat-survey'), noDoc('owner-authorization'),
      hasFee('F-DEP-2', { amount: 3000, flag: false }),
      // F(400,000) = 3,751.50 + 14.00 × ceilK(149,999) = 3,751.50 + 2,100 = 5,851.50
      hasFee('F-BP-1', { amount: 5851.5 }), hasFee('F-FIRE', { amount: 440 }));
    expect(permitSet(e)).toEqual(['BP:primary']);
    expect(preSet(e)).toEqual([]);
  });
});

describe('Scenario 7 — multi-family RM1, 150 21st Street (row 743, built 1962): 60-unit redevelopment', () => {
  const answers: Answers = {
    permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, construction_value: 30_000_000, new_dwelling_units: 60,
    applicant_role: 'architect_designer', demolish_existing: 'yes', demolition_structure: 'multi_family', demolition_units: 20,
    storeys: 12, building_floor_area_m2: 6000, radio_exempt_wood_frame: 'no', excavation: 'yes', tower_crane: 'yes',
    form_character_dpa: 'yes', dp_issued: 'yes', cp_program: 'no', energy_lces: 'yes', occupancy_classes: ['C'],
  };
  it('[+BP-MFC-024] [+DEMO-016] full Part 3 package, DEMO related, FC DP', () => {
    const p = realParcel(743, '150 21st Street');
    expect(p.zone).toBe('RM1');
    const e = expectEv(p, answers,
      hasPre('PRE-FC', { flag: { q: ['Q-DP-8'], unsure: [] } }), hasFee('F-PRE-FC', { amount: 23_215 }),
      hasDoc('housing-form-mf'), hasDoc('housing-form-mf-demolition', { permit: 'DEMO' }),
      hasDoc('hazmat-survey', { flag: { q: ['Q-HAZ-1'], unsure: [] } }),
      hasDoc('radio-amplification-loi', { flag: false }),
      hasDoc('excavation-shoring-drawings'), hasDoc('underpinning-crane-legal-documents'),
      hasDoc('dp-compliance-letter'), hasDoc('lces-verification'), hasDoc('part3-energy-forms'),
      hasDoc('traffic-control-signage-plan'), hasDoc('bc-building-code-checklist'), hasDoc('works-services-agreement'),
      hasDoc('owner-acknowledgement-part3', { flag: false }),
      hasWarn('address-before-application'),
      hasNext('trade-permits-sequencing'), hasNext('fire-lock-box'), hasNext('annual-electrical-permit'),
      hasNext('standpipes-during-construction'), hasNext('sprinkler-certificates'), hasNext('dcc-payment'),
      hasNext('planning-acceptance-before-final'),
      // F(30,000,000) = 10,439 + 11.60 × ceilK(29,249,999) = 10,439 + 11.60 × 29,250 = 349,739
      hasFee('F-BP-1', { amount: 349_739 }), hasFee('F-BP-2', { amount: 174_869.5 }),
      hasFee('F-DEP-1', { amount: 20_000 }), hasFee('F-FIRE', { amount: 33_000 }),
      hasFee('F-LD-1:TMP', { amount: 1130 }), hasFee('F-LD-1:ESC', { amount: 1130 }), hasFee('F-LD-1:SWMP', { amount: 1130 }),
      hasFee('F-DEMO-2', { amount: 2015 }));
    for (const d of ['architectural', 'structural', 'mechanical', 'plumbing', 'fire_suppression', 'electrical', 'geotechnical', 'landscaping']) {
      expect(docIds(e), d).toContain(`rp:${d}`);
    }
    expect(permitSet(e)).toEqual(['BP:primary', 'DEMO:related', 'EL:related', 'MECH:related', 'SPR:related']); // M7: new building → electrical permit
    expect(preSet(e)).toEqual(['PRE-FC']);
  });
});

describe('Scenario 8 — CD zone, 606 14th Street (row 188, CD44 apartments, built 1987): water-penetration repair', () => {
  it('[+F-BP-R2] reduced fee, hazmat, major-project items', () => {
    const p = realParcel(188, '606 14th Street');
    expect(p.zone).toBe('CD44');
    const e = expectEv(p,
      { permit: 'BP', building_type: 'multi_family', work: 'repair', code_part: 9, construction_value: 800_000, water_penetration_repair: 'yes', applicant_role: 'agent', owner_is_strata_corporation: 'yes', form_character_dpa: 'no' },
      // F(800,000) = 10,439 + 11.60 × ceilK(49,999) = 10,439 + 580 = 11,019; R2 = −0.9 × 11,019 = −9,917.10
      hasFee('F-BP-1', { amount: 11_019 }), hasFee('F-BP-R2', { amount: -9917.1 }),
      hasDoc('hazmat-survey', { flag: false }), hasDoc('hazmat-commitment-letter'),
      hasDoc('ti-drawings', { flag: { q: ['Q-MFC-7'], unsure: [] } }),
      hasDoc('tmp', { flag: false }), hasFee('F-LD-1:TMP', { amount: 1130 }),
      hasDoc('traffic-control-signage-plan', { flag: { q: ['Q-FEE-6'], unsure: [] } }),
      hasDoc('strata-agm-minutes'),
      hasNext('trade-permits-sequencing'),
      // F-DEP-2 (MF, Q-FEE-4) = 0.0075 × 800,000 = 6,000; F-FIRE = 0.0011 × 800,000 = 880
      hasFee('F-DEP-2', { amount: 6000 }), hasFee('F-FIRE', { amount: 880 }));
    expect(permitSet(e)).toEqual(['BP:primary']);
  });
});

describe('Scenario 9 — worked example A on 437 11th Street (row 5, RS5, built 1939)', () => {
  it('[+DEMO-011] [+BP-SFD-031] new house replacing a pre-1990 house (RULES-CONTRACT §15 example A)', () => {
    const p = realParcel(5, '437 11th Street');
    expect(p.year_built).toBeLessThan(1990);
    expect(p.wildfire_dpa || p.foreshore_dpa || p.heritage_status !== 'none').toBe(false);
    const e = expectEv(p, { permit: 'BP', building_type: 'sfd', work: 'new', construction_value: 900_000, applicant_role: 'owner', demolish_existing: 'yes', demolition_structure: 'sfd' },
      hasDoc('hazmat-survey', { flag: { q: ['Q-HAZ-1'], unsure: [] }, rows: ['DEMO-011'] }),
      hasDoc('tmp', { flag: false }),
      hasDoc('construction-fire-safety-plan', { flag: { q: ['Q-FIRE-2'], unsure: [] } }),
      hasDoc('site-class-letter', { flag: { q: ['Q-SFD-2'], unsure: [] } }),
      hasDoc('owner-acknowledgement-part3', { flag: { q: ['Q-GEN-1'], unsure: [] } }),
      hasDoc('radio-amplification-loi', { flag: true }),
      noDoc('owner-authorization'),
      hasFee('F-BP-1', { amount: 12_179 }), hasFee('F-BP-2', { amount: 6089.5 }), hasFee('F-DEP-2', { amount: 6750 }),
      hasFee('F-LD-1:TMP', { amount: 1130 }), hasFee('F-LD-1:ESC', { amount: 1130 }), hasFee('F-LD-1:SWMP', { amount: 565 }),
      hasFee('F-DEMO-2', { amount: 2015 }), hasFee('F-MISC-5', { amount: 96 }));
    expect(docIds(e)).toEqual(expect.arrayContaining([
      'application-form', 'title-search', 'site-survey', 'site-plan', 'floor-roof-plans', 'elevations', 'cross-sections',
      'structural-drawings', 'rp:structural', 'rp:geotechnical', 'rp:building_envelope', 'rp:civil_stormwater', 'schedule-a',
      'schedules-c', 'housing-form-new', 'demolition-application-form', 'housing-form-demolition', 'hazmat-survey', 'step-code',
      'swmp', 'esc-plan', 'tmp', 'site-servicing-plan', 'landscape-plan', 'landscape-estimate', 'driveway-plan',
      'construction-fire-safety-plan', 'site-class-letter', 'owner-acknowledgement-part3', 'radio-amplification-loi',
    ]));
    expect(permitSet(e)).toEqual(['BP:primary', 'DEMO:related', 'EL:related', 'MECH:related', 'SPR:related']); // M7: new building → electrical permit
    expect(preSet(e)).toEqual([]);
    expect(e.departments.map((d) => d.id).sort()).toEqual(['fire', 'land_development', 'permits_inspections', 'planning']);
  });
});

describe('Scenario 10 — vacant RS3 lot, 7255 Arbutus Place (row 2225): new house, nothing to demolish', () => {
  it('[-DEMO-001] [-BP-ALL-019] no demolition, no hazmat, built_pre_1990 not asked', () => {
    const p = realParcel(2225, '7255 Arbutus Place');
    expect(p.year_built).toBeNull();
    const e = expectEv(p, { permit: 'BP', building_type: 'sfd', work: 'new', construction_value: 1_500_000, applicant_role: 'owner', demolish_existing: 'no' },
      noDoc('hazmat-survey'), noDoc('demolition-application-form'), notAsks('built_pre_1990'),
      hasDoc('housing-form-new'), hasDoc('step-code'), hasDoc('landscape-plan'),
      // F(1,500,000) = 10,439 + 11.60 × ceilK(749,999) = 10,439 + 8,700 = 19,139; deposit 0.0075 × 1.5M = 11,250
      hasFee('F-BP-1', { amount: 19_139 }), hasFee('F-DEP-2', { amount: 11_250 }), noFee('F-DEMO-2'));
    expect(permitSet(e)).toEqual(['BP:primary', 'EL:related', 'MECH:related', 'SPR:related']); // M7
    expect(preSet(e)).toEqual([]);
  });
});

describe('Scenario 11 — Caulfeild, 4915 Beacon Lane (row 2966, RS3, wildfire, built 1956): exterior renovation', () => {
  it('[+PRE-HER-LC] Lower Caulfeild HAP from the applicant, wildfire protocol, no WHDP', () => {
    const p = realParcel(2966, '4915 Beacon Lane');
    expect(p.neighbourhood).toBe('Caulfeild');
    const e = expectEv(p, { permit: 'BP', building_type: 'sfd', work: 'alteration_exterior', construction_value: 150_000, applicant_role: 'owner', in_lower_caulfeild_hca: 'yes' },
      asks('in_lower_caulfeild_hca', { answered: true }),
      hasPre('PRE-HER-LC', { flag: { q: ['Q-HER-1'], unsure: [] } }), hasFee('F-PRE-HER-LC', { amount: 1280 }),
      noPre('PRE-WF'), hasNext('wildfire-interface-protocol'),
      hasDoc('hazmat-survey'), hasDoc('elevations'));
    expect(preSet(e)).toEqual(['PRE-HER-LC']);
  });
});

describe('Scenario 12 — commercial C1 on the heritage register, 250 25th Street (row 1686, built 1961)', () => {
  it('[+PRE-HER-REG] exterior alteration: BP-branch heritage hold (Q-HER-1)', () => {
    const p = realParcel(1686, '250 25th Street');
    expect(p.heritage_status).toBe('register');
    expectEv(p, { permit: 'BP', building_type: 'commercial', work: 'alteration_exterior', code_part: 9, construction_value: 90_000, form_character_dpa: 'no' },
      hasPre('PRE-HER-REG', { blocks: ['BP'], flag: { q: ['Q-HER-1'], unsure: [] } }));
  });
});

describe('Boundary pairs on real parcels', () => {
  it('[+BP-ALL-019] [+BP-ALT-003] built 1989: 1133 11th Street (row 23)', () =>
    expectEv(realParcel(23, '1133 11th Street'), { permit: 'BP', building_type: 'sfd', work: 'alteration_interior', construction_value: 50_000 }, hasDoc('hazmat-survey')));
  it('[-BP-ALL-019] [-BP-ALT-003] built 1990: 1060 16th Street (row 437)', () =>
    expectEv(realParcel(437, '1060 16th Street'), { permit: 'BP', building_type: 'sfd', work: 'alteration_interior', construction_value: 50_000 }, noDoc('hazmat-survey')));
  // Matrix PRE-ROCK notes (Bylaw 5130 s.6.1.1): 400 m³ on lots < 885 m², 600 m³ on lots ≥ 885 m². The caps are
  // now coded as warning rock-volume-cap (CONTRACT-ISSUES.md, Resolution #4), so 420 m³ is over the cap at 884 m² only.
  it('[+PRE-ROCK] 885 m² cap: 420 m³ is over the cap on 884 m² (row 727) but not on 885 m² (row 13626)', () => {
    const a: Answers = { permit: 'BP', building_type: 'sfd', work: 'pool_new', construction_value: 100_000, rock_removal: 'blasting', rock_volume_m3: 420 };
    const small = realParcel(727, '1488 20th Street');
    const large = realParcel(13626, '1305 Lawson Avenue');
    expect(small.lot_area_m2).toBe(884);
    expect(large.lot_area_m2).toBe(885);
    const e1 = expectEv(small, a, hasNext('rock-removal-permit'), hasWarn('rock-removal-limits'),
      hasWarn('rock-volume-cap', { severity: 'warning', flag: { q: ['Q-SOIL-1'], unsure: [] }, rows: ['PRE-ROCK'] }));
    const e2 = expectEv(large, a, hasNext('rock-removal-permit'), hasWarn('rock-removal-limits'), noWarn('rock-volume-cap'));
    const ids = (e: Evaluation) => [...e.prerequisites.map((x) => x.id), ...e.warnings.map((x) => x.id), ...e.fees.map((x) => x.id)].sort();
    expect(ids(e1).filter((x) => x !== 'rock-volume-cap')).toEqual(ids(e2));
    // 600 m³ is the cap on the larger lot; 601 m³ is over it.
    expectEv(large, { ...a, rock_volume_m3: 600 }, noWarn('rock-volume-cap'));
    expectEv(large, { ...a, rock_volume_m3: 601 }, hasWarn('rock-volume-cap'));
  });
});
