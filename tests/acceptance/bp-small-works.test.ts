/**
 * Building Permit: coach house, secondary suite, accessory buildings, retaining
 * walls, pools, solar (matrix §4–9, RULES-CONTRACT §13.3).
 */
import { describe, it } from 'vitest';
import {
  P, P1989, P1990, SFD_ADD, SFD_NEW, parcel,
  asks, expectEv, hasDoc, hasFee, hasNext, hasPermit, hasPre, hasWarn, noDoc, noFee, noNext, noPermit, noPre, noWarn, notAsks, silent,
} from './helpers';
import type { Answers } from '../../src/rules/contract';

const ch = (a: Answers = {}): Answers => ({ permit: 'BP', building_type: 'coach_house', work: 'new', construction_value: 450_000, ...a });
const ss = (a: Answers = {}): Answers => ({ permit: 'BP', building_type: 'sfd', work: 'secondary_suite', construction_value: 90_000, ...a });
const acc = (a: Answers = {}): Answers => ({ permit: 'BP', building_type: 'accessory', work: 'new', construction_value: 40_000, ...a });
const rw = (a: Answers = {}): Answers => ({ permit: 'BP', building_type: 'sfd', work: 'retaining_wall', construction_value: 30_000, ...a });
const pool = (a: Answers = {}): Answers => ({ permit: 'BP', building_type: 'sfd', work: 'pool_new', construction_value: 120_000, ...a });
const solar = (a: Answers = {}): Answers => ({ permit: 'BP', building_type: 'sfd', work: 'solar', construction_value: 30_000, ...a });

describe('Coach house (BP-CH)', () => {
  it('[+BP-CH-001] new coach house: housing form', () =>
    expectEv(P, ch({ storeys: 2 }), hasDoc('housing-form-new', { department: 'planning', rows: ['BP-CH-001'], flag: false })));
  it('[-BP-CH-001] coach house addition', () => expectEv(P, ch({ work: 'addition' }), silent('BP-CH-001')));

  it('[+BP-CH-002] [+PRE-CH] two storeys: coach house DP before application, firm, $3,025', () =>
    expectEv(P, ch({ storeys: 2, has_basement: 'no' }),
      hasPre('PRE-CH', { status: 'required', gate: 'beforeApplication', blocks: ['BP'], department: 'planning', flag: false, rows: ['PRE-CH', 'BP-CH-002', 'BP-ALL-007'] }),
      hasFee('F-PRE-CH', { amount: 3025, kind: 'fee', payable: 'separatePermit' })));
  it('[-BP-CH-002] [-PRE-CH] one storey, no basement, no variance: exempt', () =>
    expectEv(P, ch({ storeys: 1, has_basement: 'no', variance: 'none' }), noPre('PRE-CH'), noFee('F-PRE-CH'), silent('BP-CH-002')));
  it('[+BP-CH-002] one storey with a basement: firm', () => expectEv(P, ch({ storeys: 1, has_basement: 'yes' }), hasPre('PRE-CH', { flag: false })));
  it('[+BP-CH-002] one storey, basement unknown: flagged with has_basement', () =>
    expectEv(P, ch({ storeys: 1, has_basement: 'unknown' }), hasPre('PRE-CH', { flag: { q: [], unsure: ['has_basement'] } })));
  it('[+BP-CH-002] storeys not entered: flagged with storeys', () =>
    expectEv(P, ch({ has_basement: 'no' }), hasPre('PRE-CH', { flag: { unsureIncl: ['storeys'] } })));
  it('[+BP-CH-002] one storey, no basement, but a variance', () =>
    expectEv(P, ch({ storeys: 1, has_basement: 'no', variance: 'bov' }), hasPre('PRE-CH')));
  it('[+BP-CH-002] coach house addition: flagged (small-change exemption), no Q', () =>
    expectEv(P, ch({ work: 'addition' }), hasPre('PRE-CH', { flag: { q: [] } })));
  it('[-BP-CH-002] coach house interior alteration', () => expectEv(P, ch({ work: 'alteration_interior' }), noPre('PRE-CH')));

  it('[+BP-CH-003] coach house limits: info; warning above two storeys', () => {
    expectEv(P, ch({ storeys: 2 }), hasWarn('coach-house-limits', { severity: 'info', rows: ['BP-CH-003'] }));
    expectEv(P, ch({ storeys: 3 }), hasWarn('coach-house-limits', { severity: 'warning' }));
  });
  it('[+BP-CH-003] RD zone: Q-CH-1', () =>
    expectEv(parcel({ zone: 'RD1' }), ch({ storeys: 2 }), hasWarn('coach-house-limits', { flag: { qIncl: ['Q-CH-1'] } })));
  it('[-BP-CH-003] SFD', () => expectEv(P, SFD_NEW, noWarn('coach-house-limits')));

  it('[+BP-CH-004] new coach house energy target cites BP-CH-004', () =>
    expectEv(P, ch({ storeys: 2 }), hasWarn('energy-target', { rows: ['BP-SFD-016', 'BP-CH-004'] })));
  it('[-BP-CH-004] new SFD energy target does not cite BP-CH-004', () =>
    expectEv(P, SFD_NEW, hasWarn('energy-target', { notRows: ['BP-CH-004'] }), silent('BP-CH-004')));

  it('[+BP-CH-005] coach house: suite business licence after final, flagged', () =>
    expectEv(P, ch({ storeys: 2 }), hasNext('suite-business-licence', { when: 'afterFinal', flag: true, rows: ['BP-CH-005'] }), asks('suite_rented', { rows: ['BP-CH-005'] })));
  it('[-BP-CH-005] SFD', () => expectEv(P, SFD_NEW, noNext('suite-business-licence'), notAsks('suite_rented')));

  it('[+BP-CH-006] coach house deposit F-DEP-2: 0.0075 × 450,000 = 3,375', () =>
    expectEv(P, ch({ storeys: 2 }), hasFee('F-DEP-2', { amount: 3375, kind: 'deposit', rows: ['BP-SFD-030', 'BP-CH-006'] })));
  it('[-BP-CH-006] SFD deposit does not cite BP-CH-006', () => expectEv(P, SFD_ADD, hasFee('F-DEP-2', { notRows: ['BP-CH-006'] })));
});

