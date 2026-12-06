/**
 * Fee estimates: worked examples from Fees and Charges Bylaw 5383 (2026
 * schedule) as cited in the matrix "Fees" section (RULES-CONTRACT §6, §13.8).
 * Expected values are computed by hand in the comments.
 *
 * ceilK(x) = ceil(max(0, x) / 1000); ceilH(x) = ceil(max(0, x) / 100).
 */
import { describe, expect, it } from 'vitest';
import { FEE_ESTIMATE_LABEL, FEE_SCHEDULE, DISCLAIMER, type Answers } from '../../src/rules/contract';
import {
  COM_NEW3, COM_TI9, MF_NEW3, P, SFD_NEW, parcel,
  expectEv, fee, feesOf, hasFee, noFee, silent,
} from './helpers';

const bp = (V: number | undefined, a: Answers = {}): Answers => ({
  permit: 'BP', building_type: 'sfd', work: 'addition', ...(V === undefined ? {} : { construction_value: V }), ...a,
});

describe('F-BP-1 building permit fee F(V)', () => {
  const cases: [number, number, string][] = [
    [0, 150, 'V < 5,001 → 150'],
    [5_000, 150, 'V < 5,001 → 150'],
    [5_001, 150, '150 + 14.70 × ceilK(0) = 150'],
    [6_000, 164.7, '150 + 14.70 × ceilK(999) = 150 + 14.70 = 164.70'],
    [100_000, 1546.5, '150 + 14.70 × ceilK(94,999) = 150 + 14.70 × 95 = 1,546.50'],
    [250_000, 3751.5, '150 + 14.70 × ceilK(244,999) = 150 + 14.70 × 245 = 3,751.50'],
    [250_001, 3751.5, '3,751.50 + 14.00 × ceilK(0) = 3,751.50'],
    [300_000, 4451.5, '3,751.50 + 14.00 × ceilK(49,999) = 3,751.50 + 700 = 4,451.50'],
    [500_000, 7251.5, '3,751.50 + 14.00 × ceilK(249,999) = 3,751.50 + 3,500 = 7,251.50'],
    [500_001, 7251.5, '7,251.50 + 12.75 × ceilK(0) = 7,251.50'],
    [600_000, 8526.5, '7,251.50 + 12.75 × ceilK(99,999) = 7,251.50 + 1,275 = 8,526.50'],
    [750_000, 10_439, '7,251.50 + 12.75 × ceilK(249,999) = 7,251.50 + 3,187.50 = 10,439'],
    [750_001, 10_439, '10,439 + 11.60 × ceilK(0) = 10,439'],
    [900_000, 12_179, '10,439 + 11.60 × ceilK(149,999) = 10,439 + 1,740 = 12,179'],
    [1_000_000, 13_339, '10,439 + 11.60 × ceilK(249,999) = 10,439 + 2,900 = 13,339'],
  ];
  for (const [V, F, why] of cases) {
    it(`[+F-BP-1] V = ${V}: ${why}`, () =>
      expectEv(P, bp(V), hasFee('F-BP-1', { amount: F, kind: 'fee', payable: 'issuance', inputs: { V }, rows: ['F-BP-1', 'BP-ALL-005'] })));
  }
  it('[+F-BP-1] value not entered: unpriced, reason given, inputs.V null', () =>
    expectEv(P, bp(undefined), hasFee('F-BP-1', { amount: null, inputs: { V: null } })));
  it('[-F-BP-1] BP demolition_only and solar: no F-BP-1; EL: none', () => {
    expectEv(P, bp(100_000, { work: 'demolition_only' }), noFee('F-BP-1'));
    expectEv(P, bp(100_000, { work: 'solar', solar_type: 'pv' }), noFee('F-BP-1'));
    expectEv(P, { permit: 'EL', building_type: 'sfd', construction_value: 100_000 }, noFee('F-BP-1'), silent('F-BP-1'));
  });
});

