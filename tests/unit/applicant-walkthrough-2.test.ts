/**
 * Applicant walkthrough, pass 2 (docs/reviews/applicant-walkthrough-2.md):
 * - flow-dependency rule: no "Staff to confirm" document ever blocks the download (P2-1);
 * - one strata unit: no envelope professional for interior-only work, architect gated (P2-1);
 * - radio amplification follows the bylaw exemption and never blocks a house (P3-1);
 * - trees: arborist report and tree protection (P3-2);
 * - EV charger site plan by where the equipment goes, 2586 Nelson Avenue (P1-1);
 * - plumbing quantities labelled as validated (P6-1); pool as a plumbing scope (n14);
 * - stale contractor licence and FSR after a permit change (B-1);
 * - unit or suite (P4-1, n14).
 */
import { describe, expect, it } from 'vitest';
import {
  PERMIT_TYPES, WORK_TYPES, buildPackage, checkCompleteness, evaluate,
  type Answers, type DocumentId, type Evaluation, type Parcel, type UploadedFile,
} from '../../src/rules/contract';
import { contactNeeds } from '../../src/ui/contacts';
import { mechFieldsFor, mechRequiredKeys, specIn } from '../../src/ui/fields';
import { suggestions } from '../../src/ui/prefill';
import { blankDraft, compile, setPermit, type Draft } from '../../src/ui/state';
import { workSummary } from '../../src/ui/summary';
import { validateStep } from '../../src/ui/validate';
import { P, P1989, PMF, PSTRATA, SFD_NEW, parcel, realParcel } from '../acceptance/helpers';

const nelson = () => realParcel(17424, '2586 Nelson Avenue');
const condo = () => realParcel(56, '201-475 13th Street');
const rockridge = () => realParcel(19403, '4230 Rockridge Crescent');
const marine = () => realParcel(14935, '1403 Marine Drive');
const duplex = () => realParcel(15800, '2521 Marine Drive');

const NOW = new Date('2026-12-07T12:00:00Z');
const enc = new TextEncoder();
const pdf = (id: string): UploadedFile => {
  const bytes = enc.encode(`%PDF-1.4\n% ${id}\n%%EOF\n`);
  return { requirementId: id as DocumentId, name: `${id.replace(':', '-')}.pdf`, type: 'application/pdf', size: bytes.length, bytes };
};
const doc = (e: Evaluation, id: string) => e.documents.find((d) => d.id === id);
const firmUploads = (e: Evaluation) => e.documents.filter((d) => d.when === 'application' && !d.staffToConfirm).map((d) => pdf(d.id));
const staffDocs = (e: Evaluation) => e.documents.filter((d) => d.when === 'application' && d.staffToConfirm).map((d) => d.id);

function draft(values: Answers, parcel: Parcel | null, over: Partial<Draft> = {}): Draft {
  return { ...blankDraft(), parcel, values, owners: [{ kind: 'person', name: 'Alex Owner' }], ...over };
}

// ---------------------------------------------------------------- flow-dependency rule

