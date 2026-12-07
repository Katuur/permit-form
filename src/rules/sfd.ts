/**
 * New SFD / duplex (matrix §2, BP-SFD-*), alterations (§3, BP-ALT-*), coach
 * houses (§4, BP-CH-*) and secondary suites (§5, BP-SS-*).
 * RULES-CONTRACT.md §13.2–§13.3. Registered Professional rows that add an
 * `rp:*` document are in rp.ts.
 */
import { and, bool, or, type Ctx, type Out } from './engine';
import type { RuleModule } from './module';

export const sfd: RuleModule = {
  permits(c: Ctx, out: Out) {
    // BP-SFD-029: related sprinkler permit for a new house (coach house: Q-FIRE-1). SPR-001 is in trades.ts.
    out.permit('SPR', 'BP-SFD-029', bool(c.isBP && c.work('new') && c.SFDTYPE), { role: 'related', department: 'fire' },
      c.type('coach_house') ? { q: ['Q-FIRE-1'] } : {});
  },

  documents(c: Ctx, out: Out) {
    const alt4 = c.work('alteration_interior', 'alteration_exterior', 'alteration_both', 'repair');
    const surveyFlag = alt4 ? { q: ['Q-SFD-1' as const] } : {};

    // BP-SFD-001, BP-CH-001, BP-SS-002: housing form for new units.
    out.doc('housing-form-new', 'BP-SFD-001', bool((c.isBP && c.work('new') && c.SFDTYPE) || c.SS));
    out.doc('housing-form-new', 'BP-CH-001', bool(c.CH && c.work('new')));
    out.doc('housing-form-new', 'BP-SS-002', bool(c.SS));

    // BP-SFD-002 / -003 survey and site plan for house work (matrix "Applies to": BP-SFD, BP-CH,
    // BP-SFD-ALT, i.e. SFD_SCOPE; not decks, pools, solar or retaining walls); BP-ALT-002 for alterations.
    out.doc('site-survey', 'BP-SFD-002', bool(c.SFD_SCOPE), surveyFlag);
    out.doc('site-plan', 'BP-SFD-003', bool(c.SFD_SCOPE), surveyFlag);
    out.doc('site-survey', 'BP-ALT-002', bool(c.SFD_ALT && alt4), { q: ['Q-SFD-1'] });
    out.doc('site-plan', 'BP-ALT-002', bool(c.SFD_ALT && alt4), { q: ['Q-SFD-1'] });

    // BP-SFD-004..006 drawings.
    out.doc('floor-roof-plans', 'BP-SFD-004', bool(c.SFD_SCOPE));
    out.doc('elevations', 'BP-SFD-005', bool(c.SFD_SCOPE && c.work('new', 'addition', 'alteration_exterior', 'alteration_both')));
    out.doc('cross-sections', 'BP-SFD-006', bool(c.SFD_SCOPE));

    // BP-SFD-007 structural drawings (rp:structural in rp.ts).
    out.doc('structural-drawings', 'BP-SFD-007', and(c.isBP, c.SFDTYPE, or(c.work('new'), c.yes('structural_change'))));

    // BP-SFD-010 site class letter (Q-SFD-2).
    out.doc('site-class-letter', 'BP-SFD-010', bool(c.isBP && c.SFDTYPE && c.work('new')), { q: ['Q-SFD-2'] });

    // Energy: BP-SFD-014 step code, BP-SS-004 new house with suite, BP-ALT-007 additions (Q-SFD-6); BP-SFD-015 passive house.
    const notPH = c.A.energy_path !== 'passive_house';
    out.doc('step-code', 'BP-SFD-014', and(c.isBP, c.work('new'), c.cp9, !c.type('accessory'), notPH));
    out.doc('step-code', 'BP-SS-004', and(c.SFD_NEW, c.yes('includes_secondary_suite'), c.cp9, notPH));
    out.doc('step-code', 'BP-ALT-007', bool(c.SFD_ALT && c.work('addition')), { q: ['Q-SFD-6'] });
    out.doc('passive-house', 'BP-SFD-015', bool(c.isBP && c.work('new') && c.A.energy_path === 'passive_house'));

    // BP-SFD-017 stormwater management plan (addition: Q-LD-1); BP-SFD-020 as-builts follow it.
    const swmp = c.isBP && c.type('sfd', 'duplex') && c.work('new', 'addition');
    const swmpFlag = c.work('addition') ? { q: ['Q-LD-1' as const] } : {};
    out.doc('swmp', 'BP-SFD-017', bool(swmp), swmpFlag);
    out.doc('stormwater-as-built', 'BP-SFD-020', bool(swmp), swmpFlag);
    out.doc('stormwater-pump-covenant', 'BP-SFD-018', and(c.isBP, c.yes('stormwater_pumped')));
    out.doc('infiltration-design', 'BP-SFD-019', and(c.isBP, c.yes('infiltration_system')));

    // BP-SFD-021 ESC plan: new work firm; via excavation only, flagged (medium).
    out.doc('esc-plan', 'BP-SFD-021', bool(c.isBP && c.work('new')));
    out.doc('esc-plan', 'BP-SFD-021', and(c.isBP, c.yes('excavation')), { flag: true });

    // BP-SFD-022 traffic management plan: V > $500k firm; new house otherwise Q-LD-2. BP-ALT-008 alterations > $500k.
    const big = c.V !== null && c.V > 500_000;
    out.doc('tmp', 'BP-SFD-022', bool(c.isBP && big));
    out.doc('tmp', 'BP-SFD-022', bool(c.isBP && c.work('new') && c.SFDTYPE), { q: ['Q-LD-2'] });
    out.doc('tmp', 'BP-ALT-008', bool(c.SFD_ALT && big));

    // BP-SFD-023 driveway plan (via new work only: inferred, flagged).
    out.doc('driveway-plan', 'BP-SFD-023', and(c.isBP, c.SFDTYPE, c.yes('driveway_change')));
    out.doc('driveway-plan', 'BP-SFD-023', bool(c.isBP && c.SFDTYPE && c.work('new')), { flag: true });

    out.doc('boulevard-plans', 'BP-SFD-024', and(c.isBP, c.yes('work_on_district_land')));
    out.doc('site-servicing-plan', 'BP-SFD-025', bool(c.isBP && c.work('new') && !c.type('accessory')));

    // BP-SFD-026 / -027 landscape plan and estimate (duplex / coach house: Q-SFD-3; estimate medium).
    const land = c.isBP && c.work('new') && c.SFDTYPE;
    const q3 = c.type('duplex', 'coach_house') ? (['Q-SFD-3'] as const) : [];
    out.doc('landscape-plan', 'BP-SFD-026', bool(land), { q: [...q3] });
    out.doc('landscape-estimate', 'BP-SFD-027', bool(land), { q: [...q3], flag: true });

    // BP-ALT-003 hazmat for alterations of a pre-1990 house; BP-SS-007 for suites.
    const altHz = and(c.SFD_ALT, c.pre1990);
    out.doc('hazmat-survey', 'BP-ALT-003', altHz);
    out.doc('hazmat-clearance-letter', 'BP-ALT-003', altHz);
    out.doc('hazmat-survey', 'BP-SS-007', and(c.SS, c.pre1990));

    // BP-SS-005 load calculation on an EL permit for a house with a suite (medium).
    out.doc('load-calculation', 'BP-SS-005', and(c.isEL, or(c.yes('includes_secondary_suite'), c.work('secondary_suite'))), { flag: true });
  },

  guidance(c: Ctx, out: Out) {
    out.warn('grinder-pump', 'BP-SFD-028', c.yes('grinder_pump'), { severity: 'info' }, { q: ['Q-SFD-4'] });
    out.warn('zoning-precheck', 'BP-SFD-036', bool(c.isBP && c.type('sfd', 'duplex') && c.work('new', 'addition')), { severity: 'info' }, { q: ['Q-ZON-1'] });
    // m4: snow and wind loads matter for structural and outside work, not work inside a building.
    // Walkthrough 2, n13: structural design data, so not for a pool on its own (no roof, deck or frame to load).
    const allWorks = [c.A.work, ...(c.A.additional_works ?? [])];
    const poolOnly = allWorks.every((w) => w === 'pool_new' || w === 'pool_repair');
    out.warn('climatic-data', 'BP-SFD-037', bool(c.isBP && !c.work('demolition_only') && c.SITE && !poolOnly), { severity: 'info' }, { flag: true });
    out.warn('energy-target', 'BP-SFD-016', bool(c.isBP && c.work('new')), { severity: 'info' });
    out.warn('energy-target', 'BP-CH-004', bool(c.isBP && c.work('new') && c.CH), { severity: 'info' });

    const storeys = c.num('storeys');
    out.warn('coach-house-limits', 'BP-CH-003', bool(c.CH), { severity: storeys !== null && storeys > 2 ? 'warning' : 'info' },
      c.P?.zone?.startsWith('RD') ? { q: ['Q-CH-1'] } : {});
    out.warn('suite-limits', 'BP-SS-003', bool(c.SS), { severity: 'info' });

    out.next('occupancy-certificate', 'BP-SFD-033', bool(c.isBP && c.work('new')));
    out.next('contractor-list', 'BP-SFD-034', bool(c.isBP && !c.work('demolition_only')));
    out.next('suite-business-licence', 'BP-CH-005', bool(c.CH), { flag: true });
    out.next('suite-business-licence', 'BP-SS-006', bool(c.SS), { flag: true });
  },
};