describe('F-BP-2 application fee max(150, 0.5 × F(V))', () => {
  it('[+F-BP-2] V = 100,000: 0.5 × 1,546.50 = 773.25, payable at application, Q-FEE-1', () =>
    expectEv(P, bp(100_000), hasFee('F-BP-2', { amount: 773.25, kind: 'fee', payable: 'application', flag: { qIncl: ['Q-FEE-1'] }, rows: ['F-BP-2', 'BP-ALL-001'] })));
  it('[+F-BP-2] V = 5,000: max(150, 75) = 150', () => expectEv(P, bp(5000), hasFee('F-BP-2', { amount: 150 })));
  it('[+F-BP-2] V = 1,000,000: 0.5 × 13,339 = 6,669.50', () => expectEv(P, bp(1_000_000), hasFee('F-BP-2', { amount: 6669.5 })));
  it('[+F-BP-2] no value: unpriced', () => expectEv(P, bp(undefined), hasFee('F-BP-2', { amount: null })));
  it('[-F-BP-2] BP demolition_only', () => expectEv(P, bp(100_000, { work: 'demolition_only' }), noFee('F-BP-2'), silent('F-BP-2')));
});

describe('F-BP-R1..R4 reductions and special cases', () => {
  it('[+F-BP-R1] solar-only permit: $150 (Q-SOL-1); application fee $150', () =>
    expectEv(P, bp(30_000, { work: 'solar', solar_type: 'pv' }), hasFee('F-BP-R1', { amount: 150, flag: { qIncl: ['Q-SOL-1'] } }), hasFee('F-BP-2', { amount: 150 })));
  it('[-F-BP-R1] not solar', () => expectEv(P, bp(30_000), noFee('F-BP-R1'), silent('F-BP-R1')));
  it('[+F-BP-R2] MF water-penetration repair V = 100,000: −0.9 × 1,546.50 = −1,391.85 (Q-FEE-3)', () =>
    expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'repair', code_part: 9, construction_value: 100_000, water_penetration_repair: 'yes' },
      hasFee('F-BP-R2', { amount: -1391.85, kind: 'reduction', payable: 'issuance', flag: { q: ['Q-FEE-3'], unsure: [] }, rows: ['F-BP-R2'] })));
  it('[-F-BP-R2] not a water-penetration repair; commercial repair', () => {
    expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'repair', code_part: 9, construction_value: 100_000, water_penetration_repair: 'no' }, noFee('F-BP-R2'));
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'repair', code_part: 9, construction_value: 100_000, water_penetration_repair: 'yes' }, noFee('F-BP-R2'), silent('F-BP-R2'));
  });
  it('[+F-BP-R3] any RP document (Part 9): unpriced, rate 0.05, max 250, Q-FEE-2', () =>
    expectEv(P, SFD_NEW, hasFee('F-BP-R3', { amount: null, kind: 'reduction', payable: 'issuance', inputs: { rate: 0.05, max: 250 }, flag: { qIncl: ['Q-FEE-2'] }, rows: ['F-BP-R3'] })));
  it('[-F-BP-R3] no RP documents; Passive House (R4 instead of R3)', () => {
    expectEv(P, bp(80_000, { work: 'alteration_interior', structural_change: 'no' }), noFee('F-BP-R3'), silent('F-BP-R3'));
    expectEv(P, { ...SFD_NEW, energy_path: 'passive_house' }, noFee('F-BP-R3'), hasFee('F-BP-R4'));
  });
  it('[+F-BP-R4] Passive House: unpriced, rate 0.10', () =>
    expectEv(P, { ...SFD_NEW, energy_path: 'passive_house' }, hasFee('F-BP-R4', { amount: null, kind: 'reduction', inputs: { rate: 0.1 } })));
  it('[-F-BP-R4] step code', () => expectEv(P, { ...SFD_NEW, energy_path: 'step_code' }, noFee('F-BP-R4'), silent('F-BP-R4')));
});

