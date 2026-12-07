/**
 * Building Permit: requirements common to every BP (matrix §1, RULES-CONTRACT §13.1).
 */
import { describe, it } from 'vitest';
import {
  COM_NEW3, COM_TI9, P, P1989, P1990, PNOYEAR, PFORESHORE, PWILDFIRE, SFD_ADD, SFD_INT, SFD_NEW, parcel,
  absent, asks, expectEv, fired, hasDoc, hasFee, hasNext, hasPermit, hasPre, hasWarn, noDoc, noFee, noNext, noPermit, noPre,
  noWarn, notAsks, silent,
} from './helpers';

describe('BP-ALL-001 application form', () => {
  it('[+BP-ALL-001] new SFD: application form, primary BP permit and F-BP-2 cite the row', () =>
    expectEv(P, SFD_NEW,
      // Applicant review C1: the online form writes the District form into the package (`when: 'generated'`), flagged because the District may still ask for its signed paper form.
      hasDoc('application-form', { when: 'generated', permit: 'BP', department: 'permits_inspections', flag: true, rows: ['BP-ALL-001'] }),
      hasPermit('BP', { role: 'primary', issuer: 'district', rows: ['BP-ALL-001'] }),
      hasFee('F-BP-2', { rows: ['F-BP-2', 'BP-ALL-001'] }),
    ));
  it('[-BP-ALL-001] electrical permit: the row produces nothing', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd' }, silent('BP-ALL-001'), noDoc('application-form'), noPermit('BP')));
  it('[-BP-ALL-001] BP demolition_only: no application form and no application fee', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, noDoc('application-form'), noFee('F-BP-2'), noFee('F-BP-1')));
});

describe('BP-ALL-002 title search', () => {
  it('[+BP-ALL-002] any BP: title search at application, permit BP', () =>
    expectEv(P, SFD_INT, hasDoc('title-search', { when: 'application', permit: 'BP', flag: false, rows: ['BP-ALL-002'], notRows: ['DEMO-004'] })));
  it('[-BP-ALL-002] electrical permit: no title search', () => expectEv(P, { permit: 'EL', building_type: 'sfd' }, noDoc('title-search'), silent('BP-ALL-002')));
  it('[-BP-ALL-002] BP demolition_only: no title search from BP-ALL-002', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, silent('BP-ALL-002')));
});

describe('BP-ALL-003 owner authorization, corporate search, AGM minutes', () => {
  it('[+BP-ALL-003] agent applying for a BP: S33 letter, firm, permit BP', () =>
    expectEv(P, { ...SFD_ADD, applicant_role: 'agent' },
      hasDoc('owner-authorization', { when: 'application', permit: 'BP', flag: false, rows: ['BP-ALL-003'] }),
      noDoc('corporate-search'), noDoc('strata-agm-minutes'),
      asks('owner_is_corporation', { rows: ['BP-ALL-003'] }), asks('owner_is_strata_corporation')));
  it('[+BP-ALL-003] corporate owner adds a corporate search; strata owner adds AGM minutes', () =>
    expectEv(P, { ...SFD_ADD, applicant_role: 'contractor', owner_is_corporation: 'yes', owner_is_strata_corporation: 'yes' },
      hasDoc('owner-authorization'),
      hasDoc('corporate-search', { when: 'application', permit: 'BP', flag: false, rows: ['BP-ALL-003'] }),
      hasDoc('strata-agm-minutes', { when: 'application', permit: 'BP', flag: false, rows: ['BP-ALL-003'] })));
  it('[+BP-ALL-003] corporate owner "unknown": corporate search flagged with owner_is_corporation unsure', () =>
    expectEv(P, { ...SFD_ADD, applicant_role: 'architect_designer', owner_is_corporation: 'unknown' },
      hasDoc('corporate-search', { flag: { q: [], unsure: ['owner_is_corporation'] } })));
  it('[+BP-ALL-003] demolition permit applied for by a demolition contractor: letter belongs to DEMO', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd', applicant_role: 'demolition_contractor' },
      hasDoc('owner-authorization', { permit: 'DEMO', flag: false })));
  it('[+BP-ALL-003] electrical permit by a contractor: letter flagged ("EL?" in matrix), no Q id', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd', applicant_role: 'contractor' },
      hasDoc('owner-authorization', { permit: 'EL', flag: { q: [] } })));
  it('[-BP-ALL-003] owner applying: no authorization letter', () =>
    expectEv(P, { ...SFD_ADD, applicant_role: 'owner', owner_is_corporation: 'yes' },
      noDoc('owner-authorization'), noDoc('corporate-search'), silent('BP-ALL-003'), notAsks('owner_is_corporation')));
  it('[-BP-ALL-003] applicant role not given: no letter', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'addition' }, noDoc('owner-authorization')));
  it('[-BP-ALL-003] mechanical permit by a contractor: no letter (MECH not listed)', () =>
    expectEv(P, { permit: 'MECH', building_type: 'sfd', applicant_role: 'contractor' }, noDoc('owner-authorization'), silent('BP-ALL-003')));
  it('[-BP-ALL-003] corporate owner "no": no corporate search', () =>
    expectEv(P, { ...SFD_ADD, applicant_role: 'agent', owner_is_corporation: 'no', owner_is_strata_corporation: 'no' },
      hasDoc('owner-authorization'), noDoc('corporate-search'), noDoc('strata-agm-minutes')));
});