describe('P2-1 flow dependency: no staffToConfirm document ever blocks download', () => {
  const BUILDINGS = ['sfd', 'duplex', 'multi_family', 'commercial'] as const;
  // "Not sure" answers make documents staff-to-confirm through unsureAnswers; include them.
  const UNSURE: Answers = {
    structural_change: 'unknown', excavation: 'unknown', excavation_exceeds_1to1_to_property_line: 'unknown',
    protected_trees_to_cut: 'unknown', trees_near_work: 'unknown', radio_exempt_wood_frame: 'unknown',
    common_egress_firewalls: 'unknown', unit_affects_fire_separations: 'unknown', equipment_outdoors: 'unknown',
    trade_opens_building: 'unknown', heat_pump_generator_ac_ev: 'yes', ev_charger: 'yes',
  };
  const parcels: [string, Parcel][] = [['house 1989', P1989], ['strata unit', PSTRATA], ['multi-family', PMF]];
  const cases: [string, Parcel, Answers][] = [];
  for (const [pn, parcel] of parcels) {
    for (const permit of PERMIT_TYPES) {
      for (const building_type of BUILDINGS) {
        const base: Answers = { permit, building_type, applicant_role: 'agent', construction_value: 100_000, storeys: 4, building_floor_area_m2: 600 };
        if (permit === 'BP') {
          for (const work of WORK_TYPES) {
            cases.push([`${pn} BP ${building_type} ${work}`, parcel, { ...base, work }]);
            cases.push([`${pn} BP ${building_type} ${work} (not sure)`, parcel, { ...base, work, ...UNSURE }]);
          }
        } else {
          cases.push([`${pn} ${permit} ${building_type}`, parcel, { ...base, trade_where: 'existing_building', work: 'alteration_interior', ...UNSURE }]);
        }
      }
    }
  }

  it.each(cases)('%s', (_n, parcel, a) => {
    const e = evaluate(parcel, a);
    const c = checkCompleteness(e, firmUploads(e));
    expect(c.missing.filter((d) => d.staffToConfirm)).toEqual([]);
    expect(c.ok, JSON.stringify(c.missing.map((d) => d.id))).toBe(true);
    expect(c.pendingStaffConfirmation.map((d) => d.id).sort()).toEqual(staffDocs(e).sort());
  });

  it('a staff-to-confirm upload is optional, but a firm document still blocks', () => {
    const e = evaluate(condo(), CONDO);
    expect(staffDocs(e).length).toBeGreaterThan(0);
    const firm = firmUploads(e);
    expect(firm.length).toBeGreaterThan(0);
    expect(checkCompleteness(e, firm.slice(1)).ok).toBe(false);
    expect(checkCompleteness(e, firm.slice(1)).missing.map((d) => d.id)).toEqual([firm[0]!.requirementId]);
  });

  it('the package is complete with only the firm documents; pending ones are in the manifest', async () => {
    const e = evaluate(condo(), CONDO);
    const r = await buildPackage({ parcel: condo(), answers: CONDO, uploads: firmUploads(e) }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.complete).toBe(true);
    expect(r.manifest.missingDocuments).toEqual([]);
    expect(r.manifest.pendingStaffConfirmation.sort()).toEqual(staffDocs(e).sort());
    expect(r.summaryHtml).toContain('staff to confirm whether it is needed');
  });

  it('the documents step reports no error for a staff-to-confirm document', () => {
    const d = draft({ ...CONDO }, condo());
    const c = compile(d);
    const staff = staffDocs(c.evaluation);
    expect(staff.length).toBeGreaterThan(0);
    const keys = validateStep('documents', { draft: d, compiled: c, uploads: firmUploads(c.evaluation) }).map((p) => p.key);
    for (const id of staff) expect(keys).not.toContain(`doc-${id}`);
  });
});

// ---------------------------------------------------------------- the condo kitchen (P2-1)

const CONDO: Answers = {
  permit: 'BP', building_type: 'multi_family', work: 'alteration_interior', code_part: 3, change_of_use: 'no',
  hazmat_acknowledged: true, construction_value: 45_000, trade_work: ['electrical', 'plumbing'], applicant_role: 'owner',
  street_occupancy: 'no', alternative_solution: 'no', registered_professionals: [],
};

describe('P2-1: interior alteration of one strata unit (201-475 13th Street)', () => {
  it('no building envelope professional: the work does not touch the envelope', () => {
    expect(doc(evaluate(condo(), CONDO), 'rp:building_envelope')).toBeUndefined();
    // A whole multi-family building (not one unit) keeps the flagged envelope row.
    const whole = doc(evaluate(PMF, { ...CONDO }), 'rp:building_envelope');
    expect(whole?.staffToConfirm).toBe(true);
  });
  it('the unit question decides the architect: no = none, yes = firm, unanswered or not sure = staff to confirm', () => {
    const e = evaluate(condo(), CONDO);
    expect(e.questions.map((q) => q.field)).toContain('unit_affects_fire_separations');
    expect(doc(e, 'rp:architectural')?.staffToConfirm).toBe(true);
    const no = evaluate(condo(), { ...CONDO, unit_affects_fire_separations: 'no' });
    expect(doc(no, 'rp:architectural')).toBeUndefined();
    expect(doc(no, 'schedule-a')).toBeUndefined();
    const yes = evaluate(condo(), { ...CONDO, unit_affects_fire_separations: 'yes' });
    expect(doc(yes, 'rp:architectural')?.staffToConfirm).toBe(false);
    const unsure = doc(evaluate(condo(), { ...CONDO, unit_affects_fire_separations: 'unknown' }), 'rp:architectural');
    expect(unsure?.staffToConfirm).toBe(true);
    expect(unsure?.unsureAnswers).toContain('unit_affects_fire_separations');
  });
  it('the construction fire safety plan stays listed, staff to confirm, and does not block', () => {
    const e = evaluate(condo(), { ...CONDO, unit_affects_fire_separations: 'no' });
    expect(doc(e, 'construction-fire-safety-plan')?.staffToConfirm).toBe(true);
    expect(checkCompleteness(e, firmUploads(e)).ok).toBe(true);
  });
  it('the contacts step does not require an architect or envelope professional', () => {
    const e = evaluate(condo(), CONDO);
    const n = contactNeeds(CONDO, e);
    expect(n.designer.required).toBe(false);
    expect(n.professionals.map((p) => p.discipline)).not.toContain('building_envelope');
  });
});