describe('F-LD-1 land development review fees', () => {
  it('[+F-LD-1] new SFD V = 900,000 (major: > $500k): TMP 1,130, ESC 1,130, SWMP 565 (SFD)', () =>
    expectEv(P, SFD_NEW,
      hasFee('F-LD-1:TMP', { amount: 1130, payable: 'application', rows: ['F-LD-1', 'BP-SFD-022'] }),
      hasFee('F-LD-1:ESC', { amount: 1130, payable: 'application', rows: ['F-LD-1', 'BP-SFD-021'] }),
      hasFee('F-LD-1:SWMP', { amount: 565, payable: 'application', rows: ['F-LD-1', 'BP-SFD-017'] }),
      noFee('F-LD-1:WS')));
  it('[+F-LD-1] new SFD V = 400,000 (minor): TMP 565, ESC 565', () =>
    expectEv(P, { ...SFD_NEW, construction_value: 400_000 }, hasFee('F-LD-1:TMP', { amount: 565 }), hasFee('F-LD-1:ESC', { amount: 565 })));
  it('[+F-LD-1] new MF, 20 units, V = 400,000 (major by units): ESC 1,130; SWMP (not SFD/duplex) 1,130; WS unpriced', () =>
    expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, construction_value: 400_000, new_dwelling_units: 20 },
      hasFee('F-LD-1:ESC', { amount: 1130 }), hasFee('F-LD-1:SWMP', { amount: 1130 }), hasFee('F-LD-1:WS', { amount: null, flag: true })));
  it('[-F-LD-1] interior alteration: no land development fees', () =>
    expectEv(P, bp(80_000, { work: 'alteration_interior' }), noFee('F-LD-1:TMP'), noFee('F-LD-1:ESC'), noFee('F-LD-1:SWMP'), noFee('F-LD-1:WS'), silent('F-LD-1')));
});

