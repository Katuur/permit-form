/**
 * Workflow audit (docs/reviews/workflow-audit.md): the rules side of the
 * findings, on real parcels from the 2026-12-06 snapshot and on fixtures.
 * Contract: docs/RULES-CONTRACT.md §2.1 (what the record says), §2.2 (scope
 * multi-selects), §8 (new warnings), §10 (question conditions), §16 #16–#20.
 */
import { describe, expect, it } from 'vitest';
import { evaluate, type Answers } from '../../src/rules/contract';
import {
  P,
  PMF,
  asks,
  expectEv,
  hasDoc,
  hasNext,
  hasPermit,
  hasWarn,
  noDoc,
  noNext,
  noWarn,
  notAsks,
  parcel,
  realParcel,
} from './helpers';

const nelson = () => realParcel(17424, '2586 Nelson Avenue');
const arbutus = () => realParcel(2225, '7255 Arbutus Place');
const condo = () => realParcel(56, '201-475 13th Street');
const esquimalt = () => realParcel(8427, '1460 Esquimalt Avenue');
const marine = () => realParcel(14935, '1403 Marine Drive');

describe('C2/C6: electrical permit at 2586 Nelson Avenue (house, built 1922)', () => {
  const el: Answers = { permit: 'EL', building_type: 'sfd', applicant_role: 'owner', el_scope: ['heat_pump', 'ev_charger'], electrical_value: 12_000 };
  it('work in the existing building (Where is the work? → alteration_interior): hazmat survey via EL-011', () =>
    expectEv(nelson(), { ...el, work: 'alteration_interior' }, hasDoc('hazmat-survey', { rows: ['EL-011'] }), asks('homeowner_doing_own_work')));
  it('the scope multi-select derives the yes/no answers: site plan, load calculation; no duplicate EV question', () =>
    expectEv(nelson(), { ...el, work: 'alteration_interior' }, hasDoc('electrical-site-plan'), hasDoc('load-calculation'),
      asks('el_scope', { answered: true }), notAsks('ev_charger'), notAsks('heat_pump_generator_ac_ev'), notAsks('is_heat_pump_only'),
      asks('gas_work'), asks('electrical_value_estimate'), notAsks('el_service_type')));
  it('a new or relocated main service asks overhead or underground and gives the BC Hydro next step', () =>
    expectEv(nelson(), { ...el, el_scope: ['main_service'] }, asks('el_service_type', { rows: ['EL-001'] }), hasNext('bc-hydro-service'),
      notAsks('gas_work'), noDoc('electrical-site-plan')));
  it('heat pump only: is_heat_pump_only derived', () => {
    const e = evaluate(nelson(), { ...el, el_scope: ['heat_pump'] });
    expect(e.questions.map((q) => q.field)).not.toContain('is_heat_pump_only');
    const e2 = evaluate(parcel({ wildfire_dpa: true }), { ...el, el_scope: ['heat_pump'] });
    expect(e2.warnings.map((w) => w.id)).toContain('heat-pump-dp-exemption');
  });
  it('temporary service (F-EL-3) from the scope', () => {
    const e = evaluate(nelson(), { ...el, el_scope: ['temporary_service'] });
    expect(e.fees.map((f) => f.id)).toContain('F-EL-3');
  });
});

describe('C6: vacant lot, 7255 Arbutus Place', () => {
  it('electrical permit: no "built before 1990?" question', () =>
    expectEv(arbutus(), { permit: 'EL', building_type: 'sfd', applicant_role: 'owner', el_scope: ['temporary_service'] }, notAsks('built_pre_1990')));
  it('demolition: no pre-1990 question; demolishing a house is flagged against the records', () =>
    expectEv(arbutus(), { permit: 'DEMO', construction_value: 10_000, demolition_structure: 'sfd' }, notAsks('built_pre_1990'),
      hasWarn('building-differs-from-records', { flag: { q: [], unsure: [] }, rows: ['DEMO-001'] })));
  it('demolition of a garage on the vacant lot is not flagged', () =>
    expectEv(arbutus(), { permit: 'DEMO', construction_value: 10_000, demolition_structure: 'garage_carport' }, noWarn('building-differs-from-records')));
  it('new house: no "will an existing building be demolished?" question', () =>
    expectEv(arbutus(), { permit: 'BP', building_type: 'sfd', work: 'new' }, notAsks('demolish_existing'), noWarn('work-conflicts-with-parcel')));
  it('interior alteration on a vacant lot: flagged against the records (C3)', () =>
    expectEv(arbutus(), { permit: 'BP', building_type: 'sfd', work: 'alteration_interior' }, hasWarn('work-conflicts-with-parcel', { severity: 'warning' }), notAsks('built_pre_1990')));
  it('the applicant says there is a building after all: questions come back, and the override is flagged', () =>
    expectEv(arbutus(), { permit: 'BP', building_type: 'sfd', work: 'alteration_interior', existing_building: 'principal' }, asks('built_pre_1990'),
      hasWarn('building-differs-from-records', { rows: ['BP-ALL-001'] }), noWarn('work-conflicts-with-parcel')));
});

