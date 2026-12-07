/**
 * Excluded rows (RULES-CONTRACT §14) never produce output; general semantics
 * of evaluate (§1, §2, §7, §10).
 */
import { describe, expect, it } from 'vitest';
import {
  DOCUMENT_IDS, DISCIPLINES, FEE_ESTIMATE_LABEL, FEE_IDS, NEXT_STEP_IDS, PERMIT_IDS, PREREQUISITE_IDS, WARNING_IDS,
  evaluate, outputsForRow, type Answers, type Evaluation, type Parcel,
} from '../../src/rules/contract';
import {
  COM_NEW3, COM_TI9, MF_NEW3, P, P1989, PFORESHORE, PHERITAGE, PSTRATA, PWILDFIRE, SFD_ADD, SFD_INT, SFD_NEW,
  asks, expectEv, notAsks,
} from './helpers';

const EXCLUDED = [
  'BP-ALL-006', 'BP-ALT-009', 'BP-RW-004', 'BP-OTH-004', 'BP-OTH-005', 'BP-OTH-006', 'BP-OTH-007', 'EL-009', 'EL-012', 'EL-014',
  'MECH-009', 'GAS-003', 'F-BP-P1', 'F-MISC-2', 'F-MISC-3', 'F-MISC-4', 'F-MISC-6', 'F-EL-4', 'F-EL-5', 'F-PL-5', 'F-PL-6',
] as const;

/** Broad battery: every permit type, many "yes" answers. */
const BATTERY: [string, Parcel | null, Answers][] = [
  ['sfd new everything', PWILDFIRE, {
    ...SFD_NEW, demolish_existing: 'yes', demolition_structure: 'sfd', alternative_solution: 'yes', private_sewage: 'yes', street_occupancy: 'yes',
    protected_trees_to_cut: 'yes', trees_near_work: 'yes', soil_removal_or_deposit: 'yes', rock_removal: 'blasting', variance: 'dvp',
    geothermal: 'ocean', storm_outlet: 'dry_well', gas_work: 'yes', fuel_fired_or_chimney: 'yes', driveway_change: 'yes', applicant_role: 'agent',
    contractor: { name: 'X' }, owner_is_corporation: 'yes', excavation: 'yes', excavation_exceeds_1to1_to_property_line: 'yes',
  }],
  ['sfd addition', PFORESHORE, { ...SFD_ADD, addition_area_m2: 80, within_15m_natural_boundary_ocean: 'yes', creek_on_site: 'yes' }],
  ['sfd interior pre-1990', P1989, { ...SFD_INT, structural_change: 'yes', registered_professionals: ['mechanical'] }],
  ['retaining wall', P, { permit: 'BP', building_type: 'sfd', work: 'retaining_wall', retaining_wall_exposed_height_m: 2 }],
  ['pool', P, { permit: 'BP', building_type: 'sfd', work: 'pool_new' }],
  ['solar both', P, { permit: 'BP', building_type: 'sfd', work: 'solar', solar_type: 'both', solar_plumbing_altered: 'yes' }],
  ['coach house', P, { permit: 'BP', building_type: 'coach_house', work: 'new', storeys: 2 }],
  ['temporary', P, { permit: 'BP', building_type: 'commercial', work: 'temporary_building', construction_value: 10_000 }],
  ['move', PHERITAGE, { permit: 'BP', building_type: 'sfd', work: 'building_move' }],
  ['com new', P, { ...COM_NEW3, cp_program: 'yes', contaminated_soils: 'yes', excavation: 'yes', underpinning: 'yes', flood_hazard: 'yes' }],
  ['com TI', P1989, { ...COM_TI9, vch_regulated_use: 'yes', grease_interceptor: 'yes', change_of_use: 'yes' }],
  ['mf new', P, MF_NEW3],
  ['strata reno', PSTRATA, { permit: 'BP', building_type: 'multi_family', work: 'alteration_interior' }],
  ['demo', PHERITAGE, { permit: 'DEMO', demolition_structure: 'multi_family', demolition_units: 10 }],
  ['el', P1989, { permit: 'EL', building_type: 'multi_family', work: 'new', ev_charger: 'yes', heat_pump_generator_ac_ev: 'yes', el_temporary_service: 'yes', electrical_value: 500_000, homeowner_doing_own_work: 'yes' }],
  ['mech', P1989, { permit: 'MECH', building_type: 'commercial', hydronic_heating: 'yes', geothermal: 'ground', mech: { fixtures: 20, utility_services_m: [50], hot_water_input_kbtu: 200 } }],
  ['spr', P, { permit: 'SPR', building_type: 'commercial', new_sprinkler_system: 'yes', sprinkler_heads_new_or_relocated: 50 }],
  ['no parcel', null, { permit: 'BP', work: 'new' }],
];

describe('§14 excluded rows produce nothing', () => {
  for (const row of EXCLUDED) {
    it(`[-${row}] no output (questions included) in any scenario`, () => {
      for (const [label, p, a] of BATTERY) expect(outputsForRow(evaluate(p, a), row), `${row} in "${label}"`).toEqual([]);
    });
  }
});

