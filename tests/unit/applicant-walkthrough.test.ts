/**
 * Flow-dependency rules from the applicant walkthrough (docs/reviews/applicant-walkthrough.md):
 * - no required upload of a District form the online form replaces (C1);
 * - several types of work on one building permit give the union of their requirements (C2);
 * - the review shows every contact entered on step 4 (M3, M4, M5);
 * - drafts saved by the previous version still load (draft version 4);
 * - the contacts step and the documents step agree on "Staff to confirm" (M1);
 * - trade hazmat survey, home-warranty route and fee display decisions (M6, M8, M15).
 */
import { describe, expect, it } from 'vitest';
import { PERMIT_TYPES, WORK_TYPES, checkCompleteness, evaluate, type Answers, type Evaluation, type Parcel } from '../../src/rules/contract';
import { GENERATED_FORMS } from '../../src/rules/engine';
import { contactNeeds } from '../../src/ui/contacts';
import { DRAFT_VERSION, blankDraft, compile, normalizeDraft, type Draft } from '../../src/ui/state';
import { asideView, stepView, type ViewModel } from '../../src/ui/views';
import { validateStep } from '../../src/ui/validate';
import { COM_TI9, P, P1989, PMF, PSTRATA, SFD_INT, SFD_NEW, parcel } from '../acceptance/helpers';

const docIds = (e: Evaluation) => e.documents.map((d) => d.id);
const BUILDINGS = ['sfd', 'duplex', 'multi_family', 'commercial'] as const;

describe('C1: the online form is the application', () => {
  const cases: [string, Parcel, Answers][] = [];
  for (const permit of PERMIT_TYPES) {
    for (const building_type of BUILDINGS) {
      if (permit === 'BP') for (const work of WORK_TYPES) cases.push([`${permit} ${building_type} ${work}`, P1989, { permit, building_type, work, code_part: 9, applicant_role: 'agent' }]);
      else cases.push([`${permit} ${building_type}`, P1989, { permit, building_type, applicant_role: 'contractor' }]);
    }
  }

  it.each(cases)('%s: no District application form to upload', (_n, parcel, a) => {
    const e = evaluate(parcel, a);
    for (const d of e.documents.filter((x) => (GENERATED_FORMS as readonly string[]).includes(x.id))) {
      expect(d.when, d.id).toBe('generated');
      expect(d.staffToConfirm, d.id).toBe(true);
    }
    const done = checkCompleteness(e, []);
    expect(done.missing.filter((d) => (GENERATED_FORMS as readonly string[]).includes(d.id))).toEqual([]);
  });

  it('the building permit form is named after the District form it replaces', () => {
    expect(evaluate(P, SFD_NEW).documents.find((d) => d.id === 'application-form')?.name).toMatch(/Single Family/);
    expect(evaluate(P, { ...COM_TI9 }).documents.find((d) => d.id === 'application-form')?.name).toMatch(/Commercial/);
  });
});