describe('Secondary suite (BP-SS)', () => {
  it('[+BP-SS-001] [+BP-SS-002] [+BP-SS-003] suite: application form, housing form, suite limits', () =>
    expectEv(P, ss(),
      hasDoc('application-form', { rows: ['BP-SS-001'] }),
      hasDoc('housing-form-new', { rows: ['BP-SS-002', 'BP-SFD-001'] }),
      hasWarn('suite-limits', { severity: 'info', rows: ['BP-SS-003'] })));
  it('[-BP-SS-001] [-BP-SS-002] [-BP-SS-003] SFD addition', () =>
    expectEv(P, SFD_ADD, silent('BP-SS-001'), silent('BP-SS-002'), noWarn('suite-limits'), noDoc('housing-form-new')));

  it('[+BP-SS-004] new SFD with a suite: Step Code cites BP-SS-004', () =>
    expectEv(P, { ...SFD_NEW, includes_secondary_suite: 'yes' }, hasDoc('step-code', { rows: ['BP-SFD-014', 'BP-SS-004'] }), asks('includes_secondary_suite', { rows: ['BP-SS-004'] })));
  it('[-BP-SS-004] new SFD without a suite; Passive House with a suite', () => {
    expectEv(P, { ...SFD_NEW, includes_secondary_suite: 'no' }, hasDoc('step-code', { notRows: ['BP-SS-004'] }), silent('BP-SS-004'));
    expectEv(P, { ...SFD_NEW, includes_secondary_suite: 'yes', energy_path: 'passive_house' }, noDoc('step-code'), silent('BP-SS-004'));
  });

  it('[+BP-SS-005] electrical permit, house with a suite: load calculation (EL), flagged', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', includes_secondary_suite: 'yes' },
      hasDoc('load-calculation', { permit: 'EL', when: 'application', flag: true, rows: ['BP-SS-005'] })));
  it('[+BP-SS-005] electrical permit for suite work', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', work: 'secondary_suite' }, hasDoc('load-calculation', { rows: ['BP-SS-005'] })));
  it('[-BP-SS-005] electrical permit, no suite, no EV charger', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', includes_secondary_suite: 'no', ev_charger: 'no' }, noDoc('load-calculation')));

  it('[+BP-SS-006] suite: business licence next step cites BP-SS-006', () =>
    expectEv(P, ss(), hasNext('suite-business-licence', { rows: ['BP-SS-006'], flag: true })));
  it('[-BP-SS-006] SFD addition', () => expectEv(P, SFD_ADD, silent('BP-SS-006')));

  it('[+BP-SS-007] suite in a 1989 house: hazmat survey cites BP-SS-007', () =>
    expectEv(P1989, ss(), hasDoc('hazmat-survey', { rows: ['BP-SS-007'], flag: false })));
  it('[-BP-SS-007] suite in a 1990 house', () => expectEv(P1990, ss(), noDoc('hazmat-survey'), silent('BP-SS-007')));
});

describe('Accessory buildings, garages, decks (BP-ACC)', () => {
  it('[+BP-ACC-001] accessory building 9.9 m²: no permit needed (stop)', () =>
    expectEv(P, acc({ accessory_floor_area_m2: 9.9 }), hasWarn('accessory-no-permit', { severity: 'stop', rows: ['BP-ACC-001'] }), asks('accessory_floor_area_m2')));
  it('[-BP-ACC-001] accessory building exactly 10 m²', () => expectEv(P, acc({ accessory_floor_area_m2: 10 }), noWarn('accessory-no-permit')));
  it('[-BP-ACC-001] floor area not entered', () => expectEv(P, acc(), noWarn('accessory-no-permit'), silent('BP-ACC-001')));
  it('[+BP-ACC-001] accessory structure on an SFD lot, 5 m²', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'accessory_structure', accessory_floor_area_m2: 5 }, hasWarn('accessory-no-permit')));

  it('[+BP-ACC-003] accessory with protected trees cut: site survey', () =>
    expectEv(P, acc({ protected_trees_to_cut: 'yes', protected_trees_count: 1 }), hasDoc('site-survey', { rows: ['BP-ACC-003'], flag: false })));
  it('[-BP-ACC-003] accessory, no trees cut', () => expectEv(P, acc({ protected_trees_to_cut: 'no' }), noDoc('site-survey'), silent('BP-ACC-003')));

  it('[+BP-ACC-004] accessory building V = 40,000: F-DEP-3 = max(500, 300) = 500', () =>
    expectEv(P, acc(), hasFee('F-DEP-3', { amount: 500, kind: 'deposit', payable: 'issuance', flag: false, rows: ['F-DEP-3', 'BP-ACC-004', 'BP-ALL-017'] }), noFee('F-DEP-2')));
  it('[+BP-ACC-004] SFD garage V = 100,000: F-DEP-2 = max(2,500, 750) = 2,500, Q-FEE-4', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'garage_carport', construction_value: 100_000 },
      hasFee('F-DEP-2', { amount: 2500, rows: ['BP-ACC-004'], flag: { q: ['Q-FEE-4'], unsure: [] } })));
  it('[+BP-ACC-004] SFD deck: F-DEP-2 cites BP-ACC-004', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'deck', construction_value: 20_000 }, hasFee('F-DEP-2', { rows: ['BP-ACC-004'] })));
  it('[-BP-ACC-004] SFD addition', () => expectEv(P, SFD_ADD, hasFee('F-DEP-2', { notRows: ['BP-ACC-004'] }), silent('BP-ACC-004')));

  it('[+BP-ACC-005] accessory with a declared structural engineer: rp:structural cites BP-ACC-005', () =>
    expectEv(P, acc({ registered_professionals: ['structural'] }), hasDoc('rp:structural', { rows: ['BP-SFD-011', 'BP-ACC-005'], flag: false })));
  it('[-BP-ACC-005] SFD addition with a declared engineer', () =>
    expectEv(P, { ...SFD_ADD, registered_professionals: ['mechanical'] }, hasDoc('rp:mechanical', { notRows: ['BP-ACC-005'] }), silent('BP-ACC-005')));
});