describe('ids are drawn from the catalogues', () => {
  it('every emitted id is a known id; ids unique except F-DR-5', () => {
    const docIds = new Set<string>([...DOCUMENT_IDS, ...DISCIPLINES.map((d) => `rp:${d}`)]);
    for (const [label, p, a] of BATTERY) {
      const e = evaluate(p, a);
      const uniq = (xs: string[]) => expect(new Set(xs).size, label).toBe(xs.length);
      for (const d of e.documents) expect(docIds.has(d.id), `${label}: ${d.id}`).toBe(true);
      for (const x of e.permits) expect(PERMIT_IDS as readonly string[], label).toContain(x.id);
      for (const x of e.prerequisites) expect(PREREQUISITE_IDS as readonly string[], label).toContain(x.id);
      for (const x of e.fees) expect(FEE_IDS as readonly string[], label).toContain(x.id);
      for (const x of e.warnings) expect(WARNING_IDS as readonly string[], label).toContain(x.id);
      for (const x of e.nextSteps) expect(NEXT_STEP_IDS as readonly string[], label).toContain(x.id);
      uniq(e.documents.map((x) => x.id));
      uniq(e.permits.map((x) => x.id));
      uniq(e.prerequisites.map((x) => x.id));
      uniq(e.fees.filter((x) => x.id !== 'F-DR-5').map((x) => x.id));
      uniq(e.warnings.map((x) => x.id));
      uniq(e.nextSteps.map((x) => x.id));
      uniq(e.questions.map((x) => x.field));
    }
  });
  it('flag invariants: questionIds/unsureAnswers empty when not flagged; every item has rowIds; docs/pre/fees have sources', () => {
    for (const [label, p, a] of BATTERY) {
      const e = evaluate(p, a);
      const items = [...e.permits, ...e.documents, ...e.prerequisites, ...e.fees, ...e.warnings, ...e.nextSteps];
      for (const it of items) {
        expect(it.rowIds.length, label).toBeGreaterThan(0);
        expect(new Set(it.rowIds).size, label).toBe(it.rowIds.length);
        if (!it.staffToConfirm) {
          expect(it.questionIds, label).toEqual([]);
          expect(it.unsureAnswers, label).toEqual([]);
        }
        for (const q of it.questionIds) expect(q, label).toMatch(/^Q-[A-Z]+-\d+$/);
      }
      for (const it of [...e.documents, ...e.prerequisites, ...e.fees]) expect(it.sourceRefs.length, `${label}`).toBeGreaterThan(0);
      for (const pr of e.prerequisites) expect(pr.status).toBe(((a.approvals_in_hand ?? []) as string[]).includes(pr.id) ? 'obtained' : 'required');
      expect(e.permits.filter((x) => x.role === 'primary').length, label).toBe(a.permit ? 1 : 0);
      if (a.permit) expect(e.permits.find((x) => x.role === 'primary')?.id).toBe(a.permit);
    }
  });
});

describe('evaluate: purity and robustness (§1)', () => {
  it('empty answers and no parcel: does not throw, everything empty, fee summary zero', () => {
    const e = evaluate(null, {});
    expect(e.permits).toEqual([]);
    expect(e.documents).toEqual([]);
    expect(e.prerequisites).toEqual([]);
    expect(e.departments).toEqual([]);
    expect(e.questions).toEqual([]);
    expect(e.fees).toEqual([]);
    expect(e.warnings).toEqual([]);
    expect(e.nextSteps).toEqual([]);
    expect(e.feeSummary).toEqual({ application: 0, issuance: 0, deposits: 0, separatePermits: 0, unpriced: 0, label: FEE_ESTIMATE_LABEL });
  });
  it('deterministic and does not mutate its arguments', () => {
    for (const [, p, a] of BATTERY) {
      const pc = structuredClone(p);
      const ac = structuredClone(a);
      const e1 = evaluate(p, a);
      const e2 = evaluate(pc, ac);
      expect(e2).toEqual(e1);
      expect(p).toEqual(pc);
      expect(a).toEqual(ac);
    }
  });
  it('never throws on odd partial answers', () => {
    const odd: Answers[] = [
      { permit: 'BP' }, { work: 'new' }, { permit: 'BP', work: 'addition', addition_area_m2: -5 }, { permit: 'MECH', mech: {} },
      { permit: 'MECH', mech: { utility_services_m: [] } }, { permit: 'BP', registered_professionals: [] }, { permit: 'EL', electrical_value: 0 },
      { permit: 'BP', building_type: 'sfd', work: 'new', construction_value: 0 }, { permit: 'SPR', sprinkler_heads_new_or_relocated: 0 },
    ];
    for (const a of odd) expect(() => evaluate(P, a)).not.toThrow();
  });
});