describe('C2: several types of work on one building permit', () => {
  it('deck and pool: the documents of both, one damage deposit, one application fee', () => {
    const deck = evaluate(P, { ...SFD_INT, work: 'deck', construction_value: 30_000 });
    const pool = evaluate(P, { ...SFD_INT, work: 'pool_new', construction_value: 60_000 });
    const both = evaluate(P, { ...SFD_INT, work: 'deck', additional_works: ['pool_new'], construction_value: 90_000 });
    for (const id of [...docIds(deck), ...docIds(pool)]) expect(docIds(both)).toContain(id);
    expect(new Set(docIds(both)).size).toBe(both.documents.length);
    expect(both.fees.filter((f) => f.id === 'F-BP-1')).toHaveLength(1);
    const deposits = both.fees.filter((f) => ['F-DEP-1', 'F-DEP-2', 'F-DEP-3', 'F-DEP-4', 'F-DEP-8'].includes(f.id));
    expect(deposits.length).toBeLessThanOrEqual(1);
  });

  it('addition and secondary suite: the suite requirements join the addition requirements', () => {
    const add = evaluate(P, { ...SFD_INT, work: 'addition' });
    const suite = evaluate(P, { ...SFD_INT, work: 'secondary_suite' });
    const both = evaluate(P, { ...SFD_INT, work: 'addition', additional_works: ['secondary_suite'] });
    for (const id of [...docIds(add), ...docIds(suite)]) expect(docIds(both)).toContain(id);
    for (const p of [...add.prerequisites, ...suite.prerequisites]) expect(both.prerequisites.map((x) => x.id)).toContain(p.id);
  });

  it('work that cannot be combined is dropped (demolition only stands alone)', () => {
    const e = evaluate(P, { ...SFD_INT, work: 'demolition_only', additional_works: ['deck'] });
    expect(e).toEqual(evaluate(P, { ...SFD_INT, work: 'demolition_only' }));
  });

  it('additional work is asked for a building permit only', () => {
    expect(evaluate(P, SFD_NEW).questions.map((q) => q.field)).toContain('additional_works');
    expect(evaluate(P, { permit: 'EL', building_type: 'sfd' }).questions.map((q) => q.field)).not.toContain('additional_works');
  });
});

// ------------------------------------------------------------------ views

function vm(d: Draft): ViewModel {
  return {
    draft: d,
    compiled: compile(d),
    uploads: [],
    uploadErrors: {},
    problems: [],
    summary: [],
    search: { matches: [], active: -1, open: false, status: '', loading: false, indexFailed: false },
    candidates: null,
    dataAsOf: null,
    packageStatus: null,
  };
}

const APPLICANT = { name: 'Jordan Tester', email: 'jordan@example.com', phone: '604-555-0142', address: '100 Example St' };

describe('the review shows every contact entered (M3, M4, M5)', () => {
  it('electrical contractor: licence, business licence and FSR details', () => {
    const d: Draft = {
      ...blankDraft(),
      parcel: P,
      values: {
        permit: 'EL', building_type: 'sfd', applicant_role: 'contractor', applicant: { ...APPLICANT, company: 'Sparks Ltd.' },
        contractor: { name: '', trade_licence: 'EC-1234', business_licence: 'BL-55', fsr_name: 'Fran FSR', fsr_number: 'FSR-77', fsr_class: 'Class B' },
      },
      owners: [{ kind: 'person', name: 'Alex Owner', email: 'alex@example.com' }],
    };
    const out = stepView('review', vm(d)).value;
    for (const s of ['Jordan Tester', 'Sparks Ltd.', 'EC-1234', 'BL-55', 'Fran FSR', 'FSR-77', 'Class B', 'Alex Owner', '(the applicant)']) expect(out).toContain(s);
  });

  it('owner applying is owner 1; architect and required professionals are listed', () => {
    const d: Draft = {
      ...blankDraft(),
      parcel: PMF,
      values: { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, applicant_role: 'architect_designer', applicant: { ...APPLICANT, company: 'Studio A' } },
      owners: [{ kind: 'company', name: 'Harbour Holdings Ltd.' }],
    };
    const out = stepView('review', vm(d)).value;
    expect(out).toContain('Harbour Holdings Ltd.');
    expect(out).toContain('Studio A');
    expect(out).toContain('Registered Professionals this project needs');
    expect(out).toContain('Registered Professionals you have engaged');
    const own: Draft = { ...d, values: { ...d.values, applicant_role: 'owner' }, owners: [{ kind: 'person', name: '' }] };
    const c = compile(own);
    expect(c.answers.owners?.[0]?.name).toBe('Jordan Tester');
    expect(validateStep('people', { draft: own, compiled: c, uploads: [] }).map((p) => p.key)).not.toContain('owner-0-name');
  });
});

describe('M15: application fee and permit fee are not added together', () => {
  it('the side panel shows the two separately and says crediting is unconfirmed', () => {
    const d: Draft = { ...blankDraft(), parcel: P, values: { ...SFD_NEW } };
    const out = asideView(vm(d)).value;
    expect(out).toContain('Due with the application');
    expect(out).toContain('Due at issuance');
    expect(out).toContain('has not confirmed whether the application fee is credited');
  });
});

