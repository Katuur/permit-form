/**
 * Demolition (matrix §10, DEMO-*; RULES-CONTRACT.md §13.4). `demolition` is a
 * separate Demolition Permit (`separateDemo`) or a demolition that goes with a
 * Building Permit (related DEMO permit).
 */
import { and, bool, type Ctx, type Out } from './engine';
import type { RuleModule } from './module';

export const demolition: RuleModule = {
  permits(c: Ctx, out: Out) {
    // DEMO-001 / BP-SFD-031: related demolition permit with a BP.
    const withBP = and(c.isBP, c.demolition);
    out.permit('DEMO', 'DEMO-001', withBP, { role: 'related', department: 'permits_inspections' });
    out.permit('DEMO', 'BP-SFD-031', withBP, { role: 'related', department: 'permits_inspections' });
  },

  documents(c: Ctx, out: Out) {
    const s = c.A.demolition_structure;
    out.doc('demolition-application-form', 'DEMO-001', c.demolition);
    out.doc('housing-form-demolition', 'DEMO-003', and(c.demolition, s === 'sfd' || s === 'duplex'));
    out.doc('housing-form-mf-demolition', 'DEMO-016', and(c.demolition, s === 'multi_family'));
    out.doc('title-search', 'DEMO-004', bool(c.separateDemo));
    out.doc('site-survey', 'DEMO-005', bool(c.separateDemo));
    out.doc('esc-plan', 'DEMO-006', bool(c.separateDemo));
    out.doc('demolition-scope-of-work', 'DEMO-007', bool(c.separateDemo));
    out.doc('construction-fire-safety-plan', 'BP-ALL-026', bool(c.separateDemo), { q: ['Q-FIRE-2'] });
    out.doc('hazmat-survey', 'DEMO-011', and(c.demolition, c.pre1990), { q: ['Q-HAZ-1'] });
  },

  guidance(c: Ctx, out: Out) {
    out.warn('use-demolition-permit', 'DEMO-001', bool(c.isBP && c.work('demolition_only')), { severity: 'stop' });
    out.next('demolition-recycling-report', 'DEMO-012', c.demolition, { q: ['Q-DEMO-1'] });
    out.next('demolition-recycling-report', 'BP-SFD-031', and(c.isBP, c.demolition), { q: ['Q-DEMO-1'] });
    out.next('demolition-capping', 'DEMO-009', c.demolition);
    out.next('demolition-backfill', 'DEMO-013', c.demolition, { q: ['Q-DEMO-2'] });
    out.next('demolition-validity', 'DEMO-015', c.demolition);
    out.next('no-new-footings-before-permit', 'DEMO-017', bool(c.separateDemo));
  },
};