describe('Retaining walls (BP-RW), 1.2 m boundary', () => {
  it('[+BP-RW-001] 1.2 m, not steep or tiered: no permit (stop)', () =>
    expectEv(P, rw({ retaining_wall_exposed_height_m: 1.2, retaining_wall_steep_or_tiered: 'no' }),
      hasWarn('retaining-wall-no-permit', { severity: 'stop', rows: ['BP-RW-001'] }), asks('retaining_wall_exposed_height_m', { rows: ['BP-RW-001'] })));
  it('[-BP-RW-001] 1.21 m', () => expectEv(P, rw({ retaining_wall_exposed_height_m: 1.21, retaining_wall_steep_or_tiered: 'no' }), noWarn('retaining-wall-no-permit')));
  it('[-BP-RW-001] 1.0 m but steep/tiered not answered', () => expectEv(P, rw({ retaining_wall_exposed_height_m: 1.0 }), noWarn('retaining-wall-no-permit'), silent('BP-RW-001')));

  it('[+BP-RW-002] 1.21 m: rp:structural and Schedule A', () =>
    expectEv(P, rw({ retaining_wall_exposed_height_m: 1.21, retaining_wall_steep_or_tiered: 'no' }),
      hasDoc('rp:structural', { rows: ['BP-RW-002'], flag: false }), hasDoc('schedule-a', { rows: ['BP-RW-002'], flag: false })));
  it('[+BP-RW-002] 1.0 m but steeper than 2H:1V', () =>
    expectEv(P, rw({ retaining_wall_exposed_height_m: 1.0, retaining_wall_steep_or_tiered: 'yes' }), hasDoc('rp:structural', { rows: ['BP-RW-002'] })));
  it('[-BP-RW-002] 1.2 m, not steep', () =>
    expectEv(P, rw({ retaining_wall_exposed_height_m: 1.2, retaining_wall_steep_or_tiered: 'no' }), noDoc('rp:structural'), silent('BP-RW-002')));

  it('[+BP-RW-003] retaining wall: site plan cites BP-RW-003', () =>
    expectEv(P, rw({ retaining_wall_exposed_height_m: 2 }), hasDoc('site-plan', { rows: ['BP-RW-003'] })));
  it('[-BP-RW-003] deck', () => expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'deck' }, silent('BP-RW-003')));

  it('[+BP-RW-005] retaining wall V = 30,000: F-DEP-2 = 2,500, Q-FEE-4', () =>
    expectEv(P, rw({ retaining_wall_exposed_height_m: 2 }), hasFee('F-DEP-2', { amount: 2500, rows: ['BP-RW-005', 'BP-ALL-017'], flag: { q: ['Q-FEE-4'], unsure: [] } })));
  it('[-BP-RW-005] deck deposit does not cite BP-RW-005', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'deck', construction_value: 20_000 }, hasFee('F-DEP-2', { notRows: ['BP-RW-005'] }), silent('BP-RW-005')));
});

