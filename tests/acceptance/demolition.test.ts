/**
 * Demolition (matrix §10, RULES-CONTRACT §13.4).
 */
import { describe, it } from 'vitest';
import {
  P, P1989, P1990, PHERITAGE, SFD_NEW, parcel,
  asks, expectEv, hasDoc, hasFee, hasNext, hasPermit, hasPre, hasWarn, noDoc, noFee, noNext, noPermit, noPre, notAsks, silent,
} from './helpers';
import type { Answers } from '../../src/rules/contract';

const demo = (a: Answers = {}): Answers => ({ permit: 'DEMO', demolition_structure: 'sfd', construction_value: 40_000, applicant_role: 'owner', ...a });
const bpDemo = (a: Answers = {}): Answers => ({ ...SFD_NEW, demolish_existing: 'yes', demolition_structure: 'sfd', ...a });

describe('DEMO-001 demolition permit', () => {
  it('[+DEMO-001] separate demolition permit: primary DEMO, S02 form', () =>
    expectEv(P, demo(),
      hasPermit('DEMO', { role: 'primary', issuer: 'district', rows: ['DEMO-001'] }),
      hasDoc('demolition-application-form', { when: 'generated', permit: 'DEMO', department: 'permits_inspections', flag: true, rows: ['DEMO-001'] }) /* C1 */));
  it('[+DEMO-001] BP for a new house that demolishes the old one: related DEMO + S02 form', () =>
    expectEv(P, bpDemo(), hasPermit('DEMO', { role: 'related', rows: ['DEMO-001'] }), hasDoc('demolition-application-form', { permit: 'DEMO' })));
  it('[+DEMO-001] BP with work = demolition_only: stop, use the demolition permit', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only', demolition_structure: 'sfd' },
      hasWarn('use-demolition-permit', { severity: 'stop', rows: ['DEMO-001'] })));
  it('[-DEMO-001] new SFD, not demolishing', () =>
    expectEv(P, { ...SFD_NEW, demolish_existing: 'no' }, noPermit('DEMO'), noDoc('demolition-application-form'), silent('DEMO-001')));
  it('[-DEMO-001] demolish_existing "unknown" fires with the flag (stricter reading)', () =>
    expectEv(P, bpDemo({ demolish_existing: 'unknown' }), hasPermit('DEMO', { flag: { unsureIncl: ['demolish_existing'] } })));
});