describe('F-MISC-1 / F-MISC-5 / F-FIRE', () => {
  it('[+F-MISC-1] alternative solution: 585', () => expectEv(P, bp(50_000, { alternative_solution: 'yes' }), hasFee('F-MISC-1', { amount: 585 })));
  it('[-F-MISC-1] none', () => expectEv(P, bp(50_000), noFee('F-MISC-1'), silent('F-MISC-1')));
  it('[+F-MISC-5] digital processing fee $96 on every permit type (Q-FEE-8)', () => {
    for (const permit of ['BP', 'DEMO', 'EL', 'MECH', 'SPR'] as const) {
      expectEv(P, { permit, building_type: 'sfd' }, hasFee('F-MISC-5', { amount: 96, kind: 'fee', payable: 'application', flag: { qIncl: ['Q-FEE-8'] }, rows: ['F-MISC-5'] }));
    }
  });
  it('[-F-MISC-5] permit not chosen', () => expectEv(P, { building_type: 'sfd' }, noFee('F-MISC-5'), silent('F-MISC-5')));
  it('[+F-FIRE] commercial TI V = 100,000: max(150, 110) = 150', () => expectEv(P, COM_TI9, hasFee('F-FIRE', { amount: 150, payable: 'issuance' })));
  it('[+F-FIRE] new MF V = 12,000,000: 0.0011 × 12,000,000 = 13,200', () => expectEv(P, MF_NEW3, hasFee('F-FIRE', { amount: 13_200 })));
  it('[+F-FIRE] value missing: unpriced', () =>
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', code_part: 9 }, hasFee('F-FIRE', { amount: null })));
  it('[-F-FIRE] SFD', () => expectEv(P, SFD_NEW, noFee('F-FIRE'), silent('F-FIRE')));
});

describe('Damage deposits F-DEP-1..10 (at most one of 1/2/3/4/8)', () => {
  const ONE_OF = ['F-DEP-1', 'F-DEP-2', 'F-DEP-3', 'F-DEP-4', 'F-DEP-8'] as const;
  const countMain = (e: ReturnType<typeof expectEv>) => e.fees.filter((f) => (ONE_OF as readonly string[]).includes(f.id)).length;

  it('[+F-DEP-1] new commercial V = 500,000: max(5,000, 3,750) = 5,000', () =>
    expectEv(P, { ...COM_NEW3, construction_value: 500_000 }, hasFee('F-DEP-1', { amount: 5000, kind: 'deposit', payable: 'issuance' })));
  it('[+F-DEP-1] V = 1,000,000: 7,500; V = 3,000,000: 22,500 → cap 20,000', () => {
    expectEv(P, { ...COM_NEW3, construction_value: 1_000_000 }, hasFee('F-DEP-1', { amount: 7500 }));
    expectEv(P, { ...COM_NEW3, construction_value: 3_000_000 }, hasFee('F-DEP-1', { amount: 20_000 }));
  });
  it('[-F-DEP-1] new SFD', () => expectEv(P, SFD_NEW, noFee('F-DEP-1'), silent('F-DEP-1')));

  it('[+F-DEP-2] SFD addition V = 200,000: 1,500 → minimum 2,500; V = 900,000: 6,750; V = 3,000,000: cap 20,000', () => {
    expectEv(P, bp(200_000), hasFee('F-DEP-2', { amount: 2500, flag: false }));
    expectEv(P, bp(900_000), hasFee('F-DEP-2', { amount: 6750 }));
    expectEv(P, bp(3_000_000), hasFee('F-DEP-2', { amount: 20_000 }));
  });
  it('[+F-DEP-2] MF renovation: Q-FEE-4; commercial renovation: firm', () => {
    expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'alteration_exterior', code_part: 9, construction_value: 400_000 }, hasFee('F-DEP-2', { amount: 3000, flag: { q: ['Q-FEE-4'], unsure: [] } }));
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'alteration_exterior', code_part: 9, construction_value: 400_000 }, hasFee('F-DEP-2', { amount: 3000, flag: false }));
  });
  it('[+F-DEP-2] building type not given: flagged (rule #8)', () =>
    expectEv(P, { permit: 'BP', work: 'addition', construction_value: 100_000 }, hasFee('F-DEP-2', { amount: 2500, flag: { q: [] } })));
  it('[+F-DEP-2] value missing: unpriced', () => expectEv(P, bp(undefined), hasFee('F-DEP-2', { amount: null })));
  it('[-F-DEP-2] TI uses F-DEP-4', () => expectEv(P, COM_TI9, noFee('F-DEP-2'), silent('F-DEP-2')));

  it('[+F-DEP-3] accessory building V = 200,000: 1,500; V = 400,000: 3,000 → cap 2,500', () => {
    expectEv(P, { permit: 'BP', building_type: 'accessory', work: 'new', construction_value: 200_000 }, hasFee('F-DEP-3', { amount: 1500 }));
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'accessory_structure', construction_value: 400_000 }, hasFee('F-DEP-3', { amount: 2500 }));
  });
  it('[-F-DEP-3] SFD garage (rule #6 comes later but accessory rule needs accessory)', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'garage_carport', construction_value: 50_000 }, noFee('F-DEP-3'), silent('F-DEP-3')));

  it('[+F-DEP-4] TI V = 100,000: 750', () => expectEv(P, COM_TI9, hasFee('F-DEP-4', { amount: 750 })));
  it('[-F-DEP-4] new commercial', () => expectEv(P, COM_NEW3, noFee('F-DEP-4'), silent('F-DEP-4')));

  it('[+F-DEP-5] separate demolition: 25,000', () => expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd' }, hasFee('F-DEP-5', { amount: 25_000, kind: 'deposit' })));
  it('[-F-DEP-5] demolition with a BP', () =>
    expectEv(P, { ...SFD_NEW, demolish_existing: 'yes', demolition_structure: 'sfd' }, noFee('F-DEP-5'), silent('F-DEP-5')));

  it('[+F-DEP-6] landscape security: unpriced', () => expectEv(P, SFD_NEW, hasFee('F-DEP-6', { amount: null, kind: 'deposit' })));
  it('[-F-DEP-6] addition', () => expectEv(P, bp(100_000), noFee('F-DEP-6'), silent('F-DEP-6')));

  it('[+F-DEP-7] 4 trees: 4,000', () => expectEv(P, bp(100_000, { protected_trees_to_cut: 'yes', protected_trees_count: 4 }), hasFee('F-DEP-7', { amount: 4000 })));
  it('[-F-DEP-7] no trees', () => expectEv(P, bp(100_000), noFee('F-DEP-7'), silent('F-DEP-7')));

  it('[+F-DEP-8] temporary building V = 75,000: 7,500 and no other main deposit', () => {
    const e = expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'temporary_building', code_part: 9, construction_value: 75_000 }, hasFee('F-DEP-8', { amount: 7500 }));
    expect(countMain(e)).toBe(1);
  });
  it('[-F-DEP-8] SFD addition', () => expectEv(P, bp(100_000), noFee('F-DEP-8'), silent('F-DEP-8')));

  it('[+F-DEP-9] blasting: 10,000', () => expectEv(P, bp(100_000, { rock_removal: 'blasting' }), hasFee('F-DEP-9', { amount: 10_000 })));
  it('[-F-DEP-9] none', () => expectEv(P, bp(100_000), noFee('F-DEP-9'), silent('F-DEP-9')));

  it('[+F-DEP-10] driveway change: 5,000 flagged (no requirement row)', () =>
    expectEv(P, bp(100_000, { driveway_change: 'yes' }), hasFee('F-DEP-10', { amount: 5000, kind: 'deposit', flag: { q: [] }, rows: ['F-DEP-10'] })));
  it('[-F-DEP-10] no driveway change', () => expectEv(P, bp(100_000, { driveway_change: 'no' }), noFee('F-DEP-10'), silent('F-DEP-10')));

  it('only one main deposit line for a new commercial building', () => expect(countMain(expectEv(P, COM_NEW3))).toBe(1));
});

