/**
 * The step order (Property → Project → Scope → Applicant and contacts →
 * Documents → Review), drafts saved under the old order, and the contacts
 * step driven by the permit and scope (src/ui/contacts.ts).
 */
import { describe, expect, it } from 'vitest';
import { evaluate, type Answers } from '../../src/rules/contract';
import { contactNeeds } from '../../src/ui/contacts';
import { STEPS, stepIndex } from '../../src/ui/fields';
import { DRAFT_VERSION, blankDraft, compile, loadDraft, normalizeDraft, saveDraft, type Draft } from '../../src/ui/state';
import { validateStep } from '../../src/ui/validate';
import { P, P1989 } from '../acceptance/helpers';

const needs = (a: Answers, parcel = P) => contactNeeds(a, evaluate(parcel, a));

function draft(values: Answers, over: Partial<Draft> = {}): Draft {
  return { ...blankDraft(), parcel: P, values, owners: [{ kind: 'person', name: 'Alex Owner' }], ...over };
}

function problems(step: (typeof STEPS)[number]['id'], d: Draft): string[] {
  return validateStep(step, { draft: d, compiled: compile(d), uploads: [] }).map((p) => p.key);
}

const APPLICANT = { name: 'Jordan Tester', email: 'jordan@example.com', phone: '604-555-0142', address: '100 Example St' };

describe('step order', () => {
  it('asks for the project and scope before the contacts', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['property', 'project', 'scope', 'people', 'documents', 'review']);
    expect(stepIndex('project')).toBeLessThan(stepIndex('people'));
    expect(stepIndex('scope')).toBeLessThan(stepIndex('people'));
  });
});

describe('drafts saved under the old step order still load on the same step', () => {
  // Version 1 order: property, people, project, scope, documents, review.
  const V1 = ['property', 'people', 'project', 'scope', 'documents', 'review'] as const;

  it.each(V1.map((id, i) => [i, id] as const))('version-1 step %i (%s) opens the same step', (i, id) => {
    const d = normalizeDraft({ version: 1, step: i, values: {}, attempted: [] });
    expect(d?.version).toBe(DRAFT_VERSION);
    expect(STEPS[d!.step]!.id).toBe(id);
  });

  it('maps the steps the applicant already tried, so their errors stay on the right steps', () => {
    const d = normalizeDraft({ version: 1, step: 3, values: {}, attempted: [0, 1, 2, 3] });
    expect(d!.attempted.map((i) => STEPS[i]!.id).sort()).toEqual(['people', 'project', 'property', 'scope']);
    expect(STEPS[d!.step]!.id).toBe('scope');
  });

  it('a version-1 draft from localStorage keeps its answers; a saved draft is the current version and is not mapped again', () => {
    const v1 = JSON.stringify({ version: 1, step: 1, values: { permit: 'EL', applicant_role: 'owner', applicant: { name: 'Robin' } }, attempted: [1] });
    const d = loadDraft({ getItem: () => v1 });
    expect(STEPS[d.step]!.id).toBe('people');
    expect(d.values.permit).toBe('EL');
    let stored = '';
    saveDraft({ setItem: (_k, v) => (stored = v) }, d);
    expect(JSON.parse(stored).version).toBe(DRAFT_VERSION);
    const again = loadDraft({ getItem: () => stored });
    expect(STEPS[again.step]!.id).toBe('people');
    expect(again.attempted.map((i) => STEPS[i]!.id)).toEqual(['people']);
  });
});