// ---------------------------------------------------------------- radio amplification (P3-1)

describe('P3-1: radio amplification follows the bylaw exemption (S24 s.4.3)', () => {
  const house = (over: Answers): Answers => ({ ...SFD_NEW, storeys: 2, ...over });
  it('≤ 3 storeys and ≤ 400 m²: exempt, not asked', () => {
    const e = evaluate(rockridge(), house({ building_floor_area_m2: 380 }));
    expect(doc(e, 'radio-amplification-loi')).toBeUndefined();
    expect(e.questions.map((q) => q.field)).not.toContain('radio_exempt_wood_frame');
  });
  it('over 400 m² and meets every wood-frame condition: exempt (yes means exempt, not inverted)', () => {
    expect(doc(evaluate(rockridge(), house({ building_floor_area_m2: 450, radio_exempt_wood_frame: 'yes' })), 'radio-amplification-loi')).toBeUndefined();
  });
  it('a 450 m² house with Low-E glass: listed, staff to confirm with the reason, never blocks', () => {
    const e = evaluate(rockridge(), house({ building_floor_area_m2: 450, radio_exempt_wood_frame: 'no' }));
    const loi = doc(e, 'radio-amplification-loi');
    expect(loi?.staffToConfirm).toBe(true);
    expect(loi?.questionIds).toContain('Q-FIRE-3');
    expect(loi?.staffNotes?.join(' ')).toMatch(/400 m²/);
    expect(checkCompleteness(e, firmUploads(e)).missing.map((d) => d.id)).not.toContain('radio-amplification-loi');
  });
  it('a large multi-family building that is not exempt: firm, and blocks', () => {
    const e = evaluate(PMF, { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, construction_value: 9_000_000, storeys: 6, building_floor_area_m2: 5_000, radio_exempt_wood_frame: 'no', applicant_role: 'owner' });
    expect(doc(e, 'radio-amplification-loi')?.staffToConfirm).toBe(false);
    expect(checkCompleteness(e, []).missing.map((d) => d.id)).toContain('radio-amplification-loi');
  });
});

// ---------------------------------------------------------------- trees (P3-2)

describe('P3-2: protected trees cut or within 3 m (BP-ALL-023, BP-ALL-024, PRE-TREE, BP-MFC-046)', () => {
  const NEW: Answers = { ...SFD_NEW, storeys: 2, building_floor_area_m2: 300 };
  it('trees to cut on a new house: tree cutting permit and arborist report (BP-ALL-024)', () => {
    const e = evaluate(rockridge(), { ...NEW, protected_trees_to_cut: 'yes', protected_trees_count: 3 });
    const ar = doc(e, 'arborist-report');
    expect(ar?.rowIds).toContain('BP-ALL-024');
    expect(ar?.staffToConfirm).toBe(false);
    expect(ar?.when).toBe('beforeIssuance');
    expect(e.prerequisites.map((p) => p.id)).toContain('PRE-TREE');
  });
  it('trees within 3 m: tree protection barriers and the District Arborist inspection (BP-ALL-023)', () => {
    const e = evaluate(rockridge(), { ...NEW, protected_trees_to_cut: 'no', trees_near_work: 'yes' });
    const step = e.nextSteps.find((n) => n.id === 'tree-protection-barriers');
    expect(step?.text).toMatch(/Arborist inspection/);
    expect(doc(e, 'arborist-report')).toBeUndefined();
  });
  it('no trees: nothing; multi-family: the Tree Management Plan (BP-MFC-046) instead of a second arborist report', () => {
    expect(doc(evaluate(rockridge(), { ...NEW, protected_trees_to_cut: 'no', trees_near_work: 'no' }), 'arborist-report')).toBeUndefined();
    const mf = evaluate(PMF, { permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, construction_value: 9_000_000, protected_trees_to_cut: 'yes', applicant_role: 'owner' });
    expect(doc(mf, 'tree-management-plan')).toBeDefined();
    expect(doc(mf, 'arborist-report')).toBeUndefined();
  });
});

// ---------------------------------------------------------------- EV charger (P1-1)