describe('Demolition fees', () => {
  it('[+F-DEMO-1] [-F-DEMO-2] accessory demolition: 150', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'accessory' }, hasFee('F-DEMO-1', { amount: 150, payable: 'application' }), noFee('F-DEMO-2')));
  it('[+F-DEMO-2] [-F-DEMO-1] duplex demolition: 2,015', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'duplex' }, hasFee('F-DEMO-2', { amount: 2015 }), noFee('F-DEMO-1')));
  it('[-F-DEMO-1] [-F-DEMO-2] no demolition', () => expectEv(P, bp(100_000), noFee('F-DEMO-1'), noFee('F-DEMO-2'), silent('F-DEMO-1'), silent('F-DEMO-2')));
});

describe('Electrical fees E(v)', () => {
  const el = (a: Answers): Answers => ({ permit: 'EL', building_type: 'sfd', ...a });
  const cases: [number, number, string][] = [
    [1_000, 150, 'v < 1,001 → 150'],
    [1_001, 158.5, '150 + 8.50 × ceilH(1) = 158.50'],
    [5_000, 490, '150 + 8.50 × ceilH(4,000) = 150 + 340 = 490'],
    [10_000, 915, '150 + 8.50 × ceilH(9,000) = 150 + 765 = 915'],
    [20_000, 1295, '915 + 3.80 × ceilH(10,000) = 915 + 380 = 1,295'],
    [60_000, 2760, '2,435 + 3.25 × ceilH(10,000) = 2,435 + 325 = 2,760'],
    [150_000, 5260, '4,060 + 2.40 × ceilH(50,000) = 4,060 + 1,200 = 5,260'],
    [300_000, 8585, '7,660 + 1.85 × ceilH(50,000) = 7,660 + 925 = 8,585'],
  ];
  for (const [v, E, why] of cases) {
    it(`[+F-EL-1] v = ${v}: ${why}`, () => expectEv(P, el({ electrical_value: v }), hasFee('F-EL-1', { amount: E, payable: 'application', inputs: { v } })));
  }
  it('[+F-EL-1] [+F-EL-2] default v = 4% of V = 0.04 × 250,000 = 10,000 → 915', () =>
    expectEv(P, el({ construction_value: 250_000 }), hasFee('F-EL-1', { amount: 915, inputs: { v: 10_000, defaulted: true }, rows: ['F-EL-2'] })));
  it('[+F-EL-1] [+F-EL-2] explicit value wins over the default', () =>
    expectEv(P, el({ construction_value: 250_000, electrical_value: 5000 }), hasFee('F-EL-1', { amount: 490, inputs: { v: 5000, defaulted: false } })));
  it('[+F-EL-1] neither value: unpriced', () => expectEv(P, el({}), hasFee('F-EL-1', { amount: null })));
  it('[-F-EL-1] [-F-EL-2] related EL permit on a solar BP: no electrical fee lines', () =>
    expectEv(P, bp(30_000, { work: 'solar', solar_type: 'pv' }), noFee('F-EL-1'), silent('F-EL-2')));
  it('[+F-EL-3] temporary construction service: 150', () => expectEv(P, el({ el_temporary_service: 'yes' }), hasFee('F-EL-3', { amount: 150, rows: ['F-EL-3'] })));
  it('[-F-EL-3] none', () => expectEv(P, el({ el_temporary_service: 'no' }), noFee('F-EL-3'), silent('F-EL-3')));
});

