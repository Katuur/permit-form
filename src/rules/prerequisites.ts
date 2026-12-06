/**
 * Prerequisite approvals (matrix "Prerequisite approvals", PRE-*;
 * RULES-CONTRACT.md §5 and §13.7). Fees for them are in fees.ts.
 *
 * PRE-ROCK is not a prerequisite: the matrix says the Blasting / Rock-breaking
 * Permit needs an issued BP and should be shown as a next step
 * (`rock-removal-permit`), with the RS/RD volume caps of Bylaw 5130 s.6.1.1.
 */
import type { PermitType, PrerequisiteId } from './contract';
import { and, bool, or, type Branch, type Ctx, type Hit, type Out, type PreMeta } from './engine';
import type { RuleModule } from './module';

/** OCP form-and-character DPA codes (FC_CODES, §5). */
export const FC_CODES = [
  'BF-B4', 'BF-B5', 'BF-B7', 'BF-B8', 'BF-B9', 'BF-B10', 'BF-B12', 'BF-B13', 'BF-B14', 'BF-B15', 'BF-C3', 'BF-C5', 'BF-C8',
  'BF-C9', 'BF-C10', 'BF-D1', 'BF-D4', 'MARINE-DRIVE-LAP', 'HORSESHOE-BAY-LAP',
];
const UL_CODES = ['UL8', 'UL9', 'CV1', 'CV2', 'CV3', 'CV4', 'NE5'];
/** Development Permit prerequisites that carry BP-ALL-007 as a context row. */
const DP_IDS: PrerequisiteId[] = ['PRE-WF', 'PRE-FS', 'PRE-ENV', 'PRE-CH', 'PRE-DUP', 'PRE-FC', 'PRE-HER-LC', 'PRE-UL'];

/** Bylaw 5130 s.6.1.1 rock-removal volume caps in RS/RD zones (lots consolidated after 2021: 800 m³, not knowable here). */
export const ROCK_LOT_AREA_BOUNDARY_M2 = 885;
export const ROCK_CAP_SMALL_LOT_M3 = 400;
export const ROCK_CAP_LARGE_LOT_M3 = 600;

/** PRE-FS branches, shared with the F-PRE-FS fee tier. */
export function foreshoreBranches(c: Ctx) {
  const d15 = c.yes('within_15m_natural_boundary_ocean');
  const dwellNew = bool(c.dwellingType && c.work('new'));
  const dwellAddFar = bool(c.dwellingType && c.work('addition'));
  const dwellAddNear = and(c.dwellingType && c.work('addition'), d15);
  const dwellExt = and(c.dwellingType && c.work('alteration_exterior', 'alteration_both', 'repair'), d15);
  const struct = and(
    d15,
    c.work('pool_new', 'pool_repair', 'garage_carport', 'accessory_structure', 'deck', 'retaining_wall', 'building_move', 'temporary_building') ||
      (!c.dwellingType && c.work('new', 'addition', 'alteration_exterior', 'alteration_both')),
  );
  const landTrees = and(d15, c.yes('protected_trees_to_cut'));
  const landOther = and(d15, or(c.yes('excavation'), c.yes('driveway_change'), c.yes('soil_removal_or_deposit')));
  return { dwellNew, dwellAddFar, dwellAddNear, dwellExt, struct, landTrees, landOther };
}

export function rockRemoval(c: Ctx): boolean {
  return c.isBP && (c.A.rock_removal === 'blasting' || c.A.rock_removal === 'rock_breaking');
}

/** The RS/RD volume cap for the parcel, or null when it does not apply or the lot area is unknown. */
export function rockCap(c: Ctx): number | null {
  const zone = c.P?.zone;
  const area = c.P?.lot_area_m2;
  if (!zone || !/^R[SD]/.test(zone) || area === null || area === undefined) return null;
  return area < ROCK_LOT_AREA_BOUNDARY_M2 ? ROCK_CAP_SMALL_LOT_M3 : ROCK_CAP_LARGE_LOT_M3;
}

