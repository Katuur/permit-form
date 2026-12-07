/**
 * The form side of the workflow audit (docs/reviews/workflow-audit.md):
 * pre-filling from District records, the trade "Where is the work?" mapping,
 * the generated summary, contractor-as-applicant, and loading version-2 drafts.
 */
import { describe, expect, it } from 'vitest';
import type { Answers } from '../../src/rules/contract';
import { STEPS } from '../../src/ui/fields';
import { suggestions } from '../../src/ui/prefill';
import { DRAFT_VERSION, blankDraft, compile, loadDraft, migrateV2Values, normalizeDraft, type Draft } from '../../src/ui/state';
import { workSummary } from '../../src/ui/summary';
import { validateStep } from '../../src/ui/validate';
import { realParcel } from '../acceptance/helpers';

const nelson = () => realParcel(17424, '2586 Nelson Avenue');
const arbutus = () => realParcel(2225, '7255 Arbutus Place');
const condo = () => realParcel(56, '201-475 13th Street');

function draft(values: Answers, parcel = nelson(), over: Partial<Draft> = {}): Draft {
  return { ...blankDraft(), parcel, values, owners: [{ kind: 'person', name: 'Alex Owner' }], ...over };
}
const keys = (step: (typeof STEPS)[number]['id'], d: Draft) => validateStep(step, { draft: d, compiled: compile(d), uploads: [] }).map((p) => p.key);

describe('C1, C6: pre-filled from District records, never silently', () => {
  it('2586 Nelson + electrical: building type "sfd" from the records; the draft itself stays empty', () => {
    const d = draft({ permit: 'EL' });
    const c = compile(d);
    expect(c.answers.building_type).toBe('sfd');
    expect(c.answers.existing_building).toBe('principal');
    expect(d.values.building_type).toBeUndefined();
    expect(c.answers.record_sources).toEqual(expect.arrayContaining([{ field: 'building_type', record: 'sfd', value: 'sfd', source: 'records' }]));
    expect(keys('project', d)).not.toContain('building_type');
  });
  it('changing a record value is recorded as changed and flagged for staff', () => {
    const c = compile(draft({ permit: 'EL', building_type: 'duplex' }));
    expect(c.answers.record_sources).toEqual(expect.arrayContaining([{ field: 'building_type', record: 'sfd', value: 'duplex', source: 'changed' }]));
    const w = c.evaluation.warnings.find((x) => x.id === 'building-differs-from-records');
    expect(w?.staffToConfirm).toBe(true);
  });
  it('medium confidence (the suite on an electrical permit) is only used once confirmed', () => {
    const s = suggestions(nelson(), { permit: 'EL', building_type: 'sfd' });
    expect(s.includes_secondary_suite).toMatchObject({ value: 'no', confidence: 'medium' });
    const d = draft({ permit: 'EL', trade_where: 'existing_building' });
    expect(compile(d).answers.includes_secondary_suite).toBeUndefined();
    expect(keys('project', d)).toContain('includes_secondary_suite');
    d.values.includes_secondary_suite = 'no';
    expect(compile(d).answers.record_sources).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'includes_secondary_suite', source: 'confirmed' })]));
  });
  it('vacant lot: nothing about a building is pre-filled; existing building is "none"', () => {
    const c = compile(draft({ permit: 'BP' }, arbutus()));
    expect(c.answers.building_type).toBeUndefined();
    expect(c.answers.existing_building).toBe('none');
  });
  // Applicant walkthrough m12: demolishing is the applicant's plan, not a District record, so it is no longer
  // pre-filled; once they say yes, the structure to demolish comes from the records (M14).
  it('a new house on a lot with a house: demolition is asked, not pre-filled; the structure is suggested once it is', () => {
    expect(suggestions(nelson(), { permit: 'BP', work: 'new', building_type: 'sfd' }).demolish_existing).toBeUndefined();
    expect(suggestions(nelson(), { permit: 'BP', work: 'new', building_type: 'sfd', demolish_existing: 'yes' }).demolition_structure).toMatchObject({ value: 'sfd' });
  });
  it('condo unit: multi-family from the records, residential occupancy suggested', () => {
    const s = suggestions(condo(), { permit: 'BP', work: 'alteration_interior' });
    expect(s.building_type).toMatchObject({ value: 'multi_family', confidence: 'high' });
    expect(s.occupancy_classes).toMatchObject({ value: ['C'], confidence: 'medium' });
  });
});

describe('C2: trade permits ask "Where is the work?", mapped onto work', () => {
  it('existing building → alteration_interior (hazmat survey for the 1922 house)', () => {
    const c = compile(draft({ permit: 'EL', trade_where: 'existing_building' }));
    expect(c.answers.work).toBe('alteration_interior');
    expect(c.evaluation.documents.map((x) => x.id)).toContain('hazmat-survey');
  });
  it('new building → new; service only → no work and no hazmat survey', () => {
    expect(compile(draft({ permit: 'EL', trade_where: 'new_building' })).answers.work).toBe('new');
    const c = compile(draft({ permit: 'EL', trade_where: 'service_only' }));
    expect(c.answers.work).toBeUndefined();
    expect(c.evaluation.documents.map((x) => x.id)).not.toContain('hazmat-survey');
  });
  it('a building-permit work answer left in the draft is not used on a trade permit', () => {
    expect(compile(draft({ permit: 'EL', work: 'pool_new' })).answers.work).toBeUndefined();
  });
  it('required on the Permit and work step, whatever the year built', () => {
    expect(keys('project', draft({ permit: 'MECH' }))).toContain('trade_where');
    expect(keys('project', draft({ permit: 'MECH' }, realParcel(2856, '6476 Bay Street')))).toContain('trade_where');
  });
  it('plumbing on a vacant lot: only "new building", so it is filled in', () => {
    expect(compile(draft({ permit: 'MECH' }, arbutus())).answers.trade_where).toBe('new_building');
  });
});

