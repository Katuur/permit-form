/**
 * Checks against what the District records say about the property
 * (src/rules/derive.ts; docs/reviews/workflow-audit.md C1, C3, C5, M2, M3,
 * M12, M17). The form pre-fills record values and lets the applicant change
 * them; nothing is blocked on the records alone. Where an answer contradicts
 * the records, a warning flagged for staff says so, so the package carries it.
 * Only impossible building type × work pairs stop the application (M3).
 */
import type { RowId } from './contract';
import { allowedDemolitionStructures, homeownerNeedsStaff, propertyState, recordType, workConflictsWithState, workNeedsStaff, workTypeConflict, zoneMismatch } from './derive';
import { and, bool, type Ctx, type Out } from './engine';
import type { RuleModule } from './module';
import { INTERIOR_WORK } from './questions';

export const records: RuleModule = {
  guidance(c: Ctx, out: Out) {
    const { A, D } = c;
    const flagged = { flag: true };

    // M17: NOT ZONED (possibly reserve land; another authority may issue permits).
    out.warn('not-zoned-jurisdiction', 'BP-ALL-014', bool(c.permit !== undefined && D.notZoned), { severity: 'warning' }, flagged);

    // C1, C6, M5: the applicant changed a value the records give.
    const typeRow: RowId = c.isEL ? 'EL-001' : c.isMECH || c.isSPR ? 'MECH-001' : 'BP-ALL-001';
    const recType = recordType(D);
    const typeDiffers =
      (c.isBP || c.isTrade) && recType !== null && A.building_type !== undefined && A.building_type !== recType && !c.work('new') &&
      // An accessory building or a coach house on a house lot is the work, not a different building.
      !(recType === 'sfd' && (A.building_type === 'accessory' || A.building_type === 'coach_house'));
    const existingDiffers = c.permit !== undefined && A.existing_building !== undefined && D.existing !== null && A.existing_building !== D.existing;
    const s = A.demolition_structure;
    const minor = s === 'garage_carport' || s === 'accessory' || s === 'retaining_wall' || s === 'other';
    const structureDiffers =
      c.isDEMO && s !== undefined &&
      // A principal building on a lot the records show as vacant, or another building than the record's
      // (an outbuilding, garage, retaining wall or "other" structure is often demolished on any lot).
      (!allowedDemolitionStructures(c.existing).includes(s) ||
        (D.demolitionStructureHint !== null && (D.confidence === 'high' || D.confidence === 'medium') && s !== D.demolitionStructureHint && !minor));
    out.warn('building-differs-from-records', c.isDEMO ? 'DEMO-001' : typeRow, bool(typeDiffers || existingDiffers || structureDiffers), { severity: 'warning' }, flagged);

    // C3: work the records say is unusual for the property (hidden in the form, reachable through
    // "My project isn't listed"), or offered with a staff note (◐ in Table C).
    const state = propertyState(D, A.existing_building, A.building_type);
    const w = A.work;
    out.warn('work-conflicts-with-parcel', 'BP-ALL-001',
      bool(c.isBP && w !== undefined && w !== 'demolition_only' && (workConflictsWithState(w, state) || workNeedsStaff(w, state))), { severity: 'warning' }, flagged);

    // M2: new building of a type the zone does not normally allow.
    out.warn('zone-mismatch', 'BP-ALL-001', bool(c.isBP && zoneMismatch(w, A.building_type, D)), { severity: 'warning' }, flagged);

    // M3: impossible pairs.
    out.warn('work-type-mismatch', 'BP-ALL-001', bool(c.isBP && workTypeConflict(w, A.building_type)), { severity: 'stop' });

    // M12: interior-only work skipped the site questions; staff confirm (stricter reading is to ask them).
    // PRE-ENV is cited only when the applicant said so: for "Alteration: interior only" (interior_only
    // implied, M10) the NE13 exemption for interior renovations already settles PRE-ENV.
    out.warn('interior-only-work', 'PRE-ENV',
      bool(c.isBP && c.work(...INTERIOR_WORK) && A.interior_only === 'yes'), { severity: 'info' }, flagged);
    out.warn('interior-only-work', 'BP-ALL-023',
      bool(c.isBP && c.work(...INTERIOR_WORK) && c.interiorOnly === 'yes'), { severity: 'info' }, flagged);

    // C5: homeowner permit on a duplex, coach house or bare-land strata lot: staff confirm.
    out.warn('homeowner-permit-check', c.isEL ? 'EL-007' : 'MECH-006',
      and(c.homeowner, homeownerNeedsStaff(A.building_type, D.strataKind)), { severity: 'warning' }, flagged);
  },
};