export const prerequisites: RuleModule = {
  prerequisites(c: Ctx, out: Out) {
    const meta = (gate: PreMeta['gate'], blocks: PermitType[]): PreMeta => ({ gate, blocks });
    const bp = meta('beforeIssuance', ['BP']);

    // PRE-WF: always Q-DP-2; covenant not answered 'yes'/'no' adds Q-DP-9.
    const cov = c.notExempt('wildfire_covenant');
    out.pre('PRE-WF', 'PRE-WF', and(c.isBP, c.wildfireDpa, c.work('new'), c.dwellingType, cov), bp, {
      q: cov && cov.length > 0 ? ['Q-DP-2', 'Q-DP-9'] : ['Q-DP-2'],
    });

    // PRE-FS.
    if (c.isBP) {
      const fs = foreshoreBranches(c);
      const add = (hit: Hit, b: Branch = {}) => out.pre('PRE-FS', 'PRE-FS', and(c.foreshoreDpa, hit), bp, b);
      add(fs.dwellNew);
      add(fs.dwellAddNear);
      add(fs.dwellAddFar, { q: ['Q-DP-7'] });
      add(fs.dwellExt, { q: ['Q-DP-7'] });
      add(fs.struct);
      add(fs.landTrees);
      add(fs.landOther);
    }

    // PRE-ENV (DEMO-014 when demolition): streamside protection; NE13 unknown → Q-DP-8.
    const ne13 = c.dpa('NE13');
    if ((c.isBP || c.isDEMO) && !c.work('alteration_interior') && ne13 !== false) {
      const near: Hit = c.yes('within_15m_top_of_bank');
      const creek: Hit = c.no('within_15m_top_of_bank')
        ? null
        : and(c.yes('creek_on_site'), c.A.within_15m_top_of_bank === undefined ? ['within_15m_top_of_bank'] : []);
      const hit = or(near, creek);
      const blocks: PermitType[] = c.isDEMO ? ['DEMO'] : c.demolition ? ['BP', 'DEMO'] : ['BP'];
      const m = meta(c.isDEMO ? 'beforeApplication' : 'beforeIssuance', blocks);
      const b: Branch = ne13 === 'unknown' ? { q: ['Q-DP-8'] } : {};
      out.pre('PRE-ENV', 'PRE-ENV', hit, m, b);
      if (c.demolition) out.pre('PRE-ENV', 'DEMO-014', and(hit, c.demolition), m, b);
    }

    // PRE-CREEK: always Q-DP-5.
    if (c.isBP || c.isDEMO) {
      const hit = c.no('within_15m_top_of_bank') ? null : c.yes('creek_on_site');
      out.pre('PRE-CREEK', 'PRE-CREEK', hit, meta('beforeWork', []), { q: ['Q-DP-5'] });
    }

    // PRE-CH (BP-CH-002).
    if (c.CH) {
      const storeys = c.num('storeys');
      let hit: Hit = null;
      let b: Branch = {};
      if (c.work('new')) {
        if (storeys === null) {
          hit = ['storeys'];
        } else if (storeys !== 1 || c.variance !== 'none') {
          hit = [];
        } else if (c.A.has_basement === 'yes') {
          hit = [];
        } else if (!c.no('has_basement')) {
          hit = ['has_basement'];
        }
      } else if (c.work('addition', 'alteration_exterior', 'alteration_both')) {
        hit = [];
        b = { flag: true };
      }
      const m = meta('beforeApplication', ['BP']);
      out.pre('PRE-CH', 'PRE-CH', hit, m, b);
      out.pre('PRE-CH', 'BP-CH-002', hit, m, b);
    }

    // PRE-DUP: BF-B11 unknown → Q-DP-8.
    const bfb11 = c.dpa('BF-B11');
    out.pre('PRE-DUP', 'PRE-DUP', bool(c.isBP && c.type('duplex') && c.work('new') && bfb11 !== false), bp,
      bfb11 === 'unknown' ? { q: ['Q-DP-8'] } : {});

    // PRE-FC.
    if (c.isBP && !c.type('sfd', 'coach_house', 'accessory') && c.work('new', 'addition', 'alteration_exterior', 'alteration_both')) {
      const codes = c.P?.dpa_codes;
      const fromParcel = codes !== null && codes !== undefined;
      const fc: Hit = fromParcel ? bool(codes.some((x) => FC_CODES.includes(x))) : c.yes('form_character_dpa');
      const q = fromParcel ? [] : (['Q-DP-8'] as const);
      out.pre('PRE-FC', 'PRE-FC', fc, bp, { q: [...q], flag: !c.work('new') });
    }

    // PRE-HER-REG: demolition branch (DEMO, firm, DEMO-010) and BP branch (Q-HER-1).
    if (c.heritageReg) {
      const demo = c.demolition;
      out.pre('PRE-HER-REG', 'PRE-HER-REG', demo, meta('beforeIssuance', ['DEMO']));
      out.pre('PRE-HER-REG', 'DEMO-010', demo, meta('beforeIssuance', ['DEMO']));
      out.pre('PRE-HER-REG', 'PRE-HER-REG',
        bool(c.isBP && c.work('new', 'addition', 'alteration_exterior', 'alteration_both', 'building_move')), bp, { q: ['Q-HER-1'] });
    }

    // PRE-HER-LC: from the answer (not GIS) → Q-HER-1; additions flagged (< 10% exemption).
    if (c.isBP && c.work('new', 'addition', 'alteration_exterior', 'alteration_both', 'garage_carport', 'accessory_structure', 'deck',
      'retaining_wall', 'pool_new', 'building_move')) {
      const gis = c.P !== null && c.P.heritage_status === 'lower_caulfeild_hca';
      const hit = c.lowerCaulfeild;
      out.pre('PRE-HER-LC', 'PRE-HER-LC', hit, bp, { q: gis ? [] : ['Q-HER-1'], flag: c.work('addition') });
    }

    out.pre('PRE-DVP', 'PRE-DVP', bool(c.isBP && c.variance === 'dvp'), bp);
    out.pre('PRE-BOV', 'PRE-BOV', bool(c.isBP && c.variance === 'bov'), bp, { flag: true });

    // PRE-SOIL: exemptions s.5.1.2 (shown on BP drawings) and s.5.1.4 (≤ 1.2 m).
    const depth = c.num('soil_max_depth_m');
    out.pre('PRE-SOIL', 'PRE-SOIL',
      and(c.isBP, c.yes('soil_removal_or_deposit'), c.notExempt('soil_shown_on_bp_drawings'),
        depth === null ? ['soil_max_depth_m'] : depth <= 1.2 ? null : []),
      meta('beforeWork', []));

    // PRE-UL (never fires while dpa_codes is unknown).
    out.pre('PRE-UL', 'PRE-UL', bool(c.isBP && (c.P?.dpa_codes ?? []).some((x) => UL_CODES.includes(x))), bp);

    // Context rows.
    for (const id of DP_IDS) out.pres.context(id, 'BP-ALL-007');
  },

  /** Runs after prerequisites: PRE-TREE depends on PRE-ENV / PRE-FS. */
  documents(c: Ctx, out: Out) {
    const trees = and(c.isBP || c.isDEMO, c.yes('protected_trees_to_cut'));
    if (!trees) return;
    if (out.pres.has('PRE-ENV') || out.pres.has('PRE-FS')) {
      out.pres.context('PRE-ENV', 'BP-ALL-024');
      out.pres.context('PRE-FS', 'BP-ALL-024');
    } else {
      const m: PreMeta = { gate: 'beforeWork', blocks: [] };
      out.pre('PRE-TREE', 'PRE-TREE', trees, m);
      out.pre('PRE-TREE', 'BP-ALL-024', trees, m);
    }
  },

  guidance(c: Ctx, out: Out) {
    // PRE-ROCK: shown as a next step (the permit follows an issued BP).
    const rock = rockRemoval(c);
    out.next('rock-removal-permit', 'PRE-ROCK', bool(rock));
    const zoneRSRD = /^R[SD]/.test(c.P?.zone ?? '');
    out.warn('rock-removal-limits', 'PRE-ROCK', bool(rock && zoneRSRD && !c.work('new', 'garage_carport')), { severity: 'info' });
    // Volume cap (s.6.1.1): stricter reading (400/600 m³, not the 800 m³ consolidated-lot cap); Q-SOIL-1.
    const cap = rockCap(c);
    const vol = c.num('rock_volume_m3');
    out.warn('rock-volume-cap', 'PRE-ROCK', bool(rock && cap !== null && vol !== null && vol > cap), { severity: 'warning' }, { q: ['Q-SOIL-1'] });

    // PRE-SOIL minor works.
    const depth = c.num('soil_max_depth_m');
    out.warn('soil-minor-works', 'PRE-SOIL',
      and(c.isBP, c.yes('soil_removal_or_deposit'), depth !== null && depth <= 1.2, c.notExempt('soil_shown_on_bp_drawings')),
      { severity: 'info' }, { flag: true });
  },
};