describe('Pools and hot tubs (BP-POOL)', () => {
  it('[+BP-POOL-001] [+BP-POOL-002] [+BP-POOL-003] [+BP-POOL-004] new pool', () =>
    expectEv(P, pool(),
      hasDoc('application-form', { rows: ['BP-POOL-001'] }),
      hasDoc('pool-rp-opinion', { when: 'application', permit: 'BP', flag: false, rows: ['BP-POOL-002'] }),
      hasWarn('pool-fence', { severity: 'info', rows: ['BP-POOL-003'] }),
      hasPermit('MECH', { role: 'related', department: 'permits_inspections', rows: ['BP-POOL-004'] })));
  it('[+BP-POOL-002] pool repair', () => expectEv(P, pool({ work: 'pool_repair' }), hasDoc('pool-rp-opinion')));
  it('[-BP-POOL-001] [-BP-POOL-002] [-BP-POOL-003] [-BP-POOL-004] [+BP-POOL-008] pool decommissioning: warning only, Q-POOL-1', () =>
    expectEv(P, pool({ work: 'pool_decommission' }),
      hasDoc('application-form', { notRows: ['BP-POOL-001'] }), noDoc('pool-rp-opinion'), noWarn('pool-fence'), noPermit('MECH'),
      silent('BP-POOL-004'),
      hasWarn('pool-decommission', { severity: 'warning', flag: { q: ['Q-POOL-1'] }, rows: ['BP-POOL-008'] })));
  it('[-BP-POOL-008] new pool: no decommission warning', () => expectEv(P, pool(), noWarn('pool-decommission')));
  it('[+BP-POOL-004] mechanical permit with pool/hot tub: F-PL-4 cites BP-POOL-004', () =>
    expectEv(P, { permit: 'MECH', building_type: 'sfd', mech: { pool_hot_tub: true } }, hasFee('F-PL-4', { amount: 150, rows: ['F-PL-4', 'BP-POOL-004'] })));

  it('[+BP-POOL-005] pool with a declared engineer', () =>
    expectEv(P, pool({ registered_professionals: ['geotechnical'] }), hasDoc('rp:geotechnical', { rows: ['BP-POOL-005'] })));
  it('[-BP-POOL-005] decommission with a declared engineer', () =>
    expectEv(P, pool({ work: 'pool_decommission', registered_professionals: ['geotechnical'] }), silent('BP-POOL-005')));

  it('[+BP-POOL-006] pool at a multi-family building: VCH approval before occupancy', () =>
    expectEv(P, pool({ building_type: 'multi_family', code_part: 3 }), hasNext('vch-pool-approval', { when: 'beforeOccupancy', rows: ['BP-POOL-006'] })));
  it('[-BP-POOL-006] pool at a house', () => expectEv(P, pool(), noNext('vch-pool-approval')));

  it('[+BP-POOL-007] SFD pool V = 120,000: F-DEP-2 = 2,500, cites BP-POOL-007', () =>
    expectEv(P, pool(), hasFee('F-DEP-2', { amount: 2500, rows: ['BP-SFD-030', 'BP-POOL-007'], flag: false })));
  it('[-BP-POOL-007] SFD addition', () => expectEv(P, SFD_ADD, silent('BP-POOL-007')));
});