describe('BP-ALL-004 Owner acknowledgement (S34)', () => {
  it('[+BP-ALL-004] Part 3 new building: firm', () =>
    expectEv(P, COM_NEW3, hasDoc('owner-acknowledgement-part3', { when: 'application', permit: 'BP', flag: false, rows: ['BP-ALL-004'] })));
  it('[+BP-ALL-004] Part 3 addition: firm', () =>
    expectEv(P, { ...COM_NEW3, work: 'addition' }, hasDoc('owner-acknowledgement-part3', { flag: false })));
  it('[+BP-ALL-004] Part 3 tenant improvement: Q-GEN-1', () =>
    expectEv(P, { ...COM_TI9, code_part: 3 }, hasDoc('owner-acknowledgement-part3', { flag: { q: ['Q-GEN-1'], unsure: [] } })));
  it('[+BP-ALL-004] Part 9 house (default code part): Q-GEN-1', () =>
    expectEv(P, SFD_NEW, hasDoc('owner-acknowledgement-part3', { flag: { q: ['Q-GEN-1'], unsure: [] } })));
  it('[-BP-ALL-004] electrical permit: none', () => expectEv(P, { permit: 'EL', building_type: 'commercial', code_part: 3 }, noDoc('owner-acknowledgement-part3'), silent('BP-ALL-004')));
  it('[-BP-ALL-004] BP demolition_only: none', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, noDoc('owner-acknowledgement-part3')));
});

describe('BP-ALL-005 construction value', () => {
  it('[+BP-ALL-005] BP: value is asked and F-BP-1 cites BP-ALL-005', () =>
    expectEv(P, SFD_ADD, asks('construction_value', { rows: ['BP-ALL-005'], answered: true }), hasFee('F-BP-1', { rows: ['F-BP-1', 'BP-ALL-005'] })));
  it('[-BP-ALL-005] solar-only BP: no F-BP-1, so the row has no fee output', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'solar', solar_type: 'pv' }, noFee('F-BP-1'), silent('BP-ALL-005')));
  it('[-BP-ALL-005] electrical permit: nothing cites BP-ALL-005', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd' }, absent('BP-ALL-005'), notAsks('construction_value')));
});

describe('BP-ALL-007 Development Permit context row', () => {
  it('[+BP-ALL-007] wildfire DP prerequisite carries BP-ALL-007', () =>
    expectEv(PWILDFIRE, SFD_NEW, hasPre('PRE-WF', { rows: ['PRE-WF', 'BP-ALL-007'] })));
  it('[+BP-ALL-007] foreshore DP prerequisite carries BP-ALL-007', () =>
    expectEv(PFORESHORE, SFD_NEW, hasPre('PRE-FS', { rows: ['PRE-FS', 'BP-ALL-007'] })));
  it('[-BP-ALL-007] DVP is not a Development Permit: no BP-ALL-007', () =>
    expectEv(P, { ...SFD_ADD, variance: 'dvp' }, hasPre('PRE-DVP', { notRows: ['BP-ALL-007'] }), silent('BP-ALL-007')));
});

