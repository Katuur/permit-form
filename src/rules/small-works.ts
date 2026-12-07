/**
 * Accessory buildings (matrix §6, BP-ACC-*), retaining walls (§7, BP-RW-*),
 * pools (§8, BP-POOL-*), solar (§9, BP-SOL-*) and other building permits
 * (§13, BP-OTH-*). RULES-CONTRACT.md §13.3 and §13.6.
 */
import { and, bool, type Ctx, type Out } from './engine';
import type { RuleModule } from './module';

export const smallWorks: RuleModule = {
  permits(c: Ctx, out: Out) {
    // BP-POOL-004 pool plumbing; BP-SOL-002 / -003 solar trade permits.
    out.permit('MECH', 'BP-POOL-004', bool(c.POOL), { role: 'related', department: 'permits_inspections' });
    out.permit('EL', 'BP-SOL-002', bool(c.SOLAR && (c.A.solar_type === 'pv' || c.A.solar_type === 'both')), {
      role: 'related',
      department: 'permits_inspections',
    });
    out.permit('MECH', 'BP-SOL-003', and(c.SOLAR, c.yes('solar_hot_water'), c.yes('solar_plumbing_altered')), {
      role: 'related',
      department: 'permits_inspections',
    });
  },

  documents(c: Ctx, out: Out) {
    out.doc('site-survey', 'BP-ACC-003', and(c.ACC, c.yes('protected_trees_to_cut')));
    out.doc('site-plan', 'BP-RW-003', bool(c.RW));
    // Applicant review M9: a deck or pool on a house lot. BP-SFD-003 (site plan "must show ... decks") and
    // BP-SFD-004/006 (plans, cross sections) apply to house work (BP-SFD-ALT); whether a deck or pool counts
    // as house work is not clear (§16 item 14), so the stricter reading is applied and flagged.
    const deckPool = c.isBP && c.work('deck', 'pool_new', 'pool_repair');
    const dpNote = { flag: true, note: 'A deck or pool is not named in the District drawing list for house work. Staff will confirm the drawings they need.' };
    out.doc('site-plan', 'BP-SFD-003', bool(deckPool), dpNote);
    out.doc('cross-sections', 'BP-SFD-006', bool(deckPool), dpNote);
    out.doc('floor-roof-plans', 'BP-SFD-004', bool(c.isBP && c.work('deck')), dpNote);
    out.doc('pool-rp-opinion', 'BP-POOL-002', bool(c.POOL));
    out.doc('solar-drawings', 'BP-SOL-004', bool(c.SOLAR));
    out.doc('solar-electrical-drawings', 'BP-SOL-002', bool(c.SOLAR && (c.A.solar_type === 'pv' || c.A.solar_type === 'both')));
    out.doc('solar-plumbing-drawings', 'BP-SOL-003', and(c.SOLAR, c.yes('solar_hot_water'), c.yes('solar_plumbing_altered')));
    out.doc('building-move-package', 'BP-OTH-001', bool(c.isBP && c.work('building_move')));
    out.doc('temporary-building-package', 'BP-OTH-002', bool(c.isBP && c.work('temporary_building')));
  },

  guidance(c: Ctx, out: Out) {
    // BP-ACC-001: kept for work == accessory_structure too (CONTRACT-ISSUES #12: same S05 s.4.3(b) exemption).
    const accArea = c.num('accessory_floor_area_m2');
    out.warn('accessory-no-permit', 'BP-ACC-001',
      bool(c.isBP && (c.type('accessory') || c.work('accessory_structure')) && accArea !== null && accArea < 10), { severity: 'stop' });
    const h = c.num('retaining_wall_exposed_height_m');
    out.warn('retaining-wall-no-permit', 'BP-RW-001', bool(c.RW && h !== null && h <= 1.2 && c.no('retaining_wall_steep_or_tiered')), { severity: 'stop' });
    out.warn('pool-fence', 'BP-POOL-003', bool(c.POOL), { severity: 'info' });
    out.warn('pool-decommission', 'BP-POOL-008', bool(c.isBP && c.work('pool_decommission')), { severity: 'warning' }, { q: ['Q-POOL-1'] });
    out.warn('solar-sequencing', 'BP-SOL-005', bool(c.work('solar') && (c.isBP || c.isEL || c.isMECH)), { severity: 'info' });
    out.warn('fuel-fired-permit', 'BP-OTH-003', c.yes('fuel_fired_or_chimney'), { severity: 'warning' }, { q: ['Q-GAS-1'] });
    out.next('vch-pool-approval', 'BP-POOL-006', bool(c.POOL && c.MFC));
  },
};
