/**
 * Registered Professional documents (`rp:<discipline>`), Schedule A and
 * Schedules C (RULES-CONTRACT.md §4.2). Runs after the area modules so it can
 * count the `rp:*` documents.
 */
import type { Discipline, DocumentId, RowId } from './contract';
import { and, bool, or, type Ctx, type Hit, type Out } from './engine';
import type { RuleModule } from './module';

const S32_DISCIPLINES: Discipline[] = [
  'architectural', 'structural', 'mechanical', 'plumbing', 'fire_suppression', 'electrical', 'geotechnical', 'landscaping',
];

const rp = (d: Discipline): DocumentId => `rp:${d}`;

export const registeredProfessionals: RuleModule = {
  documents(c: Ctx, out: Out) {
    const baseRow: RowId = c.MFC_FORM ? 'BP-MFC-007' : 'BP-SFD-011';
    const addArea = c.num('addition_area_m2');
    const altArea = c.num('alteration_area_m2');
    const units = c.num('new_dwelling_units');

    // Declared Registered Professionals.
    if (c.isBP) {
      for (const d of new Set(c.A.registered_professionals ?? [])) {
        out.doc(rp(d), baseRow, []);
        out.doc(rp(d), 'BP-TI-010', bool(c.MFC_TI));
        out.doc(rp(d), 'BP-ACC-005', bool(c.ACC));
        out.doc(rp(d), 'BP-POOL-005', bool(c.POOL));
      }
    }

    // Structural.
    const sfd008: Hit = and(c.isBP, c.SFDTYPE, c.cp9, c.work('new') || (addArea !== null && addArea > 55));
    const rw002: Hit = and(c.RW, or((c.num('retaining_wall_exposed_height_m') ?? 0) > 1.2, c.yes('retaining_wall_steep_or_tiered')));
    out.doc(rp('structural'), 'BP-SFD-007', and(c.isBP, c.SFDTYPE, or(c.work('new'), c.yes('structural_change'))));
    out.doc(rp('structural'), 'BP-SFD-008', sfd008);
    out.doc(rp('structural'), 'BP-ALT-004', and(c.SFD_ALT, c.yes('structural_change')));
    out.doc(rp('structural'), 'BP-ALT-005', bool(c.SFD_ALT && addArea !== null && addArea > 55));
    out.doc(rp('structural'), 'BP-RW-002', rw002);
    out.doc(rp('structural'), 'BP-SOL-004', bool(c.SOLAR));

    // Geotechnical (BP-ACC-002: not for accessory buildings).
    out.doc(rp('geotechnical'), 'BP-SFD-009',
      and(c.isBP, !c.type('accessory'), or(and(c.work('new'), c.cp9), c.yes('excavation_exceeds_1to1_to_property_line'))));

    // Building envelope: BP-SFD-012 branches (alteration-area branch Q-SFD-5), BP-SFD-013, BP-ALT-006.
    const env = rp('building_envelope');
    // Applicant review M1: the row's "Applies to" is BP-SFD, BP-CH, BP-MF, BP-COM and BP-SFD-ALT, not
    // BP-TI, so a tenant improvement is left out. For an interior alteration or interior-only repair of a
    // Part 3 multi-family or commercial building the row may or may not apply (it reads `code_part == 3`
    // only): kept, flagged for staff with the reason. Needs a chosen work (no list before the work is known).
    const p3Interior = c.MFC && (c.work('alteration_interior') || (c.work('repair') && c.interiorOnly === 'yes'));
    // Applicant walkthrough 2, P2-1 (§16 item 35): the interior of one strata unit, with the work all inside
    // (implied by "Alteration: interior only", or said for a repair), does not touch the building envelope the
    // row is about, so no envelope professional. Other Part 3 interior work stays flagged as above.
    const unitInteriorOnly = c.D.strataKind === 'unit' && p3Interior;
    out.doc(env, 'BP-SFD-012', and(c.isBP, c.MFC, c.cp3, c.A.work !== undefined && !c.TI, !unitInteriorOnly),
      p3Interior ? { flag: true, note: 'The work is inside the building and does not change its outside walls, roof or windows. Staff will confirm whether a building envelope professional is needed.' } : {});
    out.doc(env, 'BP-SFD-012', bool(c.SFD_SCOPE && c.work('new')));
    out.doc(env, 'BP-SFD-012', bool(c.SFD_SCOPE && addArea !== null && addArea > 46));
    out.doc(env, 'BP-SFD-012', bool(c.SFD_SCOPE && altArea !== null && altArea > 46), { q: ['Q-SFD-5'] });
    out.doc(env, 'BP-SFD-012', bool(c.isBP && units !== null && units > 1));
    out.doc(env, 'BP-SFD-012', and(c.isBP, c.yes('envelope_nonprescriptive')));
    out.doc(env, 'BP-SFD-013', and(c.isBP, c.cp9, c.yes('no_roof_overhangs')));
    out.doc(env, 'BP-ALT-006', bool(c.SFD_ALT && addArea !== null && addArea > 46));
    out.doc(env, 'BP-ALT-006', bool(c.SFD_ALT && altArea !== null && altArea > 46), { q: ['Q-SFD-5'] });
    out.doc(env, 'BP-ALT-006', and(c.SFD_ALT, c.yes('envelope_nonprescriptive')));

    // Civil / stormwater (BP-SFD-017; addition Q-LD-1).
    out.doc(rp('civil_stormwater'), 'BP-SFD-017', bool(c.isBP && c.type('sfd', 'duplex') && c.work('new', 'addition')),
      c.work('addition') ? { q: ['Q-LD-1'] } : {});

    // BP-MFC-024: every S32 discipline for a new Part 3 building.
    for (const d of S32_DISCIPLINES) out.doc(rp(d), 'BP-MFC-024', and(c.MFC_NEW_ADD, c.cp3));

    // Architectural: BP-MFC-006, BP-TI-008.
    // Workflow audit M13: for the interior of one residential strata unit the rows (written for MFC/TI scopes)
    // are applied as written (stricter reading) and flagged for staff to confirm an architect is needed.
    // Applicant walkthrough 2, P2-1 (§16 item 35): the rows are about the building's common exits and fire
    // separations (S05 s.9.3(b),(d)), so for one unit the form asks whether the work changes them
    // (`unit_affects_fire_separations`): 'no' = no architect; 'yes' = firm; 'unknown' or unanswered = flagged.
    const oneUnit = c.D.strataKind === 'unit' && c.work('alteration_interior', 'repair');
    const unitAnswer = c.A.unit_affects_fire_separations;
    const unitGate: Hit = !oneUnit ? [] : unitAnswer === 'no' ? null : unitAnswer === 'unknown' ? ['unit_affects_fire_separations'] : [];
    const unitInterior = oneUnit && unitAnswer !== 'yes'
      ? { flag: true, note: 'The work is inside one strata unit. Staff will confirm whether a registered architect is needed for it.' }
      : {};
    const workChosen = c.A.work !== undefined;
    out.doc(rp('architectural'), 'BP-MFC-006', and(c.isBP, c.MFC, workChosen, or(c.cp3, c.yes('common_egress_firewalls')), unitGate), unitInterior);
    out.doc(rp('architectural'), 'BP-TI-008', and(c.MFC_TI, or(c.cp3, c.yes('common_egress_firewalls')), unitGate), unitInterior);

    // SPR-002: fire suppression on a sprinkler permit.
    const heads = c.num('sprinkler_heads_new_or_relocated');
    out.doc(rp('fire_suppression'), 'SPR-002', and(c.isSPR, or(c.yes('new_sprinkler_system'), heads !== null && heads > 20)));

    // Context: the insurance declaration row on every rp:* of a BP.
    const rps = out.rpIds();
    if (c.isBP) for (const id of rps) out.docs.context(id, baseRow);

    // Schedule A (S43: solar only with two or more Schedule B). Applicant review M1: when every
    // Registered Professional is itself "staff to confirm", so is the Schedule A that coordinates them.
    if (c.isBP && rps.length > 0 && !(c.SOLAR && rps.length < 2)) {
      const allRpFlagged = rps.every((id) => (out.docs.get(id)?.contribs ?? []).every((x) => x.flag));
      const sa = allRpFlagged ? { flag: true, note: 'Schedule A names the coordinating Registered Professional. It is needed only if staff confirm the Registered Professionals above.' } : {};
      const before = out.docRows('schedule-a').length;
      out.doc('schedule-a', 'BP-SFD-008', sfd008, sa);
      out.doc('schedule-a', 'BP-RW-002', rw002, sa);
      out.doc('schedule-a', 'BP-MFC-003', and(c.MFC, c.cp3), sa);
      out.doc('schedule-a', 'BP-SOL-004', bool(c.SOLAR), sa);
      if (out.docRows('schedule-a').length === before) out.doc('schedule-a', baseRow, [], { flag: true, ...(allRpFlagged ? { note: sa.note } : {}) });
    }

    // Schedules C (matrix "Applies to": Part 9 BP; never on a trade permit).
    out.doc('schedules-c', 'BP-SFD-035', bool(c.isBP && rps.length > 0 && c.codePart === 9));
  },
};