describe('P1-1: EV charger at 2586 Nelson Avenue, site plan by where the equipment goes (EL-004)', () => {
  const EV: Answers = { permit: 'EL', building_type: 'sfd', trade_where: 'existing_building', work: 'alteration_interior', el_scope: ['ev_charger'], electrical_value: 2_500, electrical_value_estimate: 'yes', trade_opens_building: 'no', applicant_role: 'owner' };
  it('asks where the equipment goes', () => {
    expect(evaluate(nelson(), EV).questions.map((q) => q.field)).toContain('equipment_outdoors');
    expect(evaluate(nelson(), { ...EV, el_scope: ['wiring'] }).questions.map((q) => q.field)).not.toContain('equipment_outdoors');
  });
  it('a charger on the garage wall: site plan staff to confirm, not blocking; the load calculation still required', () => {
    const e = evaluate(nelson(), { ...EV, equipment_outdoors: 'no' });
    expect(doc(e, 'electrical-site-plan')?.staffToConfirm).toBe(true);
    expect(doc(e, 'electrical-site-plan')?.staffNotes?.join(' ')).toMatch(/indoors/);
    const missing = checkCompleteness(e, []).missing.map((d) => d.id);
    expect(missing).not.toContain('electrical-site-plan');
    expect(missing).toContain('load-calculation');
  });
  it('a charger outdoors: site plan required', () => {
    const e = evaluate(nelson(), { ...EV, equipment_outdoors: 'yes' });
    expect(doc(e, 'electrical-site-plan')?.staffToConfirm).toBe(false);
    expect(checkCompleteness(e, []).missing.map((d) => d.id)).toContain('electrical-site-plan');
  });
});

// ---------------------------------------------------------------- plumbing quantities (P6-1, n14)

describe('P6-1: plumbing quantities are labelled the way they are validated', () => {
  const MECH: Answers = { permit: 'MECH', building_type: 'duplex', trade_where: 'existing_building', mech_scope: ['fixtures'] };
  it('fixtures ticked: the fixture count is required and the section is not marked optional', () => {
    expect(mechRequiredKeys(MECH)).toEqual(['fixtures']);
    const spec = specIn('mech', MECH);
    expect(spec.optional).toBe(false);
    expect(spec.label).not.toMatch(/optional/i);
    const d = draft({ ...MECH, applicant_role: 'contractor' }, duplex());
    expect(validateStep('scope', { draft: d, compiled: compile(d), uploads: [] }).map((p) => p.key)).toContain('mech.fixtures');
  });
  it('only optional quantities: the section stays optional', () => {
    const drain: Answers = { ...MECH, mech_scope: ['drainage'] };
    expect(mechRequiredKeys(drain)).toEqual([]);
    expect(specIn('mech', drain).optional).toBe(true);
  });
  it('n14: a pool, spa or hot tub is a scope tick, not a box under the bathroom fixtures, and sets its fee', () => {
    expect(mechFieldsFor(MECH).map((f) => f.key)).not.toContain('pool_hot_tub');
    const e = evaluate(duplex(), { ...MECH, mech_scope: ['pool_hot_tub'] });
    expect(e.fees.map((f) => f.id)).toContain('F-PL-4');
    expect(evaluate(duplex(), MECH).fees.map((f) => f.id)).not.toContain('F-PL-4');
  });
});

// ---------------------------------------------------------------- stale contacts (B-1)

describe('B-1: contractor licence and FSR after the permit changes', () => {
  const EL_DRAFT = (): Draft => draft({
    permit: 'EL', applicant_role: 'owner', building_type: 'sfd', trade_where: 'existing_building', el_scope: ['ev_charger'],
    homeowner_doing_own_work: 'no',
    contractor: { name: 'Eddie Sparks', business_licence: 'BL-1', trade_licence: 'LEL0012345', fsr_name: 'Eddie Sparks', fsr_number: 'FSR-123456', fsr_class: 'A' },
  }, nelson());

  it('switching electrical → plumbing clears the EC licence and the FSR; name and business licence stay', () => {
    const d = EL_DRAFT();
    setPermit(d, 'MECH');
    expect(d.values.contractor).toEqual({ name: 'Eddie Sparks', business_licence: 'BL-1' });
    const c = compile(d);
    expect(c.answers.contractor?.trade_licence).toBeUndefined();
    expect(c.answers.contractor?.fsr_name).toBeUndefined();
    // The plumbing contacts step now asks for the TQ number again instead of relabelling the EC licence.
    expect(validateStep('people', { draft: d, compiled: c, uploads: [] }).map((p) => p.key)).toContain('contractor-trade');
  });
  it('choosing the same permit again keeps everything', () => {
    const d = EL_DRAFT();
    setPermit(d, 'EL');
    expect(d.values.contractor?.trade_licence).toBe('LEL0012345');
  });
  it('fields not on screen never reach the application: no FSR on a plumbing permit, no trade licence on a building permit', () => {
    const mech = compile(draft({ ...EL_DRAFT().values, permit: 'MECH' }, nelson()));
    expect(mech.answers.contractor?.fsr_name).toBeUndefined();
    expect(mech.answers.contractor?.fsr_number).toBeUndefined();
    expect(mech.answers.contractor?.trade_licence).toBe('LEL0012345'); // a TQ field is on screen; only setPermit knows it was an EC licence
    const bp = compile(draft({ ...EL_DRAFT().values, permit: 'BP', work: 'alteration_interior' }, nelson()));
    expect(bp.answers.contractor?.trade_licence).toBeUndefined();
    expect(bp.answers.contractor?.fsr_name).toBeUndefined();
  });
});