describe('drafts saved by the previous version (3) load', () => {
  it('keeps the typed owner, architect and contractor ("Someone else") and the home-warranty "Not sure"', () => {
    for (const role of ['owner', 'architect_designer', 'contractor'] as const) {
      const d = normalizeDraft({ version: 3, step: 3, values: { permit: 'BP', building_type: 'sfd', work: 'new', applicant_role: role, residential_hpa_applies: 'unknown' }, attempted: [] });
      expect(d?.version).toBe(DRAFT_VERSION);
      const v = d!.values;
      if (role === 'owner') expect(v.owner_is_applicant).toBe(false);
      if (role === 'architect_designer') expect(v.designer_is_applicant).toBe(false);
      if (role === 'contractor') expect(v.contractor_is_applicant).toBe(false);
      expect(v.home_warranty_route).toBe('unknown');
    }
  });
  it('a new draft defaults to "Me" when the role matches', () => {
    const d: Draft = { ...blankDraft(), parcel: P, values: { permit: 'DEMO', applicant_role: 'demolition_contractor', applicant: APPLICANT } };
    expect(compile(d).answers.contractor?.name).toBe('Jordan Tester');
  });
});

describe('M1: the contacts step and the documents step agree', () => {
  it('strata unit interior: the architect is "Staff to confirm" on both steps, with the reason', () => {
    const a: Answers = { permit: 'BP', building_type: 'multi_family', work: 'alteration_interior', code_part: 3, applicant_role: 'owner' };
    const condo = parcel({ ...PSTRATA, actual_use: 'Strata-lot res. (condo)' });
    const e = evaluate(condo, a);
    const needs = contactNeeds(a, e);
    const rp = e.documents.filter((d) => d.rowIds.includes('BP-SFD-012') || d.rowIds.includes('BP-MFC-006'));
    for (const d of rp) expect(d.staffToConfirm, d.id).toBe(true);
    if (needs.designer.shown) expect(needs.designer.required).toBe(false);
    for (const p of needs.professionals) expect(p.staffToConfirm, p.discipline).toBe(true);
  });

  it('commercial tenant improvement: no building envelope professional (applies-to excludes TI)', () => {
    const e = evaluate(P, { ...COM_TI9, code_part: 3 });
    expect(contactNeeds({ ...COM_TI9, code_part: 3 }, e).professionals.map((p) => p.discipline)).not.toContain('envelope');
  });
});

describe('M6: hazardous materials survey for trade work in older buildings', () => {
  const EL: Answers = { permit: 'EL', building_type: 'sfd', applicant_role: 'contractor', trade_where: 'existing_building', work: 'alteration_interior' };
  it('asks whether walls, ceilings or floors are opened', () => {
    expect(evaluate(P1989, EL).questions.map((q) => q.field)).toContain('trade_opens_building');
  });
  it('no survey when nothing is opened; staff confirm when not sure', () => {
    expect(docIds(evaluate(P1989, { ...EL, trade_opens_building: 'no' }))).not.toContain('hazmat-survey');
    const unsure = evaluate(P1989, { ...EL, trade_opens_building: 'unknown' }).documents.find((d) => d.id === 'hazmat-survey');
    expect(unsure?.staffToConfirm).toBe(true);
  });
});

describe('M8: who builds the new home', () => {
  it.each([
    ['licensed_builder', /warranty/i],
    ['owner_builder', /Owner Builder/i],
    ['exempt', /exempt/i],
  ] as const)('%s keeps a document for that route', (route, name) => {
    const e = evaluate(P, { ...SFD_NEW, home_warranty_route: route });
    const d = e.documents.find((x) => x.id === 'home-warranty');
    expect(d?.name).toMatch(name);
  });
  it('not sure: staff confirm', () => {
    expect(evaluate(P, { ...SFD_NEW, home_warranty_route: 'unknown' }).documents.find((x) => x.id === 'home-warranty')?.staffToConfirm).toBe(true);
  });
});
