/**
 * Multi-family, commercial and institutional buildings (matrix §11, BP-MFC-*)
 * and tenant improvements (§12, BP-TI-*). RULES-CONTRACT.md §13.5.
 */
import { and, bool, or, type Ctx, type Hit, type Out } from './engine';
import type { RuleModule } from './module';

export const mfcTi: RuleModule = {
  documents(c: Ctx, out: Out) {
    const NA = c.MFC_NEW_ADD;
    const units = c.num('new_dwelling_units');
    const mfc3: Hit = and(c.isBP, c.MFC, c.cp3);

    out.doc('housing-form-mf', 'BP-MFC-002', bool(c.isBP && c.type('multi_family', 'commercial') && units !== null && units > 0));

    // BP-MFC-003 Part 3 drawing/geotechnical/TI contributions (schedule-a contribution in rp.ts).
    out.doc('mfc-drawing-sets', 'BP-MFC-003', and(mfc3, NA));
    out.doc('geotechnical-report', 'BP-MFC-003', and(mfc3, NA));
    out.doc('ti-drawings', 'BP-MFC-003', and(mfc3, c.MFC_TI || c.MFC_OTHER));

    out.doc('site-disclosure-statement', 'BP-MFC-004', and(c.isBP, c.MFC, c.yes('contaminated_soils')), { q: ['Q-CP-1'] });

    const cp = and(c.isBP, c.MFC, c.work('new'), c.cp3, c.yes('cp_program'));
    out.doc('cp-application', 'BP-MFC-008', cp);
    out.doc('cp-checklist-items', 'BP-MFC-043', cp);

    // BP-MFC-009 radio amplification LOI: size and wood-frame exemptions (absent inputs = not exempt, flagged).
    if (c.isBP && c.work('new') && !c.type('accessory')) {
      const storeys = c.num('storeys');
      const area = c.num('building_floor_area_m2');
      const sizeFails = (storeys !== null && storeys > 3) || (area !== null && area > 400);
      let sizeHit: Hit;
      if (sizeFails) sizeHit = [];
      else if (storeys !== null && area !== null) sizeHit = null; // both present and within limits: exempt
      else sizeHit = [...(storeys === null ? (['storeys'] as const) : []), ...(area === null ? (['building_floor_area_m2'] as const) : [])];
      // Walkthrough 2, P3-1: the logic follows the bylaw (s.4.3: exempt when ≤ 3 storeys and ≤ 400 m², or when
      // every wood-frame condition holds). For a house it stays flagged Q-FIRE-3 with the reason, so it never blocks.
      out.doc('radio-amplification-loi', 'BP-MFC-009', and(sizeHit, c.notExempt('radio_exempt_wood_frame')), c.S01TYPE
        ? { q: ['Q-FIRE-3'], note: 'Most houses are exempt from the Radio Amplification Bylaw because they are 3 storeys or less and 400 m² or less. This one is larger and does not meet every wood-frame condition, so Fire & Rescue will confirm whether they need a Letter of Intent.' }
        : {});
    }

    // BP-MFC-010 fire department site plan (Part 9: Q-FIRE-2).
    if (c.isBP && c.MFC && c.work('new')) {
      out.doc('fire-department-site-plan', 'BP-MFC-010', c.codePart === 3 ? c.cpUnsure : [], c.codePart === 9 ? { q: ['Q-FIRE-2'] } : {});
    }

    // BP-MFC-019 strata approval letter: TI and interior alterations of a strata unit (matrix trigger; Q-MFC-5).
    out.doc('strata-approval-letter', 'BP-MFC-019',
      bool(c.isBP && c.P !== null && c.P.is_strata_unit && c.work('tenant_improvement', 'alteration_interior')), { q: ['Q-MFC-5'] });

    out.doc('awning-encroachment', 'BP-MFC-020', and(c.isBP, c.type('commercial'), c.yes('awning_over_public_property')));

    out.doc('mfc-drawing-sets', 'BP-MFC-021', bool(NA));
    out.doc('site-survey', 'BP-MFC-022', bool(NA));
    out.doc('site-plan', 'BP-MFC-023', bool(NA));
    out.doc('landscape-grading-plan', 'BP-MFC-025', bool(NA));
    out.doc('swmp', 'BP-MFC-026', bool(NA));
    out.doc('esc-plan', 'BP-MFC-027', bool(NA));
    out.doc('tmp', 'BP-MFC-028', bool(NA));
    out.doc('civil-offsite-drawings', 'BP-MFC-029', bool(NA));
    out.doc('excavation-shoring-drawings', 'BP-MFC-030', and(NA, c.yes('excavation')));
    out.doc('underpinning-crane-legal-documents', 'BP-MFC-030', and(NA, or(c.yes('underpinning'), c.yes('tower_crane'))), { q: ['Q-MFC-8'] });
    out.doc('flood-hazard-report', 'BP-MFC-031', and(NA, c.yes('flood_hazard')), { q: ['Q-MFC-8'] });
    out.doc('code-zoning-summary-sheet', 'BP-MFC-032', bool(NA));
    out.doc('code-report', 'BP-MFC-033', bool(NA));
    out.doc('part3-energy-forms', 'BP-MFC-034', and(NA, c.cp3));
    out.doc('lces-verification', 'BP-MFC-035', and(c.isBP, c.MFC, c.yes('energy_lces')));
    out.doc('geotechnical-report', 'BP-MFC-036', bool(NA));
    out.doc('dp-compliance-letter', 'BP-MFC-037', and(NA, c.yes('dp_issued')));
    out.doc('vch-approval', 'BP-MFC-038', and(c.MFC_FORM, c.yes('vch_regulated_use')));
    out.doc('grease-interceptor-letter', 'BP-MFC-039', and(c.MFC_FORM, c.yes('grease_interceptor')));
    out.doc('dcc-form', 'BP-MFC-040', bool(NA));
    out.doc('wall-assemblies-stc', 'BP-MFC-041', bool(NA));
    out.doc('traffic-control-signage-plan', 'BP-MFC-042', bool(c.isBP && c.type('commercial', 'multi_family') && c.majorProject), { q: ['Q-FEE-6'] });
    out.doc('works-services-agreement', 'BP-MFC-045', bool(NA), { flag: true });
    out.doc('tree-management-plan', 'BP-MFC-046', and(c.isBP, c.MFC, or(c.yes('protected_trees_to_cut'), c.yes('trees_near_work'))), { flag: true });
    out.doc('bc-building-code-checklist', 'BP-MFC-047', and(c.isBP, c.MFC, or(and(c.cp3, c.majorProject), c.yes('cp_program'))), { q: ['Q-MFC-9'] });
    out.doc('part9-step-code-dvr', 'BP-MFC-048', and(NA, c.cp9, c.type('multi_family')), { q: ['Q-EN-2'] });

    // Tenant improvements.
    out.doc('hazmat-survey', 'BP-TI-002', and(c.TI, c.pre1990));
    out.doc('ti-drawings', 'BP-TI-007', bool(c.MFC_TI));
    out.doc('ti-drawings', 'BP-TI-007', bool(c.MFC_OTHER), { q: ['Q-MFC-7'] });
    out.doc('ti-code-summary-sheet', 'BP-TI-009', bool(c.MFC_TI));
    out.doc('ti-code-summary-sheet', 'BP-TI-009', bool(c.MFC_OTHER), { q: ['Q-MFC-7'] });
  },

  guidance(c: Ctx, out: Out) {
    const NA = c.MFC_NEW_ADD;
    // m4: only where the site or its soil is worked (new buildings and additions).
    out.warn('site-disclosure-may-apply', 'BP-MFC-004', and(c.MFC_NEW_ADD, c.cp3), { severity: 'info' });
    out.warn('cp-dp-first', 'BP-MFC-008', bool(out.hasDoc('cp-application')), { severity: 'warning' });
    const count = c.num('building_count');
    const units = c.num('new_dwelling_units');
    const area = c.num('building_floor_area_m2');
    out.warn('multi-building-part9', 'BP-MFC-005',
      and(c.isBP, c.type('multi_family'), c.cp9, count !== null && count >= 2, (units !== null && units >= 4) || (area !== null && area > 1000)),
      { severity: 'info' });
    out.warn('address-before-application', 'BP-MFC-044', bool(c.isBP && c.MFC && c.work('new')), { severity: 'warning' });
    out.warn('tree-protection-20cm', 'BP-MFC-018', bool(c.isBP && c.work('new')), { severity: 'info' });
    out.warn('change-of-use', 'BP-TI-006', and(c.isBP, c.yes('change_of_use')), { severity: 'warning' });

    out.next('fire-lock-box', 'BP-MFC-011', bool(c.isBP && c.MFC && c.work('new')));
    // Applicant review M1: the row is for complex (Part 3) buildings; for interior work it is flagged.
    out.next('final-package-part3', 'BP-MFC-014', and(c.isBP, c.MFC, c.cp3), c.MFC_TI || c.MFC_OTHER
      ? { flag: true, note: 'The final package is for whole Part 3 buildings. Staff will confirm what they need for work inside part of the building.' }
      : {});
    const assembly = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3'];
    out.next('fire-safety-plan', 'BP-MFC-015', bool(c.isBP && c.MFC && (c.A.occupancy_classes ?? []).some((o) => assembly.includes(o))));
    const dps = ['PRE-WF', 'PRE-FS', 'PRE-ENV', 'PRE-DUP', 'PRE-FC', 'PRE-HER-REG', 'PRE-HER-LC', 'PRE-UL'] as const;
    out.next('planning-acceptance-before-final', 'BP-MFC-017', bool(c.isBP && c.MFC && dps.some((p) => out.pres.has(p))));
    out.next('dcc-payment', 'BP-MFC-040', bool(NA));
    out.next('trade-permits-sequencing', 'BP-MFC-049', bool(c.isBP && c.MFC && c.majorProject), { q: ['Q-MFC-9'] });
    out.next('ti-trade-permits', 'BP-TI-004', bool(c.TI), { flag: true });
    out.next('tenant-business-licence', 'BP-TI-005', bool(c.TI), { flag: true });
  },
};
