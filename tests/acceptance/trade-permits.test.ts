/**
 * Electrical (EL), plumbing/drainage/hot water (MECH), sprinkler (SPR) and gas
 * (Technical Safety BC pointer) (matrix §14–16, RULES-CONTRACT §13.6).
 */
import { describe, expect, it } from 'vitest';
import {
  COM_NEW3, P, P1989, P1990, PFORESHORE, PWILDFIRE, SFD_ADD, SFD_INT, SFD_NEW, parcel,
  asks, docIds, expectEv, hasDoc, hasFee, hasNext, hasPermit, hasWarn, noDoc, noFee, noNext, noPermit, noWarn, notAsks, rowOutputs, silent,
} from './helpers';
import type { Answers } from '../../src/rules/contract';

const el = (a: Answers = {}): Answers => ({ permit: 'EL', building_type: 'sfd', applicant_role: 'contractor', contractor: { name: 'Spark Electric' }, ...a });
const mech = (a: Answers = {}): Answers => ({ permit: 'MECH', building_type: 'sfd', applicant_role: 'contractor', contractor: { name: 'Pipe Co' }, ...a });
const spr = (a: Answers = {}): Answers => ({ permit: 'SPR', building_type: 'commercial', code_part: 3, applicant_role: 'contractor', contractor: { name: 'Fire Co' }, ...a });