describe('departments (§7)', () => {
  it('distinct departments of emitted items plus permits_inspections for any District permit; rowIds union', () => {
    const e = evaluate(P, { ...MF_NEW3, protected_trees_to_cut: 'yes', trees_near_work: 'yes', contaminated_soils: 'yes' });
    const ids = e.departments.map((d) => d.id).sort();
    expect(ids).toEqual(['environment', 'fire', 'land_development', 'permits_inspections', 'planning']);
    for (const d of e.departments) {
      expect(d.name.trim().length).toBeGreaterThan(0);
      const routed = [...e.documents, ...e.prerequisites, ...e.permits].filter((x) => x.department === d.id);
      for (const it of routed) for (const r of it.rowIds) expect(d.rowIds, `${d.id} ⊇ ${r}`).toContain(r);
    }
  });
  it('EL only: permits_inspections only', () => {
    const e = evaluate(P, { permit: 'EL', building_type: 'sfd' });
    expect(e.departments.map((d) => d.id)).toEqual(['permits_inspections']);
  });
  it('TSBC external pointer adds no department', () => {
    const e = evaluate(P, { permit: 'EL', building_type: 'sfd', gas_work: 'yes' });
    expect(e.departments.map((d) => d.id)).toEqual(['permits_inspections']);
  });
});

describe('questions (§10): applicability and answered flag', () => {
  it('core fields are never questions', () => {
    const e = evaluate(P, { ...SFD_NEW, description: 'x' });
    for (const f of ['permit', 'applicant_role', 'applicant', 'owners', 'description'] as const) expect(e.questions.map((q) => q.field)).not.toContain(f);
  });
  it('answered reflects presence (incl. "unknown" and empty arrays)', () => {
    expectEv(P, { ...SFD_NEW, street_occupancy: 'unknown', registered_professionals: [] },
      asks('street_occupancy', { answered: true, rows: ['BP-ALL-018'] }),
      asks('registered_professionals', { answered: true }),
      asks('alternative_solution', { answered: false, rows: ['BP-ALL-015'] }),
      asks('work', { answered: true, rows: ['BP-ALL-001'] }),
      asks('building_type', { answered: true }),
      asks('energy_path', { rows: ['BP-SFD-014'] }),
      asks('includes_secondary_suite'),
      asks('home_warranty_route'), notAsks('residential_hpa_applies'), // M8: who builds the home replaces the yes/no question
      asks('storeys'), asks('building_floor_area_m2'),
      notAsks('code_part'), notAsks('occupancy_classes'), notAsks('water_penetration_repair'), notAsks('solar_type'),
      notAsks('new_sprinkler_system'), notAsks('hydronic_heating'));
  });
  it('wildfire covenant asked only for new work in the wildfire DPA', () => {
    expectEv(PWILDFIRE, SFD_NEW, asks('wildfire_covenant'));
    expectEv(PWILDFIRE, SFD_ADD, notAsks('wildfire_covenant'));
    expectEv(P, SFD_NEW, notAsks('wildfire_covenant'));
  });
  it('MECH asks its own set', () =>
    expectEv(P, { permit: 'MECH', building_type: 'commercial' },
      asks('hydronic_heating'), asks('geothermal'), asks('drainage_work'), asks('lawn_sprinkler_backflow'), asks('mech'),
      asks('infiltration_system', { rows: ['MECH-008'] }), asks('storm_outlet', { rows: ['MECH-013'] }), asks('grease_interceptor'),
      asks('fuel_fired_or_chimney'), asks('gas_work'), notAsks('work'), notAsks('construction_value')));
  it('SPR asks sprinkler fields', () =>
    expectEv(P, { permit: 'SPR', building_type: 'commercial' }, asks('new_sprinkler_system', { rows: ['SPR-002'] }), asks('sprinkler_heads_new_or_relocated')));
  it('every question has a prompt and at least one row', () => {
    for (const [label, p, a] of BATTERY) {
      for (const q of evaluate(p, a).questions) {
        expect(q.prompt.trim().length, `${label}: ${String(q.field)}`).toBeGreaterThan(0);
        expect(q.rowIds.length, `${label}: ${String(q.field)}`).toBeGreaterThan(0);
        expect(q.answered).toBe((a as Record<string, unknown>)[q.field] !== undefined);
      }
    }
  });
});

describe('primary permit rowIds (§3)', () => {
  const primary = (e: Evaluation) => e.permits.find((x) => x.role === 'primary');
  it('BP → BP-ALL-001; DEMO → DEMO-001; EL → EL-001; MECH → MECH-001; SPR → MECH-001, SPR-001, SPR-003', () => {
    expect(primary(evaluate(P, SFD_ADD))?.rowIds).toContain('BP-ALL-001');
    expect(primary(evaluate(P, { permit: 'DEMO' }))?.rowIds).toContain('DEMO-001');
    expect(primary(evaluate(P, { permit: 'EL' }))?.rowIds).toContain('EL-001');
    expect(primary(evaluate(P, { permit: 'MECH' }))?.rowIds).toContain('MECH-001');
    expect(primary(evaluate(P, { permit: 'SPR' }))?.rowIds).toEqual(expect.arrayContaining(['MECH-001', 'SPR-001', 'SPR-003']));
  });
});