describe('contacts follow the permit and scope', () => {
  it('electrical permit: the contractor and their licence are required, no designer or site contact', () => {
    const n = needs({ permit: 'EL', building_type: 'sfd', applicant_role: 'contractor' });
    expect(n.contractor).toMatchObject({ shown: true, required: true, title: 'Electrical contractor', tradeLicenceRequired: true });
    expect(n.contractor.why).toMatch(/^Required for electrical permits/);
    expect(n.contractor.tradeLicence).toBe('Electrical contractor licence number');
    expect(n.contractor.source).toContain('EL-001');
    expect(n.designer.shown).toBe(false);
    expect(n.siteContact.shown).toBe(false);
    expect(n.inspectionEmail.shown).toBe(true);
  });

  it('electrical permit by a homeowner doing the work: no contractor', () => {
    const n = needs({ permit: 'EL', building_type: 'sfd', applicant_role: 'owner', homeowner_doing_own_work: 'yes' });
    expect(n.contractor).toMatchObject({ shown: false, required: false, homeowner: true });
  });

  it('plumbing and sprinkler permits ask for the TQ number', () => {
    expect(needs({ permit: 'MECH', building_type: 'sfd', applicant_role: 'contractor' }).contractor).toMatchObject({
      required: true, tradeLicence: 'Trade qualification (TQ) number',
    });
    expect(needs({ permit: 'SPR', building_type: 'commercial', applicant_role: 'agent' }).contractor.required).toBe(true);
  });

  it("homeowner's building permit: contractor and designer optional, no registered professionals", () => {
    const n = needs({ permit: 'BP', building_type: 'sfd', work: 'alteration_interior', applicant_role: 'owner', structural_change: 'no', alteration_area_m2: 20 });
    expect(n.contractor).toMatchObject({ shown: true, required: false, title: 'Contractor', tradeLicence: null });
    expect(n.designer).toMatchObject({ shown: true, required: false, title: 'Architect or designer' });
    expect(n.professionals).toEqual([]);
    expect(n.siteContact).toMatchObject({ shown: true, required: false });
  });

  it('a structural change adds a structural Registered Professional', () => {
    const n = needs({ permit: 'BP', building_type: 'sfd', work: 'alteration_interior', applicant_role: 'owner', structural_change: 'yes' });
    expect(n.professionals.map((p) => p.discipline)).toEqual(['structural']);
    expect(n.professionals[0]!.source).toContain('BP-ALT-004');
  });

  it('Part 3 new commercial building: architect required, a Registered Professional per discipline, coordinating professional', () => {
    const n = needs({ permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3, applicant_role: 'architect_designer' });
    expect(n.designer).toMatchObject({ shown: true, required: true, title: 'Architect' });
    expect(n.designer.source).toContain('BP-MFC-024');
    expect(n.professionals.map((p) => p.discipline)).toEqual(
      expect.arrayContaining(['structural', 'mechanical', 'plumbing', 'fire_suppression', 'electrical', 'geotechnical', 'landscaping']),
    );
    expect(n.professionals.map((p) => p.discipline)).not.toContain('architectural');
    expect(n.professionals.find((p) => p.discipline === 'landscaping')!.why).toContain('Schedule L');
    expect(n.coordinatingProfessional).toBe(true);
  });

  it('separate demolition permit: the demolition contractor is required', () => {
    const n = needs({ permit: 'DEMO', demolition_structure: 'sfd', applicant_role: 'owner' }, P1989);
    expect(n.contractor).toMatchObject({ shown: true, required: true, title: 'Demolition contractor' });
    expect(n.contractor.source).toContain('DEMO-007');
    expect(n.designer.shown).toBe(false);
  });

  it('tenant improvement: optional tenant block unless the tenant is applying; strata note on a strata lot', () => {
    const ti: Answers = { permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', code_part: 9, applicant_role: 'agent' };
    expect(needs(ti).tenant).toMatchObject({ shown: true, required: false });
    expect(needs({ ...ti, applicant_role: 'tenant' }).tenant.shown).toBe(false);
    expect(needs({ ...ti, work: 'alteration_exterior' }).tenant.shown).toBe(false);
    expect(needs(ti, { ...P, is_strata_unit: true }).strataApproval).toBe(true);
  });
});

describe('contacts step validation and the application', () => {
  const base = (values: Answers) => draft({ applicant: APPLICANT, ...values });

  it('electrical permit: the contractor name and licence are required on the contacts step', () => {
    const d = base({ permit: 'EL', building_type: 'sfd', applicant_role: 'contractor', description: 'Panel' });
    // Applicant walkthrough M3: a contractor applying is the contractor by default, so the name comes from the applicant.
    expect(problems('people', d)).toEqual(expect.arrayContaining(['contractor-trade', 'fsr-name', 'fsr-number']));
    expect(problems('people', d)).not.toContain('contractor-name');
    d.values.contractor_is_applicant = false;
    expect(problems('people', d)).toContain('contractor-name');
    d.values.contractor = { name: 'Sparks Ltd.', trade_licence: 'EC-1234', fsr_name: 'Fran FSR', fsr_number: 'FSR-77' };
    expect(problems('people', d)).toEqual([]);
  });

  it('homeowner electrical permit and homeowner building permit: no contractor needed', () => {
    expect(problems('people', base({ permit: 'EL', building_type: 'sfd', applicant_role: 'owner', homeowner_doing_own_work: 'yes' }))).toEqual([]);
    expect(problems('people', base({ permit: 'BP', building_type: 'sfd', work: 'deck', applicant_role: 'owner' }))).toEqual([]);
  });

  it('Part 3: the architect is required', () => {
    const d = base({ permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3, applicant_role: 'agent' });
    expect(problems('people', d)).toContain('designer-name');
    d.values.designer = { name: 'Ada Architect' };
    expect(problems('people', d)).not.toContain('designer-name');
  });

  it('changing the permit drops contacts it does not ask for (they come back if changed back)', () => {
    const d = base({
      permit: 'BP', building_type: 'sfd', work: 'deck', applicant_role: 'owner',
      designer: { name: 'Dee Designer' }, site_contact: { name: 'Sam Site' }, contractor: { name: 'Deck Co', trade_licence: 'EC-1' },
    });
    let a = compile(d).answers;
    expect(a.designer?.name).toBe('Dee Designer');
    expect(a.site_contact?.name).toBe('Sam Site');
    expect(a.contractor).toEqual({ name: 'Deck Co' });
    d.values.permit = 'EL';
    a = compile(d).answers;
    expect(a.designer).toBeUndefined();
    expect(a.site_contact).toBeUndefined();
    expect(a.contractor).toEqual({ name: 'Deck Co', trade_licence: 'EC-1' });
    d.values.permit = 'BP';
    expect(compile(d).answers.designer?.name).toBe('Dee Designer');
  });

  it('Registered Professional contacts are kept only for disciplines the project needs', () => {
    const d = base({
      permit: 'BP', building_type: 'sfd', work: 'alteration_interior', applicant_role: 'owner', structural_change: 'yes',
      professionals: { structural: { name: 'Sid Structural', email: 'sid@example.com' }, geotechnical: { name: 'Gia Geo' } },
    });
    expect(compile(d).answers.professionals).toEqual({ structural: { name: 'Sid Structural', email: 'sid@example.com' } });
    d.values.professionals!.structural!.email = 'not-an-email';
    expect(problems('people', d)).toContain('pro-structural-email');
  });

  // Workflow audit M16: who is applying is about people, so it is asked on the contacts step (with the tenant rule, Table F).
  it('the role is asked on the contacts step, with the tenant rule next to it', () => {
    const d = base({ permit: 'BP', building_type: 'sfd', work: 'deck' });
    expect(problems('people', d)).toContain('applicant_role');
    expect(problems('project', d)).not.toContain('applicant_role');
    d.values.applicant_role = 'tenant';
    expect(problems('people', d)).toContain('tenant-role');
    d.values.building_type = 'commercial';
    expect(problems('people', d)).not.toContain('tenant-role');
  });
});