describe('BP-ALL-008 copies of planning approvals', () => {
  it('[+BP-ALL-008] DVP required and not in hand: due before issuance, Planning', () =>
    expectEv(P, { ...SFD_ADD, variance: 'dvp' },
      hasDoc('planning-approvals', { when: 'beforeIssuance', permit: 'BP', department: 'planning', rows: ['BP-ALL-008'] })));
  it('[+BP-ALL-008] every listed prerequisite obtained: due at application', () =>
    expectEv(P, { ...SFD_ADD, variance: 'dvp', approvals_in_hand: ['PRE-DVP'] },
      hasPre('PRE-DVP', { status: 'obtained' }), hasDoc('planning-approvals', { when: 'application' })));
  it('[+BP-ALL-008] one of two obtained: still before issuance', () =>
    expectEv(PWILDFIRE, { ...SFD_NEW, variance: 'dvp', approvals_in_hand: ['PRE-DVP'] }, hasDoc('planning-approvals', { when: 'beforeIssuance' })));
  it('[-BP-ALL-008] only a Board of Variance order (not in the list): no planning approvals document', () =>
    expectEv(P, { ...SFD_ADD, variance: 'bov' }, hasPre('PRE-BOV'), noDoc('planning-approvals'), silent('BP-ALL-008')));
  it('[-BP-ALL-008] no prerequisites at all', () => expectEv(P, SFD_ADD, noDoc('planning-approvals')));
});

describe('BP-ALL-009 summary of zoning variances (S38)', () => {
  it('[+BP-ALL-009] SFD with BOV: firm', () =>
    expectEv(P, { ...SFD_ADD, variance: 'bov' }, hasDoc('zoning-variance-summary', { when: 'application', department: 'planning', flag: false, rows: ['BP-ALL-009'] })));
  it('[+BP-ALL-009] SFD with DVP: Q-VAR-1', () =>
    expectEv(P, { ...SFD_ADD, variance: 'dvp' }, hasDoc('zoning-variance-summary', { flag: { q: ['Q-VAR-1'], unsure: [] } })));
  it('[-BP-ALL-009] commercial with DVP (S32 form, not S01): none', () =>
    expectEv(P, { ...COM_NEW3, variance: 'dvp' }, noDoc('zoning-variance-summary')));
  it('[-BP-ALL-009] no variance: none', () => expectEv(P, { ...SFD_ADD, variance: 'none' }, noDoc('zoning-variance-summary'), silent('BP-ALL-009')));
});

describe('BP-ALL-010 code compliance summary', () => {
  it('[+BP-ALL-010] SFD: standalone code compliance summary', () =>
    expectEv(P, SFD_NEW, hasDoc('code-compliance-summary', { when: 'application', flag: false, rows: ['BP-ALL-010'] })));
  it('[+BP-ALL-010] commercial exterior alteration (neither new/addition nor TI): standalone summary', () =>
    expectEv(P, { ...COM_NEW3, work: 'alteration_exterior' }, hasDoc('code-compliance-summary', { rows: ['BP-ALL-010'] })));
  it('[+BP-ALL-010] MF/commercial new: contributes to S67 sheet instead', () =>
    expectEv(P, COM_NEW3, noDoc('code-compliance-summary'), hasDoc('code-zoning-summary-sheet', { rows: ['BP-ALL-010', 'BP-MFC-032'] })));
  it('[+BP-ALL-010] MF/commercial TI: contributes to S68 TI sheet instead', () =>
    expectEv(P, COM_TI9, noDoc('code-compliance-summary'), hasDoc('ti-code-summary-sheet', { rows: ['BP-ALL-010', 'BP-TI-009'], flag: false })));
  it('[-BP-ALL-010] electrical permit: nothing', () => expectEv(P, { permit: 'EL', building_type: 'sfd' }, silent('BP-ALL-010')));
  it('[-BP-ALL-010] BP demolition_only: nothing', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, silent('BP-ALL-010')));
});