describe('Electrical permit (EL)', () => {
  it('[+EL-001] [+EL-003] EL: primary EL permit, S46 form, declaration (Q-EL-1)', () =>
    expectEv(P, el(),
      hasPermit('EL', { role: 'primary', issuer: 'district', rows: ['EL-001'] }),
      hasDoc('electrical-application-form', { when: 'generated', permit: 'EL', department: 'permits_inspections', flag: true, rows: ['EL-001'] }), // C1
      hasDoc('electrical-declaration', { when: 'application', permit: 'EL', flag: { q: ['Q-EL-1'], unsure: [] }, rows: ['EL-003'] }),
      noDoc('application-form')));
  // Applicant review M7: a new house now lists the related electrical permit (EL-001, S05 s.15.1), so the
  // "EL-001 silent on a BP" check uses an interior alteration with no electrical work.
  it('[-EL-001] [-EL-003] BP: no S46 form or declaration', () =>
    expectEv(P, { ...SFD_INT, trade_work: [] }, noDoc('electrical-application-form'), noDoc('electrical-declaration'), silent('EL-001'), silent('EL-003')));
  it('[+EL-001] [-EL-003] BP for a new house: related electrical permit, no S46 form', () =>
    expectEv(P, SFD_NEW, hasPermit('EL', { role: 'related', rows: ['EL-001'] }), noDoc('electrical-application-form'), noDoc('electrical-declaration'), silent('EL-003')));

  it('[+EL-002] contractor doing the work: business licence asked', () =>
    expectEv(P, el(), asks('contractor_business_licence', { rows: ['EL-002'] }), asks('contractor', { rows: ['EL-001'] })));
  it('[-EL-002] homeowner doing own work, no contractor named: not asked', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', applicant_role: 'owner', homeowner_doing_own_work: 'yes' },
      notAsks('contractor_business_licence'), notAsks('contractor'), asks('homeowner_doing_own_work', { rows: ['EL-007'] })));

  it('[+EL-004] heat pump / generator / AC / EV: site plan', () =>
    expectEv(P, el({ heat_pump_generator_ac_ev: 'yes' }), hasDoc('electrical-site-plan', { permit: 'EL', flag: false, rows: ['EL-004'] }), asks('is_heat_pump_only')));
  it('[-EL-004] none', () => expectEv(P, el({ heat_pump_generator_ac_ev: 'no' }), noDoc('electrical-site-plan'), notAsks('is_heat_pump_only')));

  it('[+EL-005] EV charger at a house: load calculation, firm', () =>
    expectEv(P, el({ ev_charger: 'yes' }), hasDoc('load-calculation', { permit: 'EL', flag: false, rows: ['EL-005'] })));
  it('[+EL-005] EV charger at a multi-family building: Q-EL-3', () =>
    expectEv(P, el({ building_type: 'multi_family', ev_charger: 'yes' }), hasDoc('load-calculation', { flag: { q: ['Q-EL-3'], unsure: [] } })));
  it('[+EL-005] EV charger, building type not given: Q-EL-3', () =>
    expectEv(P, { permit: 'EL', ev_charger: 'yes' }, hasDoc('load-calculation', { flag: { qIncl: ['Q-EL-3'] } })));
  it('[-EL-005] no EV charger', () => expectEv(P, el({ ev_charger: 'no' }), noDoc('load-calculation'), silent('EL-005')));

  it('[+EL-006] electrical value 5,000: F-EL-1 = 150 + 8.50 × ceilH(4,000) = 150 + 340 = 490', () =>
    expectEv(P, el({ electrical_value: 5000 }),
      hasFee('F-EL-1', { amount: 490, kind: 'fee', payable: 'application', inputs: { v: 5000 }, rows: ['F-EL-1', 'F-EL-2', 'EL-006'] }),
      asks('electrical_value', { rows: ['EL-006'] })));
  it('[-EL-006] BP: no electrical fee', () => expectEv(P, SFD_NEW, noFee('F-EL-1'), silent('EL-006'), notAsks('electrical_value')));

  it('[+EL-007] homeowner doing own electrical work: info', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', applicant_role: 'owner', homeowner_doing_own_work: 'yes' },
      hasWarn('homeowner-electrical', { severity: 'info', rows: ['EL-007'] })));
  it('[-EL-007] contractor doing the work', () => expectEv(P, el({ homeowner_doing_own_work: 'no' }), noWarn('homeowner-electrical')));

  it('[+EL-008] new or relocated service: BC Hydro', () =>
    expectEv(P, el({ el_new_or_relocated_service: 'yes' }), hasNext('bc-hydro-service', { when: 'beforeIssuance', rows: ['EL-008'] }) /* m13: EL-008 timing is 'before work' */));
  it('[-EL-008] no service change', () => expectEv(P, el({ el_new_or_relocated_service: 'no' }), noNext('bc-hydro-service')));

  it('[+EL-010] EL for a new commercial building: annual permit', () =>
    expectEv(P, el({ building_type: 'commercial', work: 'new' }), hasNext('annual-electrical-permit', { when: 'beforeOccupancy', rows: ['EL-010'] })));
  it('[+EL-010] BP for a new MF building', () => expectEv(P, { ...COM_NEW3, building_type: 'multi_family' }, hasNext('annual-electrical-permit')));
  it('[-EL-010] EL for a new house; BP commercial addition', () => {
    expectEv(P, el({ work: 'new' }), noNext('annual-electrical-permit'));
    expectEv(P, { ...COM_NEW3, work: 'addition' }, noNext('annual-electrical-permit'), silent('EL-010'));
  });

  // Matrix EL-011 trigger: "builtPre1990 and renovation work" (CONTRACT-ISSUES.md, Resolution #1), so the
  // trade-permit tests below say the work is a renovation.
  const reno: Answers = { work: 'alteration_interior' };
  it('[+EL-011] EL renovation in a 1989 building: hazmat survey (EL), Q-HAZ-2', () =>
    expectEv(P1989, el(reno), hasDoc('hazmat-survey', { when: 'beforeIssuance', permit: 'EL', flag: { q: ['Q-HAZ-2'], unsure: [] }, rows: ['EL-011'] })));
  it('[+EL-011] MECH and SPR renovation in a 1989 building: survey belongs to that permit', () => {
    expectEv(P1989, mech(reno), hasDoc('hazmat-survey', { permit: 'MECH', rows: ['EL-011'] }));
    expectEv(P1989, spr(reno), hasDoc('hazmat-survey', { permit: 'SPR', rows: ['EL-011'] }));
  });
  it('[+EL-011] year unknown: built_pre_1990 asked; "unknown" flags', () => {
    expectEv(parcel({ year_built: null }), el(), asks('built_pre_1990', { rows: ['EL-011'] }));
    expectEv(parcel({ year_built: null }), el({ ...reno, built_pre_1990: 'unknown' }), hasDoc('hazmat-survey', { flag: { unsure: ['built_pre_1990'], q: ['Q-HAZ-2'] } }));
  });
  it('[-EL-011] EL renovation in a 1990 building', () => expectEv(P1990, el(reno), noDoc('hazmat-survey'), silent('EL-011')));
  it('[-EL-011] EL in a 1989 building, not renovation work (e.g. EV charger, work not given): no survey; work asked', () =>
    expectEv(P1989, el({ ev_charger: 'yes' }), noDoc('hazmat-survey'), silent('EL-011'), asks('work', { rows: ['EL-011'] })));

  it('[+EL-013] heat pump only, wildfire DPA lot: DP exemption warning (Q-DP-3)', () =>
    expectEv(PWILDFIRE, el({ heat_pump_generator_ac_ev: 'yes', is_heat_pump_only: 'yes' }),
      hasWarn('heat-pump-dp-exemption', { severity: 'warning', flag: { q: ['Q-DP-3'] }, rows: ['EL-013'] })));
  it('[+EL-013] BP heat pump on a foreshore lot; lot with known DPA codes', () => {
    expectEv(PFORESHORE, { ...SFD_ADD, is_heat_pump_only: 'yes' }, hasWarn('heat-pump-dp-exemption'));
    expectEv(parcel({ dpa_codes: ['NE13'] }), el({ heat_pump_generator_ac_ev: 'yes', is_heat_pump_only: 'yes' }), hasWarn('heat-pump-dp-exemption'));
  });
  it('[-EL-013] heat pump on a lot in no known DPA', () =>
    expectEv(P, el({ heat_pump_generator_ac_ev: 'yes', is_heat_pump_only: 'yes' }), noWarn('heat-pump-dp-exemption'), silent('EL-013')));

  it('worked example B: EL, SFD, EV charger, no values', () => {
    const e = expectEv(P1990, { permit: 'EL', building_type: 'sfd', ev_charger: 'yes' },
      hasFee('F-EL-1', { amount: null }), asks('contractor_business_licence'));
    expect(docIds(e).sort()).toEqual(['electrical-application-form', 'electrical-declaration', 'load-calculation'].sort());
  });
});

