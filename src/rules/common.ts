/**
 * Requirements common to all Building Permits (matrix §1, BP-ALL-*;
 * RULES-CONTRACT.md §13.1). Application form and hazmat rows from other areas
 * that produce the same documents live in their own modules.
 */
import { and, bool, homeWarrantyRoute, or, type Ctx, type Field, type Out } from './engine';
import type { RuleModule } from './module';

const DP_PREREQS = ['PRE-WF', 'PRE-FS', 'PRE-ENV', 'PRE-CH', 'PRE-DUP', 'PRE-FC', 'PRE-HER-LC', 'PRE-UL', 'PRE-DVP'] as const;

export const common: RuleModule = {
  permits(c: Ctx, out: Out) {
    // BP-ALL-018: street occupancy permit.
    out.permit('STREET_OCC', 'BP-ALL-018', and(c.isBP, c.yes('street_occupancy')), { role: 'related', department: 'land_development' });
  },

  documents(c: Ctx, out: Out) {
    const bpApp = c.isBP && !c.work('demolition_only');

    // BP-ALL-024 (applicant walkthrough 2, P3-2): each protected tree to be cut needs a tree cutting permit
    // "with an ISA-certified arborist report (contents in s.8.2)". Multi-family and commercial projects get
    // the Tree Management Plan and arborist report of BP-MFC-046 instead (mfc-ti.ts).
    out.doc('arborist-report', 'BP-ALL-024', and(c.isBP || c.isDEMO, !c.MFC, c.yes('protected_trees_to_cut')));

    // §4.1 application form: BP-ALL-001 always, plus the area rows.
    if (bpApp) {
      out.doc('application-form', 'BP-ALL-001', []);
      out.doc('application-form', 'BP-ALT-001', bool(c.SFD_ALT));
      out.doc('application-form', 'BP-SS-001', bool(c.SS));
      out.doc('application-form', 'BP-POOL-001', bool(c.POOL));
      out.doc('application-form', 'BP-SOL-001', bool(c.SOLAR));
      out.doc('application-form', 'BP-MFC-001', bool(c.MFC_FORM));
      out.doc('application-form', 'BP-TI-001', bool(c.TI));
    }

    // BP-ALL-002 title search (DEMO-004 in demolition.ts).
    out.doc('title-search', 'BP-ALL-002', bool(bpApp));

    // BP-ALL-003 owner authorization (EL flagged: "EL?" in the matrix).
    const role = c.A.applicant_role;
    if (role !== undefined && role !== 'owner' && (c.isBP || c.isDEMO || c.isEL)) {
      const b = c.isEL ? { flag: true } : {};
      out.doc('owner-authorization', 'BP-ALL-003', [], b);
      out.doc('corporate-search', 'BP-ALL-003', c.yes('owner_is_corporation'), b);
      out.doc('strata-agm-minutes', 'BP-ALL-003', c.yes('owner_is_strata_corporation'), b);
    }

    // BP-ALL-004 owner's acknowledgement (Q-GEN-1 except Part 3 new/addition).
    if (bpApp) {
      const firm = c.codePart === 3 && c.work('new', 'addition');
      out.doc('owner-acknowledgement-part3', 'BP-ALL-004', c.codePart === 3 ? c.cpUnsure : [], firm ? {} : { q: ['Q-GEN-1'] });
    }

    // BP-ALL-008 copies of Planning approvals.
    if (c.isBP && DP_PREREQS.some((p) => out.pres.has(p))) out.doc('planning-approvals', 'BP-ALL-008', []);

    // BP-ALL-009 zoning variance summary (S01 types).
    out.doc('zoning-variance-summary', 'BP-ALL-009', bool(c.isBP && c.S01TYPE && c.variance !== 'none'), c.variance === 'dvp' ? { q: ['Q-VAR-1'] } : {});

    // BP-ALL-010 code compliance summary; contributions to the MFC/TI summary sheets.
    if (bpApp) {
      if (c.MFC_NEW_ADD) out.doc('code-zoning-summary-sheet', 'BP-ALL-010', []);
      else if (c.MFC_TI) out.doc('ti-code-summary-sheet', 'BP-ALL-010', []);
      else out.doc('code-compliance-summary', 'BP-ALL-010', []);
    }

    // BP-ALL-011 / BP-ALL-012 other authorities, private systems.
    out.doc('other-authority-approvals', 'BP-ALL-011', and(c.isBP, or(c.yes('private_sewage'), c.yes('other_authority_approval'))));
    out.doc('private-system-approval', 'BP-ALL-012', and(c.isBP, or(c.yes('private_sewage'), c.yes('private_water'), c.yes('private_storm'))));

    // BP-ALL-015 / BP-ALL-029 alternative solution.
    const alt = and(c.isBP, c.yes('alternative_solution'));
    out.doc('alternative-solution', 'BP-ALL-015', alt, { q: ['Q-AS-1'] });
    out.doc('alternative-solution-completion', 'BP-ALL-029', alt);

    // BP-ALL-016 home warranty, owner-builder authorization or proof of exemption ("BP-SS?" in the
    // matrix → flag for suites; applicant review M8: every route keeps a document).
    const hpa = homeWarrantyRoute(c.A);
    const hpaUnsure: Field[] = hpa === 'unknown' ? [c.A.home_warranty_route !== undefined ? 'home_warranty_route' : 'residential_hpa_applies'] : [];
    out.doc('home-warranty', 'BP-ALL-016', and(c.isBP, hpa !== null, hpaUnsure), c.SS ? { flag: true } : {});

    // BP-ALL-019 hazmat survey and clearance for renovation of a pre-1990 building.
    const hz = and(c.isBP, c.RENO, c.pre1990);
    out.doc('hazmat-survey', 'BP-ALL-019', hz);
    out.doc('hazmat-clearance-letter', 'BP-ALL-019', hz);

    // BP-ALL-026 construction fire safety plan (DEMO side in demolition.ts).
    out.doc('construction-fire-safety-plan', 'BP-ALL-026', bool(bpApp), c.MFC_NEW_ADD ? {} : {
      q: ['Q-FIRE-2'],
      note: c.MFC_TI
        ? "The bylaw asks for a plan for all construction, but the District's checklist for tenant improvements and interior alterations does not list it. Staff will confirm."
        : 'The bylaw asks for a plan for all construction; staff will confirm whether they need one for this project.',
    });

    // BP-ALL-028 hazmat commitment letter (S35).
    out.doc(
      'hazmat-commitment-letter',
      'BP-ALL-028',
      and(c.isBP, c.pre1990, c.work('addition', 'alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'tenant_improvement')),
      { q: ['Q-HAZ-3'] },
    );
  },

  guidance(c: Ctx, out: Out) {
    const bpApp = c.isBP && !c.work('demolition_only');
    out.warn('no-parcel', 'BP-ALL-014', bool(c.P === null && (c.isBP || c.isDEMO)), { severity: 'warning' });
    out.warn('works-and-services-security', 'BP-ALL-013', bool(c.isBP && c.work('new', 'addition')), { severity: 'info' }, { flag: true });

    // BP-ALL-025 / PRE-NEST nesting season.
    const nb = c.P?.nesting_buffer;
    const nest = and(c.isBP || c.isDEMO, c.yes('protected_trees_to_cut'), nb !== false);
    const nestFlag = nb === true ? {} : { flag: true };
    out.warn('nesting-season', 'BP-ALL-025', nest, { severity: 'warning' }, nestFlag);
    out.warn('nesting-season', 'PRE-NEST', nest, { severity: 'warning' }, nestFlag);

    out.next('abatement-after-permit', 'BP-ALL-020', bool(out.hasDoc('hazmat-survey')));
    out.next('site-conditions', 'BP-ALL-021', bool(bpApp));
    out.next('rp-change-notice', 'BP-ALL-022', bool(out.rpIds().length > 0));
    out.next('tree-protection-barriers', 'BP-ALL-023', and(c.isBP || c.isDEMO, c.yes('trees_near_work')));
    out.next('wildfire-interface-protocol', 'BP-ALL-027', and(c.isBP || c.isDEMO, c.wildfireDpa), { q: ['Q-FIRE-5'] });
    out.next('permit-time-limits', 'BP-ALL-030', bool(bpApp), { q: ['Q-GEN-4'] });
  },
};