describe('BP-ALL-011 / BP-ALL-012 other authorities, private systems', () => {
  it('[+BP-ALL-011] [+BP-ALL-012] private sewage: both documents', () =>
    expectEv(P, { ...SFD_NEW, private_sewage: 'yes' },
      hasDoc('other-authority-approvals', { when: 'application', flag: false, rows: ['BP-ALL-011'] }),
      hasDoc('private-system-approval', { when: 'beforeIssuance', department: 'land_development', flag: false, rows: ['BP-ALL-012'] })));
  it('[+BP-ALL-011] [-BP-ALL-012] highway access / health approval only', () =>
    expectEv(P, { ...SFD_NEW, other_authority_approval: 'yes' }, hasDoc('other-authority-approvals'), noDoc('private-system-approval'), silent('BP-ALL-012')));
  it('[+BP-ALL-012] [-BP-ALL-011] private water only', () =>
    expectEv(P, { ...SFD_NEW, private_water: 'yes' }, hasDoc('private-system-approval'), noDoc('other-authority-approvals'), silent('BP-ALL-011')));
  it('[+BP-ALL-012] private storm "unknown": flagged with that field', () =>
    expectEv(P, { ...SFD_NEW, private_storm: 'unknown' }, hasDoc('private-system-approval', { flag: { q: [], unsure: ['private_storm'] } })));
  it('[-BP-ALL-011] [-BP-ALL-012] all "no"', () =>
    expectEv(P, { ...SFD_NEW, private_sewage: 'no', private_water: 'no', private_storm: 'no', other_authority_approval: 'no' },
      noDoc('other-authority-approvals'), noDoc('private-system-approval')));
});

describe('BP-ALL-013 / BP-ALL-014 warnings', () => {
  it('[+BP-ALL-013] new building: works and services security info, flagged', () =>
    expectEv(P, SFD_NEW, hasWarn('works-and-services-security', { severity: 'info', flag: true, rows: ['BP-ALL-013'] })));
  it('[+BP-ALL-013] addition', () => expectEv(P, SFD_ADD, hasWarn('works-and-services-security')));
  it('[-BP-ALL-013] interior alteration', () => expectEv(P, SFD_INT, noWarn('works-and-services-security'), silent('BP-ALL-013')));
  it('[+BP-ALL-014] no parcel matched on a BP: warning', () =>
    expectEv(null, SFD_ADD, hasWarn('no-parcel', { severity: 'warning', flag: false, rows: ['BP-ALL-014'] })));
  it('[+BP-ALL-014] no parcel matched on a DEMO', () => expectEv(null, { permit: 'DEMO', demolition_structure: 'sfd' }, hasWarn('no-parcel')));
  it('[-BP-ALL-014] parcel matched', () => expectEv(P, SFD_ADD, noWarn('no-parcel'), silent('BP-ALL-014')));
  it('[-BP-ALL-014] no parcel but an electrical permit', () => expectEv(null, { permit: 'EL', building_type: 'sfd' }, noWarn('no-parcel')));
});

describe('BP-ALL-015 / BP-ALL-029 alternative solutions', () => {
  it('[+BP-ALL-015] [+BP-ALL-029] alternative solution: application (Q-AS-1), completion before inspection, $585 fee', () =>
    expectEv(P, { ...SFD_ADD, alternative_solution: 'yes' },
      hasDoc('alternative-solution', { when: 'application', flag: { q: ['Q-AS-1'], unsure: [] }, rows: ['BP-ALL-015'] }),
      hasDoc('alternative-solution-completion', { when: 'beforeInspection', flag: false, rows: ['BP-ALL-029'] }),
      hasFee('F-MISC-1', { amount: 585, kind: 'fee', payable: 'application', rows: ['F-MISC-1', 'BP-ALL-015'] })));
  it('[-BP-ALL-015] [-BP-ALL-029] none', () =>
    expectEv(P, { ...SFD_ADD, alternative_solution: 'no' }, noDoc('alternative-solution'), noDoc('alternative-solution-completion'), noFee('F-MISC-1')));
});