describe('Solar (BP-SOL)', () => {
  it('[+BP-SOL-001] [+BP-SOL-002] [+BP-SOL-004] [+BP-SOL-005] PV: form, $150 solar fee, EL permit, drawings, rp:structural, sequencing', () =>
    expectEv(P, solar({ solar_type: 'pv' }),
      hasDoc('application-form', { rows: ['BP-SOL-001'] }),
      hasFee('F-BP-R1', { amount: 150, kind: 'fee', payable: 'issuance', flag: { q: ['Q-SOL-1'], unsure: [] }, rows: ['F-BP-R1', 'BP-SOL-001'] }),
      noFee('F-BP-1'),
      hasFee('F-BP-2', { amount: 150 }),
      hasPermit('EL', { role: 'related', rows: ['BP-SOL-002'] }),
      hasDoc('solar-electrical-drawings', { when: 'application', permit: 'BP', rows: ['BP-SOL-002'] }),
      hasDoc('solar-drawings', { when: 'application', rows: ['BP-SOL-004'] }),
      hasDoc('rp:structural', { rows: ['BP-SOL-004'] }),
      noDoc('schedule-a'),
      hasWarn('solar-sequencing', { severity: 'info', rows: ['BP-SOL-005'] })));
  it('[+BP-SOL-004] solar with a second registered professional: Schedule A cites BP-SOL-004', () =>
    expectEv(P, solar({ solar_type: 'pv', registered_professionals: ['electrical'] }), hasDoc('schedule-a', { rows: ['BP-SOL-004'] })));
  it('[-BP-SOL-002] [+BP-SOL-003] hot water altering plumbing: MECH permit and plumbing drawings, no EL', () =>
    expectEv(P, solar({ solar_type: 'hot_water', solar_plumbing_altered: 'yes' }),
      noPermit('EL'), noDoc('solar-electrical-drawings'),
      hasPermit('MECH', { role: 'related', rows: ['BP-SOL-003'] }),
      hasDoc('solar-plumbing-drawings', { when: 'application', rows: ['BP-SOL-003'] })));
  it('[+BP-SOL-002] [+BP-SOL-003] both, plumbing altered', () =>
    expectEv(P, solar({ solar_type: 'both', solar_plumbing_altered: 'yes' }), hasPermit('EL'), hasPermit('MECH'), asks('solar_plumbing_altered', { rows: ['BP-SOL-003'] })));
  it('[-BP-SOL-003] hot water, plumbing not altered', () =>
    expectEv(P, solar({ solar_type: 'hot_water', solar_plumbing_altered: 'no' }), noDoc('solar-plumbing-drawings'), silent('BP-SOL-003')));
  it('[-BP-SOL-003] PV only, plumbing_altered "yes" but no hot water (solar_hot_water derived "no")', () =>
    expectEv(P, solar({ solar_type: 'pv', solar_plumbing_altered: 'yes' }), noDoc('solar-plumbing-drawings')));
  it('[+BP-SOL-005] electrical permit for solar work', () => expectEv(P, { permit: 'EL', building_type: 'sfd', work: 'solar' }, hasWarn('solar-sequencing')));
  it('[-BP-SOL-001] [-BP-SOL-002] [-BP-SOL-004] [-BP-SOL-005] SFD addition', () =>
    expectEv(P, SFD_ADD, silent('BP-SOL-001'), silent('BP-SOL-002'), noFee('F-BP-R1'), noDoc('solar-drawings'), noWarn('solar-sequencing')));
});