describe('Plumbing, drainage, hot water, sprinkler fees', () => {
  const mech = (bt: Answers['building_type'], m: NonNullable<Answers['mech']>, a: Answers = {}): Answers => ({ permit: 'MECH', building_type: bt, mech: m, ...a });
  it('[+F-PL-1] 4 fixtures: 150', () => expectEv(P, mech('sfd', { fixtures: 4 }), hasFee('F-PL-1', { amount: 150, rows: ['F-PL-1', 'MECH-001'] }), noFee('F-PL-2')));
  it('[+F-PL-1] nothing entered: one unpriced F-PL-1 line', () => {
    const e = expectEv(P, { permit: 'MECH', building_type: 'sfd' }, hasFee('F-PL-1', { amount: null }));
    expect(e.fees.filter((f) => f.id.startsWith('F-PL') || f.id.startsWith('F-DR') || f.id.startsWith('F-HW')).length).toBe(1);
  });
  it('[-F-PL-1] [+F-PL-2] 10 fixtures: 150 + 31 × 6 = 336 (Q-FEE-9)', () =>
    expectEv(P, mech('sfd', { fixtures: 10 }), noFee('F-PL-1'), hasFee('F-PL-2', { amount: 336, flag: { qIncl: ['Q-FEE-9'] } })));
  it('[+F-PL-2] 5 fixtures: 150 + 31 = 181', () => expectEv(P, mech('sfd', { fixtures: 5 }), hasFee('F-PL-2', { amount: 181 })));
  it('[-F-PL-2] 4 fixtures', () => expectEv(P, mech('sfd', { fixtures: 4 }), noFee('F-PL-2'), silent('F-PL-2')));
  it('[+F-PL-3] re-pipe 12 units: 150 + 31 × 12 = 522', () => expectEv(P, mech('multi_family', { repipe_units: 12 }), hasFee('F-PL-3', { amount: 522 })));
  it('[-F-PL-3] no re-pipe', () => expectEv(P, mech('sfd', { fixtures: 3 }), noFee('F-PL-3'), silent('F-PL-3')));
  it('[+F-PL-4] hot tub: 150', () => expectEv(P, mech('sfd', { pool_hot_tub: true }), hasFee('F-PL-4', { amount: 150 })));
  it('[-F-PL-4] no hot tub', () => expectEv(P, mech('sfd', { pool_hot_tub: false, fixtures: 2 }), noFee('F-PL-4'), silent('F-PL-4')));
  it('[+F-DR-1] [+F-DR-2] SFD drain tile 150, roof drainage 94', () =>
    expectEv(P, mech('sfd', { drain_tile: true, roof_drainage: true }), hasFee('F-DR-1', { amount: 150, rows: ['MECH-007'] }), hasFee('F-DR-2', { amount: 94 })));
  it('[-F-DR-1] [-F-DR-2] [+F-DR-3] [+F-DR-4] commercial: per-metre and per-leader instead', () =>
    expectEv(P, mech('commercial', { drain_tile: true, roof_drainage: true, drain_tile_m: 61, rainwater_leaders: 6 }),
      noFee('F-DR-1'), noFee('F-DR-2'),
      // 150 + 31 × ceil(61 / 30) = 150 + 31 × 3 = 243
      hasFee('F-DR-3', { amount: 243 }),
      // 150 + 31 × 6 = 336
      hasFee('F-DR-4', { amount: 336 })));
  it('[+F-DR-3] 60 m of drain tile: 150 + 31 × 2 = 212', () => expectEv(P, mech('multi_family', { drain_tile_m: 60 }), hasFee('F-DR-3', { amount: 212 })));
  it('[-F-DR-3] [-F-DR-4] SFD with metres and leaders entered', () =>
    expectEv(P, mech('sfd', { drain_tile_m: 60, rainwater_leaders: 4 }), noFee('F-DR-3'), noFee('F-DR-4')));
  it('[+F-DR-5] three utility services 20 m, 31 m, 95 m: 150; 150 + 31 × 1 = 181; 150 + 31 × ceil(65/30) = 243', () => {
    const e = expectEv(P, mech('sfd', { utility_services_m: [20, 31, 95] }));
    const lines = feesOf(e, 'F-DR-5');
    expect(lines.length).toBe(3);
    const byIndex = new Map(lines.map((l) => [l.index, l.amount]));
    expect(byIndex.get(0)).toBeCloseTo(150, 2);
    expect(byIndex.get(1)).toBeCloseTo(181, 2);
    expect(byIndex.get(2)).toBeCloseTo(243, 2);
  });
  it('[-F-DR-5] no utility services', () => expectEv(P, mech('sfd', { fixtures: 2 }), noFee('F-DR-5'), silent('F-DR-5')));
  it('[+F-HW-1] 99.5 kBTU/h: 150 + 3.65 × ceil(99.5) = 150 + 365 = 515', () => expectEv(P, mech('sfd', { hot_water_input_kbtu: 99.5 }), hasFee('F-HW-1', { amount: 515 })));
  it('[-F-HW-1] no hot water heating', () => expectEv(P, mech('sfd', { fixtures: 2 }), noFee('F-HW-1'), silent('F-HW-1')));
  it('[+F-SP-1] [+F-SP-2] 40 heads: 150 + 3.65 × 40 = 296; 3 devices: 30 × 3 = 90', () =>
    expectEv(P, { permit: 'SPR', building_type: 'commercial', sprinkler_heads_new_or_relocated: 40, mech: { sprinkler_devices: 3 } },
      hasFee('F-SP-1', { amount: 296, payable: 'application', rows: ['F-SP-1', 'SPR-001'] }), hasFee('F-SP-2', { amount: 90 })));
  it('[+F-SP-1] [-F-SP-2] heads not entered: unpriced; no devices', () =>
    expectEv(P, { permit: 'SPR', building_type: 'commercial' }, hasFee('F-SP-1', { amount: null }), noFee('F-SP-2')));
  it('[-F-SP-1] [-F-SP-2] related SPR on a BP: no sprinkler fee lines', () => expectEv(P, SFD_NEW, noFee('F-SP-1'), noFee('F-SP-2'), silent('F-SP-1')));
  it('[-F-PL-1] [-F-DR-1] related MECH on a BP new house: no plumbing fee lines', () =>
    expectEv(P, SFD_NEW, noFee('F-PL-1'), noFee('F-DR-1'), silent('F-DR-1'), silent('F-PL-1')));
});