describe('C3, M12, M13: condo unit, 201-475 13th Street', () => {
  const reno: Answers = { permit: 'BP', building_type: 'multi_family', work: 'alteration_interior', construction_value: 60_000, applicant_role: 'owner' };
  // Applicant review M10: "Alteration: interior only" already says the work is inside, so interior_only
  // is implied (not asked again); a repair still asks it.
  it('interior renovation: "all inside" implied; no creek, tree, excavation, driveway, District land or variance questions', () =>
    expectEv(condo(), reno, notAsks('interior_only'), notAsks('creek_on_site'), notAsks('protected_trees_to_cut'), notAsks('excavation'),
      notAsks('driveway_change'), notAsks('work_on_district_land'), notAsks('variance'), notAsks('form_character_dpa'), asks('street_occupancy')));
  it('all inside: still none of those, and staff are told (flagged)', () =>
    expectEv(condo(), { ...reno, interior_only: 'yes' }, notAsks('creek_on_site'), notAsks('variance'),
      hasWarn('interior-only-work', { severity: 'info', flag: { q: [], unsure: [] }, rows: ['PRE-ENV', 'BP-ALL-023'] })));
  for (const v of ['no', 'unknown'] as const) {
    it(`"${v}": the stricter reading asks every site question`, () =>
      expectEv(condo(), { ...reno, interior_only: v }, asks('creek_on_site'), asks('protected_trees_to_cut'), asks('variance'), asks('excavation'),
        asks('work_on_district_land'), noWarn('interior-only-work')));
  }
  it('residential occupancy (C) only: no VCH or grease interceptor question', () =>
    expectEv(condo(), { ...reno, occupancy_classes: ['C'] }, notAsks('vch_regulated_use'), notAsks('grease_interceptor')));
  it('occupancy not yet given: VCH asked (stricter)', () => expectEv(condo(), reno, asks('vch_regulated_use')));
  it('Part 3: the architect is still required for the unit interior, flagged for staff', () =>
    expectEv(condo(), { ...reno, code_part: 3 }, hasDoc('rp:architectural', { flag: { q: [], unsure: [] } })));
  it('a new house on the condo unit: flagged against the records', () =>
    expectEv(condo(), { permit: 'BP', building_type: 'sfd', work: 'new' }, hasWarn('work-conflicts-with-parcel'), hasWarn('zone-mismatch')));
});

describe('C5: homeowner permits', () => {
  it('apartment block owner (1460 Esquimalt): no homeowner question; a stale "yes" keeps the contractor', () =>
    expectEv(esquimalt(), { permit: 'EL', building_type: 'multi_family', applicant_role: 'owner', homeowner_doing_own_work: 'yes' },
      notAsks('homeowner_doing_own_work'), asks('contractor'), noWarn('homeowner-electrical')));
  it('commercial building: no homeowner question', () =>
    expectEv(marine(), { permit: 'MECH', building_type: 'commercial', applicant_role: 'owner' }, notAsks('homeowner_doing_own_work')));
  it('house: asked', () => expectEv(nelson(), { permit: 'MECH', building_type: 'sfd', applicant_role: 'owner' }, asks('homeowner_doing_own_work')));
  it('duplex: asked, and a homeowner permit is flagged for staff', () =>
    expectEv(P, { permit: 'EL', building_type: 'duplex', applicant_role: 'owner', homeowner_doing_own_work: 'yes' },
      hasWarn('homeowner-permit-check', { flag: { q: [], unsure: [] }, rows: ['EL-007'] }), hasWarn('homeowner-electrical')));
  it('agent applying: not asked', () => expectEv(P, { permit: 'EL', building_type: 'sfd', applicant_role: 'agent' }, notAsks('homeowner_doing_own_work')));
});