// ---------------------------------------------------------------- unit or suite (P4-1, n14)

describe('P4-1: unit or suite', () => {
  const TI: Answers = { permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', code_part: 3, construction_value: 180_000, applicant_role: 'tenant', business_name: 'Bean There Café', operation_type: 'Café' };
  it('a tenant improvement at 1403 Marine Drive asks which unit; it goes into the summary of work', () => {
    expect(evaluate(marine(), TI).questions.map((q) => q.field)).toContain('unit_number');
    expect(workSummary({ ...TI, unit_number: '102' }, marine())).toMatch(/unit 102, 1403 Marine Drive/);
  });
  it('n12: the summary reads "For Bean There Café." (the type is already in the name)', () => {
    expect(workSummary(TI, marine())).toContain('For Bean There Café.');
    expect(workSummary({ ...TI, operation_type: 'Restaurant' }, marine())).toContain('For Bean There Café (restaurant).');
  });
  it('pre-filled from the unit in the address; not repeated in the summary', () => {
    const s = suggestions(condo(), { permit: 'BP' });
    expect(s.unit_number).toMatchObject({ value: '201', confidence: 'high' });
    const c = compile(draft({ ...CONDO }, condo()));
    expect(c.answers.unit_number).toBe('201');
    expect(c.answers.description).not.toMatch(/unit 201/);
    expect(c.answers.description).toMatch(/electrical and plumbing work/);
  });
  it('a plumbing permit in a duplex asks which unit', () => {
    const e = evaluate(duplex(), { permit: 'MECH', building_type: 'duplex', trade_where: 'existing_building', work: 'alteration_interior' });
    expect(e.questions.map((q) => q.field)).toContain('unit_number');
    expect(specIn('unit_number', { building_type: 'duplex' }).label).toMatch(/duplex/);
    expect(evaluate(P, { permit: 'MECH', building_type: 'sfd', work: 'alteration_interior' }).questions.map((q) => q.field)).not.toContain('unit_number');
  });
});

describe('n12: Vancouver Coastal Health suggested for a café, never as a District record', () => {
  it('suggested "Yes" to confirm, from the applicant\'s answers', () => {
    const s = suggestions(marine(), { permit: 'BP', operation_type: 'Café' });
    expect(s.vch_regulated_use).toMatchObject({ value: 'yes', confidence: 'medium', origin: 'answers' });
    expect(suggestions(marine(), { permit: 'BP', operation_type: 'Dental office' }).vch_regulated_use).toBeUndefined();
    const c = compile(draft({ permit: 'BP', building_type: 'commercial', work: 'tenant_improvement', operation_type: 'Café' }, marine()));
    expect(c.answers.vch_regulated_use).toBeUndefined();
    expect((c.answers.record_sources ?? []).map((r) => r.field)).not.toContain('vch_regulated_use');
  });
});

describe('minors', () => {
  it('n11: the 15 m creek question is not asked after "no creek on or next to the property"', () => {
    const f = (a: Answers) => evaluate(P, a).questions.map((q) => q.field);
    expect(f(SFD_NEW)).toContain('within_15m_top_of_bank');
    expect(f({ ...SFD_NEW, creek_on_site: 'no' })).not.toContain('within_15m_top_of_bank');
  });
  it('n13: no climatic-data note for a pool on its own; still for a deck', () => {
    const w = (a: Answers) => evaluate(parcel(), a).warnings.map((x) => x.id);
    expect(w({ ...SFD_NEW, work: 'pool_new' })).not.toContain('climatic-data');
    expect(w({ ...SFD_NEW, work: 'deck', additional_works: ['pool_new'] })).toContain('climatic-data');
  });
});