describe('Prerequisite fees are separate permits; obtained approvals have no fee', () => {
  it('obtained DVP: no F-PRE-DVP', () => expectEv(P, bp(100_000, { variance: 'dvp', approvals_in_hand: ['PRE-DVP'] }), noFee('F-PRE-DVP')));
  it('PRE-HER-REG and PRE-UL never have fee lines', () => {
    const e = expectEv(parcel({ heritage_status: 'register', dpa_codes: ['UL9'] }), bp(100_000, { work: 'alteration_exterior' }));
    expect(e.prerequisites.map((p) => p.id)).toEqual(expect.arrayContaining(['PRE-HER-REG', 'PRE-UL']));
    expect(e.fees.map((f) => f.id).filter((id) => id.startsWith('F-PRE'))).toEqual([]);
  });
});

describe('Fee summary (§6.5)', () => {
  it('worked example A totals', () => {
    // Example A (RULES-CONTRACT §15): new SFD, V = 900,000, demolishing a 1958 house, clean lot.
    // application: F-BP-2 6,089.50 + TMP 1,130 + ESC 1,130 + SWMP 565 + F-MISC-5 96 + F-DEMO-2 2,015 = 11,025.50
    // issuance:    F-BP-1 12,179 (F-BP-R3 unpriced)                                                = 12,179.00
    // deposits:    F-DEP-2 6,750 (F-DEP-6 unpriced)                                                 =  6,750.00
    // separate:    none                                                                              =      0
    // unpriced:    F-BP-R3, F-DEP-6                                                                  =      2
    const e = expectEv(parcel({ year_built: 1958, zone: 'RS3' }), { ...SFD_NEW, demolish_existing: 'yes', demolition_structure: 'sfd' });
    expect(e.feeSummary.application).toBeCloseTo(11_025.5, 2);
    expect(e.feeSummary.issuance).toBeCloseTo(12_179, 2);
    expect(e.feeSummary.deposits).toBeCloseTo(6750, 2);
    expect(e.feeSummary.separatePermits).toBeCloseTo(0, 2);
    expect(e.feeSummary.unpriced).toBe(2);
    expect(e.feeSummary.label).toBe(FEE_ESTIMATE_LABEL);
  });
  it('reductions are negative and counted in issuance', () => {
    // MF water-penetration repair V = 100,000, Part 9, no RPs:
    // issuance = F-BP-1 1,546.50 + F-BP-R2 (−1,391.85) + F-FIRE max(150, 110) = 150 → 304.65
    const e = expectEv(P, { permit: 'BP', building_type: 'multi_family', work: 'repair', code_part: 9, construction_value: 100_000, water_penetration_repair: 'yes' });
    expect(fee(e, 'F-BP-R3')).toBeUndefined();
    expect(e.feeSummary.issuance).toBeCloseTo(304.65, 2);
  });
  it('separate-permit fees summed', () => {
    // DVP 5,640 + BOV not possible together; use DVP + tree permit (2 trees: 330 + 120 = 450) = 6,090
    const e = expectEv(P, bp(100_000, { variance: 'dvp', protected_trees_to_cut: 'yes', protected_trees_count: 2 }));
    expect(e.feeSummary.separatePermits).toBeCloseTo(6090, 2);
  });
  it('every fee line is an estimate, has sources, and reason is null exactly when amount is a number', () => {
    const e = expectEv(P, { ...SFD_NEW, demolish_existing: 'yes', demolition_structure: 'sfd', variance: 'dvp', protected_trees_to_cut: 'yes' });
    for (const f of e.fees) {
      expect(f.estimate).toBe(true);
      expect(f.sourceRefs.length, f.id).toBeGreaterThan(0);
      expect(f.amount === null ? typeof f.reason === 'string' && f.reason.length > 0 : f.reason === null, f.id).toBe(true);
      if (f.amount !== null) expect(Math.round(f.amount * 100) / 100).toBe(f.amount);
    }
  });
  it('meta: fee schedule, disclaimer, data date', () => {
    const e = expectEv(P, SFD_NEW);
    expect(e.meta.feeSchedule).toBe(FEE_SCHEDULE);
    expect(e.meta.disclaimer).toBe(DISCLAIMER);
    expect(e.meta.dataAsOf).toBe('2026-12-06');
    expect(expectEv(null, SFD_NEW).meta.dataAsOf).toBeNull();
  });
});