describe('M8: plumbing scope multi-select (1403 Marine Drive, commercial)', () => {
  const mech: Answers = { permit: 'MECH', building_type: 'commercial', applicant_role: 'contractor' };
  it('without the scope: the old questions (grease interceptor offered)', () => expectEv(marine(), mech, asks('grease_interceptor'), asks('storm_outlet')));
  it('fixtures only: no drainage, hydronic, geothermal or grease questions', () =>
    expectEv(marine(), { ...mech, mech_scope: ['fixtures'] }, asks('mech_scope'), asks('mech'), notAsks('storm_outlet'), notAsks('infiltration_system'),
      notAsks('geothermal'), notAsks('hydronic_heating'), notAsks('grease_interceptor'), noDoc('hydronic-design')));
  it('drainage ticked: storm outlet and infiltration asked; drainage work derived', () =>
    expectEv(marine(), { ...mech, mech_scope: ['drainage'], infiltration_system: 'yes' }, asks('storm_outlet'), hasDoc('infiltration-design')));
  it('grease interceptor and hydronic ticks drive their documents; geothermal asks ground or ocean', () =>
    expectEv(marine(), { ...mech, mech_scope: ['grease_interceptor', 'hydronic', 'geothermal'], geothermal: 'ocean' },
      hasDoc('hydronic-design'), hasDoc('ocean-geothermal-approval'), asks('geothermal', { rows: ['MECH-011'] })));
  it('a stale storm outlet answer is dropped when drainage is not ticked', () =>
    expectEv(marine(), { ...mech, mech_scope: ['fixtures'], storm_outlet: 'dry_well' }, noDoc('dry-well-design')));
});

describe('M9, m1: sprinkler devices and gas', () => {
  it('sprinkler permit asks the device count; F-SP-2 can be estimated', () => {
    const e = expectEv(P, { permit: 'SPR', building_type: 'sfd', new_sprinkler_system: 'yes', sprinkler_heads_new_or_relocated: 12, mech: { sprinkler_devices: 2 } },
      asks('mech', { rows: ['F-SP-2'] }), notAsks('gas_work'));
    expect(e.fees.find((f) => f.id === 'F-SP-2')?.amount).toBe(60);
  });
  it('demolition: no gas question', () => expectEv(P, { permit: 'DEMO', construction_value: 10_000 }, notAsks('gas_work')));
  it('electrical with an EV charger only: no gas question; with a generator: asked', () => {
    expectEv(P, { permit: 'EL', building_type: 'sfd', el_scope: ['ev_charger'] }, notAsks('gas_work'));
    expectEv(P, { permit: 'EL', building_type: 'sfd', el_scope: ['generator'] }, asks('gas_work'));
  });
  it('building permit: still asked; gas work gives the TSBC pointer', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'addition', gas_work: 'yes' }, asks('gas_work'), hasPermit('TSBC_GAS')));
});

describe('M2, M3, M17: zone, impossible pairs, NOT ZONED', () => {
  it('new commercial building at 2586 Nelson (RS4): zone mismatch flagged', () =>
    expectEv(nelson(), { permit: 'BP', building_type: 'commercial', work: 'new' }, hasWarn('zone-mismatch', { severity: 'warning', flag: { q: [], unsure: [] } })));
  it('new house in RS4: no zone mismatch', () => expectEv(nelson(), { permit: 'BP', building_type: 'sfd', work: 'new' }, noWarn('zone-mismatch')));
  it('secondary suite in a commercial building, tenant improvement in a house: stop', () => {
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'secondary_suite' }, hasWarn('work-type-mismatch', { severity: 'stop' }));
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'tenant_improvement' }, hasWarn('work-type-mismatch', { severity: 'stop' }));
    expectEv(PMF, { permit: 'BP', building_type: 'multi_family', work: 'tenant_improvement' }, noWarn('work-type-mismatch'));
  });
  it('NOT ZONED (100 Capilano Road): jurisdiction warning, flagged', () => {
    const p = realParcel(5309, '100 Capilano Road');
    expectEv(p, { permit: 'BP', building_type: 'sfd', work: 'alteration_interior' }, hasWarn('not-zoned-jurisdiction', { flag: { q: [], unsure: [] } }));
  });
  it('building type different from a high-confidence record: flagged; a replacement (new) is not', () => {
    expectEv(nelson(), { permit: 'EL', building_type: 'commercial' }, hasWarn('building-differs-from-records', { rows: ['EL-001'] }));
    expectEv(nelson(), { permit: 'BP', building_type: 'duplex', work: 'new' }, noWarn('building-differs-from-records'));
    expectEv(nelson(), { permit: 'BP', building_type: 'sfd', work: 'deck' }, noWarn('building-differs-from-records'), noWarn('work-conflicts-with-parcel'));
  });
});

describe('demolition flow and older answers', () => {
  it('a separate demolition of the house at 2586 Nelson: hazmat (built 1922), housing form, no records warning', () =>
    expectEv(nelson(), { permit: 'DEMO', construction_value: 30_000, demolition_structure: 'sfd' }, hasDoc('hazmat-survey'), hasDoc('housing-form-demolition'),
      noWarn('building-differs-from-records'), hasNext('demolition-capping'), noNext('bc-hydro-service')));
  it('without el_scope the electrical yes/no questions are asked as before (older drafts)', () =>
    expectEv(P, { permit: 'EL', building_type: 'sfd' }, asks('heat_pump_generator_ac_ev'), asks('ev_charger'), asks('el_scope', { answered: false })));
});