describe('BP-ALL-016 home warranty', () => {
  it('[+BP-ALL-016] new SFD under the HPA: firm, before issuance', () =>
    expectEv(P, { ...SFD_NEW, residential_hpa_applies: 'yes' }, hasDoc('home-warranty', { when: 'beforeIssuance', flag: false, rows: ['BP-ALL-016'] })));
  it('[+BP-ALL-016] secondary suite: flagged (BP-SS?), no Q', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'secondary_suite', residential_hpa_applies: 'yes' },
      hasDoc('home-warranty', { flag: { q: [], unsure: [] } })));
  it('[-BP-ALL-016] HPA does not apply', () => expectEv(P, { ...SFD_NEW, residential_hpa_applies: 'no' }, noDoc('home-warranty')));
});

describe('BP-ALL-017 deposits context', () => {
  it('[+BP-ALL-017] SFD deposit line carries BP-ALL-017', () => expectEv(P, SFD_ADD, hasFee('F-DEP-2', { rows: ['F-DEP-2', 'BP-ALL-017'] })));
  it('[+BP-ALL-017] separate demolition deposit carries BP-ALL-017', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd' }, hasFee('F-DEP-5', { rows: ['F-DEP-5', 'DEMO-008', 'BP-ALL-017'] })));
  it('[-BP-ALL-017] electrical permit: no deposits', () => expectEv(P, { permit: 'EL', building_type: 'sfd' }, silent('BP-ALL-017')));
});

describe('BP-ALL-018 street occupancy', () => {
  it('[+BP-ALL-018] related STREET_OCC permit, Land Development', () =>
    expectEv(P, { ...SFD_NEW, street_occupancy: 'yes' },
      hasPermit('STREET_OCC', { role: 'related', issuer: 'district', department: 'land_development', flag: false, rows: ['BP-ALL-018'] })));
  it('[+BP-ALL-018] "unknown": flagged with street_occupancy', () =>
    expectEv(P, { ...SFD_NEW, street_occupancy: 'unknown' }, hasPermit('STREET_OCC', { flag: { q: [], unsure: ['street_occupancy'] } })));
  it('[-BP-ALL-018] "no"', () => expectEv(P, { ...SFD_NEW, street_occupancy: 'no' }, noPermit('STREET_OCC')));
});

describe('BP-ALL-019 / BP-ALL-028 hazardous materials (pre-1990)', () => {
  const comAlt = { permit: 'BP', building_type: 'commercial', work: 'alteration_interior', code_part: 9, construction_value: 50_000 } as const;
  it('[+BP-ALL-019] [+BP-ALL-028] commercial interior alteration, built 1989: survey, clearance letter, commitment letter', () =>
    expectEv(P1989, comAlt,
      hasDoc('hazmat-survey', { when: 'beforeIssuance', permit: 'BP', flag: false, rows: ['BP-ALL-019'] }),
      hasDoc('hazmat-clearance-letter', { when: 'beforeInspection', permit: 'BP', flag: false, rows: ['BP-ALL-019'] }),
      hasDoc('hazmat-commitment-letter', { when: 'application', flag: { q: ['Q-HAZ-3'], unsure: [] }, rows: ['BP-ALL-028'] })));
  it('[-BP-ALL-019] [-BP-ALL-028] built 1990 (boundary): nothing', () =>
    expectEv(P1990, comAlt, noDoc('hazmat-survey'), noDoc('hazmat-clearance-letter'), noDoc('hazmat-commitment-letter'), silent('BP-ALL-019')));
  it('[+BP-ALL-019] year unknown, applicant says built before 1990', () =>
    expectEv(PNOYEAR, { ...comAlt, built_pre_1990: 'yes' }, hasDoc('hazmat-survey', { flag: false }), asks('built_pre_1990', { answered: true })));
  it('[+BP-ALL-019] year unknown, applicant unsure: flagged with built_pre_1990', () =>
    expectEv(PNOYEAR, { ...comAlt, built_pre_1990: 'unknown' }, hasDoc('hazmat-survey', { flag: { q: [], unsure: ['built_pre_1990'] } })));
  it('[-BP-ALL-019] year unknown and not answered: not fired, question asked', () =>
    expectEv(PNOYEAR, comAlt, noDoc('hazmat-survey'), asks('built_pre_1990', { answered: false })));
  it('[-BP-ALL-019] pre-1990 but a new pool (not a renovation)', () =>
    expectEv(P1989, { permit: 'BP', building_type: 'sfd', work: 'pool_new' }, noDoc('hazmat-survey'), silent('BP-ALL-019')));
  it('[+BP-ALL-019] [-BP-ALL-028] secondary suite (in 019 list, not in 028 list)', () =>
    expectEv(P1989, { permit: 'BP', building_type: 'sfd', work: 'secondary_suite' },
      hasDoc('hazmat-survey', { rows: ['BP-ALL-019'] }), noDoc('hazmat-commitment-letter'), silent('BP-ALL-028')));
  it('[+BP-ALL-028] SFD repair, pre-1990', () =>
    expectEv(P1989, { permit: 'BP', building_type: 'sfd', work: 'repair' }, hasDoc('hazmat-commitment-letter', { flag: { q: ['Q-HAZ-3'] } })));
  it('[+BP-ALL-019] MF/commercial form asks the hazmat acknowledgement', () =>
    expectEv(P1989, comAlt, asks('hazmat_acknowledged', { rows: ['BP-ALL-019'] })));
});

describe('BP-ALL-020..023 next steps', () => {
  it('[+BP-ALL-020] hazmat survey listed: abatement after permit', () =>
    expectEv(P1989, SFD_INT, hasNext('abatement-after-permit', { when: 'afterIssuance', rows: ['BP-ALL-020'] })));
  it('[-BP-ALL-020] no hazmat survey', () => expectEv(P1990, SFD_INT, noNext('abatement-after-permit')));
  it('[+BP-ALL-021] any BP: site conditions', () => expectEv(P, SFD_INT, hasNext('site-conditions', { when: 'duringConstruction', rows: ['BP-ALL-021'] })));
  it('[-BP-ALL-021] BP demolition_only', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, noNext('site-conditions')));
  it('[+BP-ALL-022] registered professional involved: change notice', () =>
    expectEv(P, SFD_NEW, hasNext('rp-change-notice', { when: 'duringConstruction', rows: ['BP-ALL-022'] })));
  it('[-BP-ALL-022] interior alteration with no professionals', () =>
    expectEv(P, { ...SFD_INT, structural_change: 'no' }, noNext('rp-change-notice'), silent('BP-ALL-022')));
  it('[+BP-ALL-023] trees near work: barriers', () =>
    expectEv(P, { ...SFD_ADD, trees_near_work: 'yes' }, hasNext('tree-protection-barriers', { when: 'afterIssuance', rows: ['BP-ALL-023'] })));
  it('[+BP-ALL-023] demolition permit, trees near work', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd', trees_near_work: 'yes' }, hasNext('tree-protection-barriers')));
  it('[-BP-ALL-023] no trees near work', () => expectEv(P, { ...SFD_ADD, trees_near_work: 'no' }, noNext('tree-protection-barriers')));
});

describe('BP-ALL-024 / BP-ALL-025 trees', () => {
  it('[+BP-ALL-024] cutting protected trees outside any DPA: tree permit before work', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'deck', protected_trees_to_cut: 'yes', protected_trees_count: 2 },
      hasPre('PRE-TREE', { status: 'required', gate: 'beforeWork', blocks: [], department: 'environment', flag: false, rows: ['PRE-TREE', 'BP-ALL-024'] })));
  it('[+BP-ALL-024] inside the foreshore DPA: FDP replaces the tree permit and carries BP-ALL-024', () =>
    expectEv(PFORESHORE, { ...SFD_INT, protected_trees_to_cut: 'yes', within_15m_natural_boundary_ocean: 'yes' },
      noPre('PRE-TREE'), hasPre('PRE-FS', { rows: ['BP-ALL-024'] })));
  it('[-BP-ALL-024] no protected trees cut', () =>
    expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'no' }, noPre('PRE-TREE'), silent('BP-ALL-024')));
  it('[+BP-ALL-025] trees cut, nesting buffer unknown: warning flagged', () =>
    expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'yes' }, hasWarn('nesting-season', { severity: 'warning', flag: true, rows: ['BP-ALL-025', 'PRE-NEST'] })));
  it('[+BP-ALL-025] trees cut, nesting buffer true: firm', () =>
    expectEv(parcel({ nesting_buffer: true }), { ...SFD_ADD, protected_trees_to_cut: 'yes' }, hasWarn('nesting-season', { flag: false })));
  it('[-BP-ALL-025] trees cut, nesting buffer known false', () =>
    expectEv(parcel({ nesting_buffer: false }), { ...SFD_ADD, protected_trees_to_cut: 'yes' }, noWarn('nesting-season')));
  it('[-BP-ALL-025] no trees cut', () => expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'no' }, noWarn('nesting-season'), silent('BP-ALL-025')));
});