describe('C4: generated summary of work', () => {
  it('electrical summary from the answers (Table E)', () => {
    const c = compile(draft({ permit: 'EL', trade_where: 'existing_building', el_scope: ['heat_pump', 'ev_charger'], electrical_value: 12_000 }));
    expect(c.answers.description).toBe('Electrical: heat pump and EV charger, work in the existing building, single family house, 2586 Nelson Avenue; electrical value $12,000.');
  });
  it('an edited summary is kept; notes go along', () => {
    const c = compile(draft({ permit: 'EL', description: 'My words', notes: 'Gate code 1234' }));
    expect(c.answers.description).toBe('My words');
    expect(c.answers.notes).toBe('Gate code 1234');
    expect(c.generatedSummary).toMatch(/^Electrical:/);
  });
  it('templates for the other permits', () => {
    const p = nelson();
    expect(workSummary({ permit: 'BP', work: 'addition', building_type: 'sfd', addition_area_m2: 40, construction_value: 250_000 }, p))
      .toBe('Addition – single family house, 2586 Nelson Avenue. 40 m². Construction value $250,000.');
    expect(workSummary({ permit: 'DEMO', demolition_structure: 'sfd', construction_value: 30_000 }, p)).toBe('Demolition of single family house, 2586 Nelson Avenue; built 1922. Demolition cost $30,000.');
    expect(workSummary({ permit: 'MECH', mech_scope: ['fixtures', 'drainage'], trade_where: 'existing_building' }, p))
      .toBe('Plumbing, drainage and hot water heating: plumbing fixtures and drainage, work in the existing building, 2586 Nelson Avenue.');
    expect(workSummary({ permit: 'SPR', new_sprinkler_system: 'yes', sprinkler_heads_new_or_relocated: 24 }, p)).toBe('Fire sprinklers: new sprinkler system, 24 new and relocated heads, 2586 Nelson Avenue.');
    expect(workSummary({}, p)).toBe('');
  });
  it('the description is no longer asked on the Permit and work step', () => {
    expect(keys('project', draft({ permit: 'EL', trade_where: 'existing_building', includes_secondary_suite: 'no' }))).not.toContain('description');
  });
});

describe('M15: a contractor applying enters themselves once', () => {
  it('"Me" copies the applicant into the contractor, keeping the licence fields', () => {
    const d = draft({
      permit: 'EL', applicant_role: 'contractor', contractor_is_applicant: true,
      applicant: { name: 'Sam Sparks', email: 'sam@example.com', phone: '604-555-0100', address: '1 Main St' },
      contractor: { name: '', trade_licence: 'EC-9', fsr_name: 'Sam Sparks', fsr_number: 'F-1' },
    });
    const c = compile(d);
    expect(c.answers.contractor).toMatchObject({ name: 'Sam Sparks', email: 'sam@example.com', trade_licence: 'EC-9', fsr_number: 'F-1' });
    expect(keys('people', d)).not.toContain('contractor-name');
  });
});

describe('Table F: roles by permit', () => {
  it('a demolition contractor cannot apply for an electrical permit', () => {
    const d = draft({ permit: 'EL', applicant_role: 'demolition_contractor', applicant: { name: 'X', email: 'x@example.com', phone: '6045550100', address: 'A' } });
    expect(keys('people', d)).toContain('applicant_role');
  });
});

describe('saved drafts from version 2 still load (draft version 3)', () => {
  const v2 = {
    version: 2,
    step: 2,
    values: {
      permit: 'EL', applicant_role: 'owner', building_type: 'sfd', work: 'alteration_interior', description: 'Heat pump and EV charger',
      heat_pump_generator_ac_ev: 'yes', ev_charger: 'yes', el_new_or_relocated_service: 'no', electrical_value: 9000,
    },
    owners: [{ kind: 'person', name: 'Alex' }],
    attempted: [0, 1],
  };
  it('maps the values and keeps the step', () => {
    const d = loadDraft({ getItem: () => JSON.stringify(v2) });
    expect(d.version).toBe(DRAFT_VERSION);
    expect(STEPS[d.step]!.id).toBe('scope');
    expect(d.values).toMatchObject({ trade_where: 'existing_building', el_scope: ['ev_charger'], notes: 'Heat pump and EV charger', electrical_value: 9000 });
    expect(d.values.description).toBeUndefined();
    expect(d.expanded).toEqual([]);
    // The application still works: the work is mapped and the summary is generated.
    const c = compile({ ...d, parcel: nelson() });
    expect(c.answers.work).toBe('alteration_interior');
    expect(c.answers.description).toMatch(/^Electrical: EV charger/);
    expect(c.answers.notes).toBe('Heat pump and EV charger');
  });
  it('plumbing answers become the plumbing scope; new work becomes "new building"', () => {
    expect(migrateV2Values({ permit: 'MECH', work: 'new', drainage_work: 'yes', hydronic_heating: 'no', mech: { fixtures: 4 } }))
      .toMatchObject({ trade_where: 'new_building', mech_scope: ['fixtures', 'drainage'] });
  });
  it('a building-permit draft keeps its work; a version-3 draft is not migrated again', () => {
    expect(migrateV2Values({ permit: 'BP', work: 'deck' })).toEqual({ permit: 'BP', work: 'deck' });
    const d = normalizeDraft({ version: 3, step: 1, values: { permit: 'BP', description: 'Kept as the edited summary' }, expanded: ['work:all', 5] });
    expect(d?.values.description).toBe('Kept as the edited summary');
    expect(d?.expanded).toEqual(['work:all']);
  });
});