describe('DEMO-002 site questions', () => {
  it('[+DEMO-002] demolition asks grinder pump, creek, top of bank, structure type', () =>
    expectEv(P, demo(),
      asks('grinder_pump', { rows: ['DEMO-002'] }), asks('creek_on_site', { rows: ['DEMO-002'] }), asks('within_15m_top_of_bank'),
      asks('demolition_structure', { rows: ['DEMO-001'] }), asks('construction_value')));
  it('[-DEMO-002] electrical permit asks none of them', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd' }, notAsks('grinder_pump'), notAsks('creek_on_site'), notAsks('demolition_structure')));
});

describe('DEMO-003 / DEMO-016 housing forms', () => {
  it('[+DEMO-003] SFD demolition: S03 housing form, Planning', () =>
    expectEv(P, demo(), hasDoc('housing-form-demolition', { when: 'application', permit: 'DEMO', department: 'planning', flag: false, rows: ['DEMO-003'] })));
  it('[+DEMO-003] duplex demolition with a BP', () =>
    expectEv(P, bpDemo({ demolition_structure: 'duplex' }), hasDoc('housing-form-demolition')));
  it('[-DEMO-003] [-DEMO-016] garage demolition', () =>
    expectEv(P, demo({ demolition_structure: 'garage_carport' }), noDoc('housing-form-demolition'), noDoc('housing-form-mf-demolition')));
  it('[+DEMO-016] [-DEMO-003] multi-family demolition: S37 form; asks units', () =>
    expectEv(P, demo({ demolition_structure: 'multi_family', demolition_units: 12 }),
      hasDoc('housing-form-mf-demolition', { when: 'application', permit: 'DEMO', department: 'planning', rows: ['DEMO-016'] }),
      noDoc('housing-form-demolition'), asks('demolition_units')));
  it('[-DEMO-016] SFD demolition', () => expectEv(P, demo(), noDoc('housing-form-mf-demolition'), notAsks('demolition_units')));
});

describe('DEMO-004..007 separate demolition documents', () => {
  it('[+DEMO-004] [+DEMO-005] [+DEMO-006] [+DEMO-007] separate DEMO: title, survey, ESC, scope of work (all DEMO)', () =>
    expectEv(P, demo(),
      hasDoc('title-search', { permit: 'DEMO', rows: ['DEMO-004'], notRows: ['BP-ALL-002'] }),
      hasDoc('site-survey', { permit: 'DEMO', rows: ['DEMO-005'] }),
      hasDoc('esc-plan', { permit: 'DEMO', rows: ['DEMO-006'], department: 'land_development' }),
      hasDoc('demolition-scope-of-work', { when: 'application', permit: 'DEMO', rows: ['DEMO-007'], flag: false })));
  it('[-DEMO-004] [-DEMO-005] [-DEMO-006] [-DEMO-007] demolition inside a BP: BP documents, no scope of work', () =>
    expectEv(P, bpDemo(),
      hasDoc('title-search', { permit: 'BP', notRows: ['DEMO-004'] }),
      hasDoc('site-survey', { permit: 'BP', notRows: ['DEMO-005'] }),
      hasDoc('esc-plan', { permit: 'BP', notRows: ['DEMO-006'] }),
      noDoc('demolition-scope-of-work'), silent('DEMO-007')));
});

describe('DEMO-008 fees and deposit', () => {
  it('[+DEMO-008] separate SFD demolition: $2,015 fee, $25,000 deposit', () =>
    expectEv(P, demo(),
      hasFee('F-DEMO-2', { amount: 2015, kind: 'fee', payable: 'application', flag: false, rows: ['F-DEMO-2', 'DEMO-008'] }),
      hasFee('F-DEP-5', { amount: 25_000, kind: 'deposit', payable: 'issuance', rows: ['F-DEP-5', 'DEMO-008'] }),
      noFee('F-DEMO-1'), noFee('F-BP-1'), noFee('F-BP-2'), hasFee('F-MISC-5', { amount: 96 })));
  it('[+DEMO-008] accessory building demolition: $150', () =>
    expectEv(P, demo({ demolition_structure: 'accessory' }), hasFee('F-DEMO-1', { amount: 150, rows: ['F-DEMO-1', 'DEMO-008'] }), noFee('F-DEMO-2')));
  it('[+DEMO-008] garage demolition: $150', () => expectEv(P, demo({ demolition_structure: 'garage_carport' }), hasFee('F-DEMO-1', { amount: 150 })));
  it('[+DEMO-008] structure type not given: $2,015 flagged with demolition_structure', () =>
    expectEv(P, { permit: 'DEMO' }, hasFee('F-DEMO-2', { amount: 2015, flag: { q: [], unsure: ['demolition_structure'] } })));
  it('[+DEMO-008] demolition inside a BP: DEMO fee, no $25,000 deposit', () =>
    expectEv(P, bpDemo(), hasFee('F-DEMO-2', { amount: 2015 }), noFee('F-DEP-5')));
  it('[-DEMO-008] no demolition', () => expectEv(P, { ...SFD_NEW, demolish_existing: 'no' }, noFee('F-DEMO-1'), noFee('F-DEMO-2'), noFee('F-DEP-5'), silent('DEMO-008')));
});

describe('DEMO-009 / DEMO-012 / DEMO-013 / DEMO-015 / DEMO-017 next steps', () => {
  it('[+DEMO-009] [+DEMO-012] [+DEMO-013] [+DEMO-015] [+DEMO-017] separate demolition', () =>
    expectEv(P, demo(),
      hasNext('demolition-capping', { when: 'beforeIssuance', flag: false, rows: ['DEMO-009'] }),
      hasNext('demolition-recycling-report', { when: 'afterIssuance', flag: { q: ['Q-DEMO-1'] }, rows: ['DEMO-012'], notRows: ['BP-SFD-031'] }),
      hasNext('demolition-backfill', { when: 'afterIssuance', flag: { q: ['Q-DEMO-2'] }, rows: ['DEMO-013'] }),
      hasNext('demolition-validity', { when: 'afterIssuance', flag: false, rows: ['DEMO-015'] }),
      hasNext('no-new-footings-before-permit', { when: 'duringConstruction', rows: ['DEMO-017'] })));
  it('[+DEMO-009] [-DEMO-017] demolition inside a BP: capping yes, no "no new footings" step', () =>
    expectEv(P, bpDemo(), hasNext('demolition-capping'), noNext('no-new-footings-before-permit'), silent('DEMO-017')));
  it('[-DEMO-009] [-DEMO-012] [-DEMO-013] [-DEMO-015] no demolition', () =>
    expectEv(P, { ...SFD_NEW, demolish_existing: 'no' },
      noNext('demolition-capping'), noNext('demolition-recycling-report'), noNext('demolition-backfill'), noNext('demolition-validity')));
});

describe('DEMO-010 heritage register', () => {
  it('[+DEMO-010] demolishing a registered heritage house: hold until the BP; firm, blocks DEMO', () =>
    expectEv(PHERITAGE, demo(),
      hasPre('PRE-HER-REG', { status: 'required', gate: 'beforeIssuance', blocks: ['DEMO'], department: 'planning', flag: false, rows: ['PRE-HER-REG', 'DEMO-010'] }),
      noFee('F-PRE-HER-LC')));
  it('[-DEMO-010] demolition of a non-heritage house', () => expectEv(P, demo(), noPre('PRE-HER-REG'), silent('DEMO-010')));
  it('[-DEMO-010] heritage house, BP addition: BP branch (Q-HER-1), not DEMO-010', () =>
    expectEv(PHERITAGE, { permit: 'BP', building_type: 'sfd', work: 'addition' },
      hasPre('PRE-HER-REG', { blocks: ['BP'], flag: { q: ['Q-HER-1'], unsure: [] }, notRows: ['DEMO-010'] })));
  it('[-DEMO-010] heritage "Support" label maps to none', () =>
    expectEv(parcel({ heritage_status: 'none', heritage_status_raw: 'Support', year_built: 1957 }), demo(), noPre('PRE-HER-REG')));
});

describe('DEMO-011 hazardous materials on demolition', () => {
  it('[+DEMO-011] separate demolition of a 1989 house: survey (DEMO), Q-HAZ-1', () =>
    expectEv(P1989, demo(), hasDoc('hazmat-survey', { when: 'beforeIssuance', permit: 'DEMO', flag: { q: ['Q-HAZ-1'], unsure: [] }, rows: ['DEMO-011'] })));
  it('[+DEMO-011] new house replacing a 1989 house: survey belongs to the BP (primary), Q-HAZ-1', () =>
    expectEv(P1989, bpDemo(), hasDoc('hazmat-survey', { permit: 'BP', flag: { q: ['Q-HAZ-1'], unsure: [] }, rows: ['DEMO-011'] })));
  it('[+DEMO-011] year unknown, built_pre_1990 asked; "yes" fires', () => {
    expectEv(parcel({ year_built: null }), demo(), asks('built_pre_1990', { rows: ['DEMO-011'] }), noDoc('hazmat-survey'));
    expectEv(parcel({ year_built: null }), demo({ built_pre_1990: 'yes' }), hasDoc('hazmat-survey', { rows: ['DEMO-011'] }));
  });
  it('[-DEMO-011] separate demolition of a 1990 house', () => expectEv(P1990, demo(), noDoc('hazmat-survey'), silent('DEMO-011')));
});

describe('DEMO-014 environmental DP on demolition', () => {
  it('[+DEMO-014] separate demolition within 15 m of a creek: EDP before application, blocks DEMO, Q-DP-8', () =>
    expectEv(P, demo({ creek_on_site: 'yes', within_15m_top_of_bank: 'yes' }),
      hasPre('PRE-ENV', { gate: 'beforeApplication', blocks: ['DEMO'], department: 'environment', flag: { q: ['Q-DP-8'], unsure: [] }, rows: ['PRE-ENV', 'DEMO-014'] })));
  it('[+DEMO-014] BP + demolition near a creek: blocks BP and DEMO', () =>
    expectEv(P, bpDemo({ within_15m_top_of_bank: 'yes' }), hasPre('PRE-ENV', { gate: 'beforeIssuance', blocks: ['BP', 'DEMO'], rows: ['DEMO-014'] })));
  it('[-DEMO-014] BP addition near a creek: PRE-ENV without DEMO-014', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'addition', within_15m_top_of_bank: 'yes' },
      hasPre('PRE-ENV', { blocks: ['BP'], notRows: ['DEMO-014'] }), silent('DEMO-014')));
  it('[-DEMO-014] separate demolition, more than 15 m from the creek', () =>
    expectEv(P, demo({ creek_on_site: 'yes', within_15m_top_of_bank: 'no' }), noPre('PRE-ENV')));
});