describe('Mechanical permit (MECH) and sprinkler permit (SPR)', () => {
  it('[+MECH-001] MECH: primary MECH, S51 form', () =>
    expectEv(P, mech(),
      hasPermit('MECH', { role: 'primary', issuer: 'district', rows: ['MECH-001'] }),
      hasDoc('mechanical-application-form', { when: 'generated', permit: 'MECH', flag: true, rows: ['MECH-001'] }) /* C1 */));
  it('[+MECH-001] [+SPR-001] [+SPR-003] SPR: primary SPR cites MECH-001, SPR-001, SPR-003; S51 belongs to SPR; sprinkler drawings', () =>
    expectEv(P, spr(),
      hasPermit('SPR', { role: 'primary', rows: ['MECH-001', 'SPR-001', 'SPR-003'] }),
      hasDoc('mechanical-application-form', { permit: 'SPR' }),
      hasDoc('sprinkler-drawings', { when: 'application', permit: 'SPR', department: 'fire', flag: false, rows: ['SPR-003'] })));
  it('[-MECH-001] [-SPR-003] EL permit', () => expectEv(P, el(), noDoc('mechanical-application-form'), noDoc('sprinkler-drawings'), silent('MECH-001')));
  it('[-SPR-003] BP for a new house (related SPR only, no drawings)', () => expectEv(P, SFD_NEW, hasPermit('SPR', { role: 'related' }), noDoc('sprinkler-drawings')));

  it('[+MECH-002] MECH for a multi-family building: schematics', () =>
    expectEv(P, mech({ building_type: 'multi_family' }), hasDoc('mechanical-schematics', { permit: 'MECH', rows: ['MECH-002'] }), asks('building_type', { rows: ['MECH-002'] })));
  it('[+MECH-002] SPR for a commercial building: schematics belong to SPR', () => expectEv(P, spr(), hasDoc('mechanical-schematics', { permit: 'SPR' })));
  it('[-MECH-002] MECH for a house; MECH for an industrial building', () => {
    expectEv(P, mech(), noDoc('mechanical-schematics'));
    expectEv(P, mech({ building_type: 'industrial' }), noDoc('mechanical-schematics'), silent('MECH-002'));
  });

  it('[+MECH-003] MECH Part 3: letter of assurance', () =>
    expectEv(P, mech({ building_type: 'commercial', code_part: 3 }), hasDoc('mechanical-letter-of-assurance', { permit: 'MECH', flag: false, rows: ['MECH-003'] })));
  it('[-MECH-003] MECH for a house (Part 9 by default)', () => expectEv(P, mech(), noDoc('mechanical-letter-of-assurance'), silent('MECH-003')));

  it('[+MECH-004] hydronic heating: design package; F-HW-1 cites MECH-004', () =>
    expectEv(P, mech({ hydronic_heating: 'yes', mech: { hot_water_input_kbtu: 120 } }),
      hasDoc('hydronic-design', { permit: 'MECH', rows: ['MECH-004'] }),
      // F-HW-1 = 150 + 3.65 × 120 = 588
      hasFee('F-HW-1', { amount: 588, rows: ['F-HW-1', 'MECH-004'] })));
  it('[-MECH-004] no hydronic heating', () => expectEv(P, mech({ hydronic_heating: 'no' }), noDoc('hydronic-design'), silent('MECH-004')));

  it('[+MECH-005] MECH by a contractor: contractor and licence asked', () =>
    expectEv(P, mech(), asks('contractor', { rows: ['MECH-005'] }), asks('contractor_business_licence', { rows: ['MECH-005'] })));
  it('[-MECH-005] [+MECH-006] homeowner plumber: competency proof, no contractor question', () =>
    expectEv(P, { permit: 'MECH', building_type: 'sfd', applicant_role: 'owner', homeowner_doing_own_work: 'yes' },
      notAsks('contractor'), notAsks('contractor_business_licence'),
      hasDoc('homeowner-competency', { when: 'application', permit: 'MECH', rows: ['MECH-006'] })));
  it('[-MECH-006] EL homeowner: no plumbing competency document', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', applicant_role: 'owner', homeowner_doing_own_work: 'yes' }, noDoc('homeowner-competency')));

  it('[+MECH-007] BP new house: related MECH permit cites MECH-007', () =>
    expectEv(P, SFD_NEW, hasPermit('MECH', { role: 'related', department: 'permits_inspections', rows: ['MECH-007'] })));
  it('[+MECH-007] BP addition with new drainage', () => expectEv(P, { ...SFD_ADD, drainage_work: 'yes' }, hasPermit('MECH', { rows: ['MECH-007'] }), asks('drainage_work')));
  it('[-MECH-007] BP new accessory building, no drainage', () =>
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new' }, noPermit('MECH'), silent('MECH-007')));
  it('[-MECH-007] BP addition, no drainage work', () => expectEv(P, { ...SFD_ADD, drainage_work: 'no' }, noPermit('MECH')));

  it('[+MECH-008] MECH with an infiltration system: design belongs to MECH', () =>
    expectEv(P, mech({ infiltration_system: 'yes' }), hasDoc('infiltration-design', { permit: 'MECH', rows: ['MECH-008'], notRows: ['BP-SFD-019'] }), asks('infiltration_system', { rows: ['MECH-008'] })));
  it('[-MECH-008] no infiltration', () => expectEv(P, mech({ infiltration_system: 'no' }), noDoc('infiltration-design'), silent('MECH-008')));

  it('[+MECH-010] BP with a lawn sprinkler backflow preventer: related MECH', () =>
    expectEv(P, { ...SFD_ADD, lawn_sprinkler_backflow: 'yes' }, hasPermit('MECH', { rows: ['MECH-010'] })));
  it('[-MECH-010] none', () => expectEv(P, { ...SFD_ADD, lawn_sprinkler_backflow: 'no' }, silent('MECH-010')));

  it('[+MECH-011] ground-source geothermal on a MECH permit', () =>
    expectEv(P, mech({ geothermal: 'ground' }), hasDoc('geothermal-schedules', { permit: 'MECH', rows: ['MECH-011'] }), noDoc('ocean-geothermal-approval')));
  it('[+MECH-011] ocean geothermal on a BP new house: Environment approval too', () =>
    expectEv(P, { ...SFD_NEW, geothermal: 'ocean' }, hasDoc('geothermal-schedules'), hasDoc('ocean-geothermal-approval', { department: 'environment', rows: ['MECH-011'] })));
  it('[-MECH-011] no geothermal', () => expectEv(P, mech({ geothermal: 'none' }), noDoc('geothermal-schedules'), noDoc('ocean-geothermal-approval')));

  it('[+MECH-012] new Part 9 house: ventilation checklist, Q-MECH-3', () =>
    expectEv(P, SFD_NEW, hasWarn('ventilation-checklist', { severity: 'info', flag: { q: ['Q-MECH-3'] }, rows: ['MECH-012'] })));
  it('[-MECH-012] new Part 3 commercial; SFD addition', () => {
    expectEv(P, COM_NEW3, noWarn('ventilation-checklist'));
    expectEv(P, SFD_ADD, noWarn('ventilation-checklist'), silent('MECH-012'));
  });

  it('[+MECH-013] dry well outlet on a BP: Q-LD-5, permit BP', () =>
    expectEv(P, { ...SFD_NEW, storm_outlet: 'dry_well' }, hasDoc('dry-well-design', { permit: 'BP', department: 'land_development', flag: { q: ['Q-LD-5'], unsure: [] }, rows: ['MECH-013'] })));
  it('[+MECH-013] dry well on a MECH permit: permit MECH', () => expectEv(P, mech({ storm_outlet: 'dry_well' }), hasDoc('dry-well-design', { permit: 'MECH' })));
  it('[-MECH-013] storm sewer outlet', () => expectEv(P, { ...SFD_NEW, storm_outlet: 'sewer' }, noDoc('dry-well-design'), silent('MECH-013')));

  it('[+SPR-001] BP new commercial: related SPR cites SPR-001', () => expectEv(P, COM_NEW3, hasPermit('SPR', { role: 'related', department: 'fire', rows: ['SPR-001'] })));
  it('[-SPR-001] BP addition', () => expectEv(P, SFD_ADD, noPermit('SPR'), silent('SPR-001')));

  it('[+SPR-002] new sprinkler system: rp:fire_suppression on the SPR permit, no Schedule A', () =>
    expectEv(P, spr({ new_sprinkler_system: 'yes' }), hasDoc('rp:fire_suppression', { permit: 'SPR', flag: false, rows: ['SPR-002'] }), noDoc('schedule-a')));
  it('[+SPR-002] 21 heads new or relocated', () => expectEv(P, spr({ new_sprinkler_system: 'no', sprinkler_heads_new_or_relocated: 21 }), hasDoc('rp:fire_suppression')));
  it('[-SPR-002] 20 heads, not a new system', () =>
    expectEv(P, spr({ new_sprinkler_system: 'no', sprinkler_heads_new_or_relocated: 20 }), noDoc('rp:fire_suppression'), silent('SPR-002')));

  it('[+SPR-004] [+SPR-005] BP new Part 3 commercial: standpipes (flagged), certificates', () =>
    expectEv(P, COM_NEW3,
      hasNext('standpipes-during-construction', { when: 'duringConstruction', flag: true, rows: ['SPR-004'] }),
      hasNext('sprinkler-certificates', { when: 'beforeOccupancy', rows: ['SPR-005'] })));
  it('[+SPR-005] [-SPR-004] SPR permit on an existing Part 3 commercial building', () =>
    expectEv(P, spr(), hasNext('sprinkler-certificates'), noNext('standpipes-during-construction')));
  it('[-SPR-004] [-SPR-005] BP Part 3 commercial addition; Part 9 new', () => {
    expectEv(P, { ...COM_NEW3, work: 'addition' }, noNext('standpipes-during-construction'), noNext('sprinkler-certificates'));
    expectEv(P, { ...COM_NEW3, code_part: 9 }, noNext('standpipes-during-construction'), noNext('sprinkler-certificates'));
  });
});

describe('Gas (Technical Safety BC) and fuel-fired appliances', () => {
  it('[+GAS-001] worked example C: deck with gas work → external TSBC pointer, no gas fee', () => {
    const e = expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'deck', gas_work: 'yes' },
      hasPermit('TSBC_GAS', { role: 'external', issuer: 'technical_safety_bc', department: null, url: 'https://www.technicalsafetybc.ca/', rows: ['GAS-001'] }),
      asks('gas_work', { rows: ['GAS-001'] }));
    expect(rowOutputs(e, 'GAS-001').every((o) => o.kind === 'permit')).toBe(true);
    for (const f of e.fees) expect(f.rowIds).not.toContain('GAS-001');
  });
  it('[+GAS-001] gas work on an EL permit too', () => expectEv(P, el({ gas_work: 'yes' }), hasPermit('TSBC_GAS', { role: 'external' })));
  it('[-GAS-001] no gas work', () => expectEv(P, { ...SFD_ADD, gas_work: 'no' }, noPermit('TSBC_GAS'), silent('GAS-001')));
  it('[+GAS-002] [+BP-OTH-003] fireplace or fuel-fired appliance: warning, Q-GAS-1', () =>
    expectEv(P, { ...SFD_ADD, fuel_fired_or_chimney: 'yes' }, hasWarn('fuel-fired-permit', { severity: 'warning', flag: { q: ['Q-GAS-1'] }, rows: ['BP-OTH-003', 'GAS-002'] })));
  it('[+GAS-002] [+BP-OTH-003] on a MECH permit', () => expectEv(P, mech({ fuel_fired_or_chimney: 'yes' }), hasWarn('fuel-fired-permit')));
  it('[-GAS-002] [-BP-OTH-003] none', () => expectEv(P, { ...SFD_ADD, fuel_fired_or_chimney: 'no' }, noWarn('fuel-fired-permit'), silent('GAS-002'), silent('BP-OTH-003')));
});

describe('Other building permits (BP-OTH)', () => {
  it('[+BP-OTH-001] building move: package before issuance', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'building_move', construction_value: 100_000 },
      hasDoc('building-move-package', { when: 'beforeIssuance', permit: 'BP', flag: false, rows: ['BP-OTH-001'] })));
  it('[-BP-OTH-001] addition', () => expectEv(P, SFD_ADD, noDoc('building-move-package'), silent('BP-OTH-001')));
  it('[+BP-OTH-002] temporary building V = 40,000: package and F-DEP-8 = 10% = 4,000', () =>
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'temporary_building', construction_value: 40_000 },
      hasDoc('temporary-building-package', { when: 'application', rows: ['BP-OTH-002'] }),
      hasFee('F-DEP-8', { amount: 4000, kind: 'deposit', payable: 'issuance', rows: ['F-DEP-8', 'BP-OTH-002', 'BP-ALL-017'] }),
      noFee('F-DEP-1'), noFee('F-DEP-2')));
  it('[-BP-OTH-002] addition', () => expectEv(P, SFD_ADD, noDoc('temporary-building-package'), noFee('F-DEP-8'), silent('BP-OTH-002')));
});