describe('BP-ALL-026 construction fire safety plan', () => {
  it('[+BP-ALL-026] new SFD: Q-FIRE-2, Fire', () =>
    expectEv(P, SFD_NEW, hasDoc('construction-fire-safety-plan', { when: 'application', permit: 'BP', department: 'fire', flag: { q: ['Q-FIRE-2'], unsure: [] }, rows: ['BP-ALL-026'] })));
  it('[+BP-ALL-026] new commercial: firm', () => expectEv(P, COM_NEW3, hasDoc('construction-fire-safety-plan', { flag: false })));
  it('[+BP-ALL-026] separate demolition permit: belongs to DEMO', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd' }, hasDoc('construction-fire-safety-plan', { permit: 'DEMO', flag: { q: ['Q-FIRE-2'] } })));
  it('[-BP-ALL-026] electrical permit', () => expectEv(P, { permit: 'EL', building_type: 'sfd' }, noDoc('construction-fire-safety-plan')));
  it('[-BP-ALL-026] BP demolition_only (not a separate DEMO application)', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, noDoc('construction-fire-safety-plan')));
});

describe('BP-ALL-027 / BP-ALL-030 / BP-ALL-031', () => {
  it('[+BP-ALL-027] wildfire DPA lot: interface protocol, Q-FIRE-5', () =>
    expectEv(PWILDFIRE, SFD_ADD, hasNext('wildfire-interface-protocol', { when: 'duringConstruction', flag: { q: ['Q-FIRE-5'] }, rows: ['BP-ALL-027'] })));
  it('[+BP-ALL-027] no parcel, applicant says wildfire DPA', () =>
    expectEv(null, { ...SFD_ADD, wildfire_dpa: 'yes' }, hasNext('wildfire-interface-protocol')));
  it('[-BP-ALL-027] not in the wildfire DPA', () => expectEv(P, SFD_ADD, noNext('wildfire-interface-protocol')));
  it('[+BP-ALL-030] permit time limits, Q-GEN-4', () =>
    expectEv(P, SFD_ADD, hasNext('permit-time-limits', { when: 'afterIssuance', flag: { q: ['Q-GEN-4'] }, rows: ['BP-ALL-030'] })));
  it('[-BP-ALL-030] BP demolition_only', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'demolition_only' }, noNext('permit-time-limits')));
  it('[+BP-ALL-031] contractor named on a BP: business licence asked', () =>
    expectEv(P, { ...SFD_ADD, contractor: { name: 'Acme Builders' } }, asks('contractor_business_licence', { rows: ['BP-ALL-031'] })));
  it('[-BP-ALL-031] BP with no contractor (or a blank name): not asked', () => {
    expectEv(P, SFD_ADD, notAsks('contractor_business_licence'));
    expectEv(P, { ...SFD_ADD, contractor: { name: '   ' } }, notAsks('contractor_business_licence'));
  });
});

describe('PRE-TREE / BP-ALL-024 do not depend on DPA when PRE-ENV/PRE-FS absent', () => {
  it('[+BP-ALL-024] demolition permit with protected trees', () =>
    expectEv(P, { permit: 'DEMO', demolition_structure: 'sfd', protected_trees_to_cut: 'yes', protected_trees_count: 1 }, hasPre('PRE-TREE'), fired('BP-ALL-024')));
});
