/**
 * Prerequisite approvals (matrix "Prerequisite approvals", RULES-CONTRACT §5,
 * §6.4, §13.7), including exemption logic.
 */
import { describe, it } from 'vitest';
import {
  MF_NEW3, P, PFORESHORE, PHERITAGE, PWILDFIRE, SFD_ADD, SFD_INT, SFD_NEW, parcel,
  asks, expectEv, hasDoc, hasFee, hasNext, hasPre, hasWarn, noFee, noNext, noPre, noWarn, notAsks, silent,
} from './helpers';
import type { Answers } from '../../src/rules/contract';

const sfd = (a: Answers): Answers => ({ permit: 'BP', building_type: 'sfd', construction_value: 100_000, ...a });

describe('PRE-WF wildfire hazard DP (covenant exemption)', () => {
  it('[+PRE-WF] new SFD in the wildfire DPA, covenant not answered: Q-DP-2 + Q-DP-9, covenant unsure, $2,770', () =>
    expectEv(PWILDFIRE, SFD_NEW,
      hasPre('PRE-WF', { status: 'required', gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: { q: ['Q-DP-2', 'Q-DP-9'], unsure: ['wildfire_covenant'] }, rows: ['PRE-WF', 'BP-ALL-007'] }),
      hasFee('F-PRE-WF', { amount: 2770, kind: 'fee', payable: 'separatePermit', rows: ['PRE-WF'] }),
      asks('wildfire_covenant', { rows: ['PRE-WF'], answered: false })));
  it('[+PRE-WF] covenant "no": still flagged Q-DP-2 only', () =>
    expectEv(PWILDFIRE, { ...SFD_NEW, wildfire_covenant: 'no' }, hasPre('PRE-WF', { flag: { q: ['Q-DP-2'], unsure: [] } })));
  it('[+PRE-WF] covenant "unknown": Q-DP-2 + Q-DP-9', () =>
    expectEv(PWILDFIRE, { ...SFD_NEW, wildfire_covenant: 'unknown' }, hasPre('PRE-WF', { flag: { q: ['Q-DP-2', 'Q-DP-9'], unsure: ['wildfire_covenant'] } })));
  it('[-PRE-WF] s.219 wildfire covenant on title: exempt', () =>
    expectEv(PWILDFIRE, { ...SFD_NEW, wildfire_covenant: 'yes' }, noPre('PRE-WF'), noFee('F-PRE-WF'), silent('PRE-WF')));
  it('[-PRE-WF] addition in the wildfire DPA (additions not listed)', () =>
    expectEv(PWILDFIRE, SFD_ADD, noPre('PRE-WF'), notAsks('wildfire_covenant')));
  it('[-PRE-WF] new accessory building (no habitable dwelling)', () =>
    expectEv(PWILDFIRE, { permit: 'BP', building_type: 'accessory', work: 'new' }, noPre('PRE-WF')));
  it('[-PRE-WF] new SFD outside the DPA', () => expectEv(P, SFD_NEW, noPre('PRE-WF')));
  it('[+PRE-WF] new multi-family and new coach house in the DPA', () => {
    expectEv(PWILDFIRE, MF_NEW3, hasPre('PRE-WF'));
    expectEv(PWILDFIRE, { permit: 'BP', building_type: 'coach_house', work: 'new', storeys: 2 }, hasPre('PRE-WF'));
  });
  it('[+PRE-WF] new commercial building with dwelling units counts as a dwelling', () =>
    expectEv(PWILDFIRE, { permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3, new_dwelling_units: 4 }, hasPre('PRE-WF')));
  it('[-PRE-WF] new commercial building without dwellings', () =>
    expectEv(PWILDFIRE, { permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3 }, noPre('PRE-WF')));
  it('[+PRE-WF] no parcel, applicant says wildfire DPA', () => expectEv(null, { ...SFD_NEW, wildfire_dpa: 'yes' }, hasPre('PRE-WF')));
  it('[+PRE-WF] no parcel, wildfire DPA "unknown": wildfire_dpa unsure', () =>
    expectEv(null, { ...SFD_NEW, wildfire_dpa: 'unknown', wildfire_covenant: 'no' }, hasPre('PRE-WF', { flag: { qIncl: ['Q-DP-2'], unsure: ['wildfire_dpa'] } })));
  it('[-PRE-WF] no parcel, wildfire DPA "no"', () => expectEv(null, { ...SFD_NEW, wildfire_dpa: 'no' }, noPre('PRE-WF')));
  it('[+PRE-WF] already obtained: status obtained, no fee line', () =>
    expectEv(PWILDFIRE, { ...SFD_NEW, approvals_in_hand: ['PRE-WF'] }, hasPre('PRE-WF', { status: 'obtained' }), noFee('F-PRE-WF'), asks('approvals_in_hand')));
});

describe('PRE-FS foreshore DP (15 m test)', () => {
  it('[+PRE-FS] new SFD: firm, $2,770', () =>
    expectEv(PFORESHORE, SFD_NEW, hasPre('PRE-FS', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: false, rows: ['PRE-FS', 'BP-ALL-007'] }),
      hasFee('F-PRE-FS', { amount: 2770, payable: 'separatePermit' }), asks('within_15m_natural_boundary_ocean', { rows: ['PRE-FS'] })));
  it('[+PRE-FS] addition more than 15 m from the ocean: Q-DP-7, $2,770', () =>
    expectEv(PFORESHORE, { ...SFD_ADD, within_15m_natural_boundary_ocean: 'no' }, hasPre('PRE-FS', { flag: { q: ['Q-DP-7'], unsure: [] } }), hasFee('F-PRE-FS', { amount: 2770 })));
  it('[+PRE-FS] exterior alteration within 15 m: Q-DP-7, $890', () =>
    expectEv(PFORESHORE, sfd({ work: 'alteration_exterior', within_15m_natural_boundary_ocean: 'yes' }), hasPre('PRE-FS', { flag: { q: ['Q-DP-7'], unsure: [] } }), hasFee('F-PRE-FS', { amount: 890 })));
  it('[-PRE-FS] exterior alteration beyond 15 m: exempt', () =>
    expectEv(PFORESHORE, sfd({ work: 'alteration_exterior', within_15m_natural_boundary_ocean: 'no' }), noPre('PRE-FS'), noFee('F-PRE-FS')));
  it('[-PRE-FS] interior renovation, no site work', () => expectEv(PFORESHORE, { ...SFD_INT, within_15m_natural_boundary_ocean: 'yes' }, noPre('PRE-FS')));
  it('[+PRE-FS] pool within 15 m: firm, $890', () =>
    expectEv(PFORESHORE, sfd({ work: 'pool_new', within_15m_natural_boundary_ocean: 'yes' }), hasPre('PRE-FS', { flag: false }), hasFee('F-PRE-FS', { amount: 890 })));
  it('[-PRE-FS] pool beyond 15 m', () => expectEv(PFORESHORE, sfd({ work: 'pool_new', within_15m_natural_boundary_ocean: 'no' }), noPre('PRE-FS')));
  it('[+PRE-FS] tree cutting within 15 m (land branch only): $330 + 120 × 2 = $570; tree permit replaced', () =>
    expectEv(PFORESHORE, { ...SFD_INT, within_15m_natural_boundary_ocean: 'yes', protected_trees_to_cut: 'yes', protected_trees_count: 3 },
      hasPre('PRE-FS', { flag: false, rows: ['BP-ALL-024'] }), hasFee('F-PRE-FS', { amount: 570 }), noPre('PRE-TREE'), noFee('F-PRE-TREE')));
  it('[+PRE-FS] excavation within 15 m on an interior job: $890', () =>
    expectEv(PFORESHORE, { ...SFD_INT, within_15m_natural_boundary_ocean: 'yes', excavation: 'yes' }, hasPre('PRE-FS'), hasFee('F-PRE-FS', { amount: 890 })));
  it('[-PRE-FS] not in the foreshore DPA', () => expectEv(P, SFD_NEW, noPre('PRE-FS'), notAsks('within_15m_natural_boundary_ocean')));
});

describe('PRE-ENV watercourse DP', () => {
  it('[+PRE-ENV] addition within 15 m of top of bank: Q-DP-8 (NE13 unknown), $2,770', () =>
    expectEv(P, { ...SFD_ADD, within_15m_top_of_bank: 'yes' },
      hasPre('PRE-ENV', { gate: 'beforeIssuance', blocks: ['BP'], department: 'environment', flag: { q: ['Q-DP-8'], unsure: [] }, rows: ['PRE-ENV', 'BP-ALL-007'] }),
      hasFee('F-PRE-ENV', { amount: 2770, payable: 'separatePermit' })));
  it('[+PRE-ENV] exterior alteration: $890', () => expectEv(P, sfd({ work: 'alteration_exterior', within_15m_top_of_bank: 'yes' }), hasFee('F-PRE-ENV', { amount: 890 })));
  it('[+PRE-ENV] creek on site, distance not answered: flagged with within_15m_top_of_bank', () =>
    expectEv(P, { ...SFD_ADD, creek_on_site: 'yes' }, hasPre('PRE-ENV', { flag: { qIncl: ['Q-DP-8'], unsureIncl: ['within_15m_top_of_bank'] } })));
  it('[+PRE-ENV] parcel known to be in NE13: firm', () =>
    expectEv(parcel({ dpa_codes: ['NE13'] }), { ...SFD_ADD, within_15m_top_of_bank: 'yes' }, hasPre('PRE-ENV', { flag: false })));
  it('[-PRE-ENV] parcel known not to be in NE13', () =>
    expectEv(parcel({ dpa_codes: ['BF-B11'] }), { ...SFD_ADD, within_15m_top_of_bank: 'yes' }, noPre('PRE-ENV')));
  it('[-PRE-ENV] creek on site but more than 15 m away', () =>
    expectEv(P, { ...SFD_ADD, creek_on_site: 'yes', within_15m_top_of_bank: 'no' }, noPre('PRE-ENV'), noFee('F-PRE-ENV')));
  it('[-PRE-ENV] interior renovation within 15 m (exempt)', () => expectEv(P, { ...SFD_INT, within_15m_top_of_bank: 'yes' }, noPre('PRE-ENV'), silent('PRE-ENV')));
  it('[+PRE-ENV] protected trees within the EDP area: no separate tree permit, BP-ALL-024 on PRE-ENV', () =>
    expectEv(P, { ...SFD_ADD, within_15m_top_of_bank: 'yes', protected_trees_to_cut: 'yes' }, noPre('PRE-TREE'), hasPre('PRE-ENV', { rows: ['BP-ALL-024'] })));
});

describe('PRE-CREEK Creeks Bylaw', () => {
  it('[+PRE-CREEK] creek on site within 15 m: before work, no permit blocked, Q-DP-5; fee max(103, 1% of 100,000 = 1,000) = 1,000', () =>
    expectEv(P, { ...SFD_ADD, construction_value: 100_000, creek_on_site: 'yes', within_15m_top_of_bank: 'yes' },
      hasPre('PRE-CREEK', { gate: 'beforeWork', blocks: [], department: 'land_development', flag: { q: ['Q-DP-5'], unsure: [] }, rows: ['PRE-CREEK'] }),
      hasFee('F-PRE-CREEK', { amount: 1000, payable: 'separatePermit', flag: { qIncl: ['Q-DP-5'] } })));
  it('[+PRE-CREEK] small job V = 5,000: max(103, 50) = 103', () =>
    expectEv(P, { ...SFD_ADD, construction_value: 5000, creek_on_site: 'yes', within_15m_top_of_bank: 'yes' }, hasFee('F-PRE-CREEK', { amount: 103 })));
  it('[+PRE-CREEK] no value entered: unpriced', () =>
    expectEv(P, { permit: 'BP', building_type: 'sfd', work: 'addition', creek_on_site: 'yes', within_15m_top_of_bank: 'yes' }, hasFee('F-PRE-CREEK', { amount: null })));
  it('[-PRE-CREEK] creek more than 15 m away; no creek', () => {
    expectEv(P, { ...SFD_ADD, creek_on_site: 'yes', within_15m_top_of_bank: 'no' }, noPre('PRE-CREEK'));
    expectEv(P, { ...SFD_ADD, creek_on_site: 'no', within_15m_top_of_bank: 'yes' }, noPre('PRE-CREEK'), noFee('F-PRE-CREEK'));
  });
});

describe('PRE-DUP duplex DP', () => {
  it('[+PRE-DUP] new duplex, DPA unknown: Q-DP-8, $4,460', () =>
    expectEv(P, { ...SFD_NEW, building_type: 'duplex' },
      hasPre('PRE-DUP', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: { q: ['Q-DP-8'], unsure: [] }, rows: ['PRE-DUP', 'BP-ALL-007'] }),
      hasFee('F-PRE-DUP', { amount: 4460 })));
  it('[+PRE-DUP] new duplex on a mapped BF-B11 parcel: firm', () =>
    expectEv(parcel({ dpa_codes: ['BF-B11'] }), { ...SFD_NEW, building_type: 'duplex' }, hasPre('PRE-DUP', { flag: false })));
  it('[-PRE-DUP] new duplex on a parcel known to be outside BF-B11', () =>
    expectEv(parcel({ dpa_codes: [] }), { ...SFD_NEW, building_type: 'duplex' }, noPre('PRE-DUP')));
  it('[-PRE-DUP] new SFD; duplex addition', () => {
    expectEv(P, SFD_NEW, noPre('PRE-DUP'));
    expectEv(P, { ...SFD_ADD, building_type: 'duplex' }, noPre('PRE-DUP'), silent('PRE-DUP'));
  });
});

describe('PRE-FC form and character DP', () => {
  const mfNew = (units?: number): Answers => ({ permit: 'BP', building_type: 'multi_family', work: 'new', code_part: 3, construction_value: 5_000_000, form_character_dpa: 'yes', ...(units === undefined ? {} : { new_dwelling_units: units }) });
  it('[+PRE-FC] new MF, applicant says FC DPA: Q-DP-8; units absent → $8,815', () =>
    expectEv(P, mfNew(), hasPre('PRE-FC', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: { q: ['Q-DP-8'], unsure: [] }, rows: ['PRE-FC', 'BP-ALL-007'] }),
      hasFee('F-PRE-FC', { amount: 8815 }), asks('form_character_dpa', { rows: ['PRE-FC'] })));
  it('[+PRE-FC] unit tiers: 3 → 8,815; 4 → 14,095; 20 → 14,095; 21 → 23,215', () => {
    expectEv(P, mfNew(3), hasFee('F-PRE-FC', { amount: 8815 }));
    expectEv(P, mfNew(4), hasFee('F-PRE-FC', { amount: 14_095 }));
    expectEv(P, mfNew(20), hasFee('F-PRE-FC', { amount: 14_095 }));
    expectEv(P, mfNew(21), hasFee('F-PRE-FC', { amount: 23_215 }));
  });
  it('[+PRE-FC] new commercial: $8,815 regardless of units', () =>
    expectEv(P, { permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3, form_character_dpa: 'yes', new_dwelling_units: 30 }, hasFee('F-PRE-FC', { amount: 8815 })));
  it('[+PRE-FC] MF addition: flagged (small-change exemption), $3,845', () =>
    expectEv(P, { ...mfNew(), work: 'addition' }, hasPre('PRE-FC', { flag: true }), hasFee('F-PRE-FC', { amount: 3845, flag: true })));
  it('[+PRE-FC] parcel known to be in BF-C3 (Ambleside Village): firm, question not asked', () =>
    expectEv(parcel({ dpa_codes: ['BF-C3'] }), { permit: 'BP', building_type: 'commercial', work: 'new', code_part: 3 }, hasPre('PRE-FC', { flag: false }), notAsks('form_character_dpa')));
  it('[-PRE-FC] parcel codes known, none is a FC code (answer ignored)', () =>
    expectEv(parcel({ dpa_codes: ['NE13'] }), mfNew(), noPre('PRE-FC')));
  it('[-PRE-FC] new SFD with FC answer "yes"', () => expectEv(P, { ...SFD_NEW, form_character_dpa: 'yes' }, noPre('PRE-FC')));
  it('[-PRE-FC] MF interior alteration', () => expectEv(P, { ...mfNew(), work: 'alteration_interior' }, noPre('PRE-FC'), noFee('F-PRE-FC')));
});

describe('PRE-HER-REG heritage register (BP branch)', () => {
  it('[+PRE-HER-REG] heritage house, exterior alteration: Q-HER-1, blocks BP, no fee line', () =>
    expectEv(PHERITAGE, sfd({ work: 'alteration_exterior' }),
      hasPre('PRE-HER-REG', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: { q: ['Q-HER-1'], unsure: [] }, rows: ['PRE-HER-REG'], notRows: ['BP-ALL-007'] })));
  it('[+PRE-HER-REG] heritage house moved', () => expectEv(PHERITAGE, sfd({ work: 'building_move' }), hasPre('PRE-HER-REG')));
  it('[-PRE-HER-REG] heritage house, interior alteration', () => expectEv(PHERITAGE, sfd({ work: 'alteration_interior' }), noPre('PRE-HER-REG')));
  it('[-PRE-HER-REG] non-heritage house, exterior alteration', () => expectEv(P, sfd({ work: 'alteration_exterior' }), noPre('PRE-HER-REG')));
});

describe('PRE-HER-LC Lower Caulfeild HAP', () => {
  const caulfeild = parcel({ neighbourhood: 'Caulfeild', zone: 'RS3' });
  it('[+PRE-HER-LC] applicant says Lower Caulfeild HCA, new house: Q-HER-1; fee $4,690 (Q-HER-2)', () =>
    expectEv(caulfeild, { ...SFD_NEW, in_lower_caulfeild_hca: 'yes' },
      hasPre('PRE-HER-LC', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: { q: ['Q-HER-1'], unsure: [] }, rows: ['PRE-HER-LC', 'BP-ALL-007'] }),
      hasFee('F-PRE-HER-LC', { amount: 4690, flag: { qIncl: ['Q-HER-2'] } }),
      asks('in_lower_caulfeild_hca', { rows: ['PRE-HER-LC'] })));
  it('[+PRE-HER-LC] parcel flagged lower_caulfeild_hca, exterior alteration: firm, $1,280', () =>
    expectEv(parcel({ heritage_status: 'lower_caulfeild_hca', neighbourhood: 'Caulfeild' }), sfd({ work: 'alteration_exterior' }),
      hasPre('PRE-HER-LC', { flag: false }), hasFee('F-PRE-HER-LC', { amount: 1280 }), notAsks('in_lower_caulfeild_hca')));
  it('[+PRE-HER-LC] parcel flagged, addition: flagged (< 10% exemption), no Q', () =>
    expectEv(parcel({ heritage_status: 'lower_caulfeild_hca' }), SFD_ADD, hasPre('PRE-HER-LC', { flag: { q: [] } })));
  it('[+PRE-HER-LC] retaining wall in the HCA', () => expectEv(parcel({ heritage_status: 'lower_caulfeild_hca' }), sfd({ work: 'retaining_wall' }), hasPre('PRE-HER-LC')));
  it('[-PRE-HER-LC] demolition in the HCA is exempt', () =>
    expectEv(parcel({ heritage_status: 'lower_caulfeild_hca' }), sfd({ work: 'demolition_only' }), noPre('PRE-HER-LC')));
  it('[-PRE-HER-LC] interior work in the HCA is exempt', () => expectEv(caulfeild, { ...SFD_INT, in_lower_caulfeild_hca: 'yes' }, noPre('PRE-HER-LC')));
  it('[-PRE-HER-LC] not in the HCA', () => expectEv(caulfeild, { ...SFD_NEW, in_lower_caulfeild_hca: 'no' }, noPre('PRE-HER-LC'), noFee('F-PRE-HER-LC')));
  it('in_lower_caulfeild_hca is asked only in Caulfeild or with no parcel', () => {
    expectEv(P, SFD_NEW, notAsks('in_lower_caulfeild_hca'));
    expectEv(null, SFD_NEW, asks('in_lower_caulfeild_hca'));
  });
});

describe('PRE-DVP / PRE-BOV variances', () => {
  it('[+PRE-DVP] DVP: firm; fee $5,640 flagged (minor DVP is cheaper)', () =>
    expectEv(P, { ...SFD_ADD, variance: 'dvp' },
      hasPre('PRE-DVP', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', flag: false, rows: ['PRE-DVP'] }),
      hasFee('F-PRE-DVP', { amount: 5640, payable: 'separatePermit', flag: true }), asks('variance', { rows: ['PRE-DVP'] })));
  it('[-PRE-DVP] [-PRE-BOV] variance absent is treated as none', () =>
    expectEv(P, SFD_ADD, noPre('PRE-DVP'), noPre('PRE-BOV'), noFee('F-PRE-DVP'), noFee('F-PRE-BOV')));
  it('[+PRE-BOV] BOV: flagged (medium), $880', () =>
    expectEv(P, { ...SFD_ADD, variance: 'bov' }, hasPre('PRE-BOV', { department: 'planning', flag: { q: [], unsure: [] } }), hasFee('F-PRE-BOV', { amount: 880 })));
  it('[-PRE-BOV] DVP only', () => expectEv(P, { ...SFD_ADD, variance: 'dvp' }, noPre('PRE-BOV')));
});

describe('PRE-TREE tree permit', () => {
  it('[+PRE-TREE] 3 protected trees: $330 + 120 × 2 = $570 permit, deposit min(10,000, 3 × 1,000) = $3,000', () =>
    expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'yes', protected_trees_count: 3 },
      hasPre('PRE-TREE', { gate: 'beforeWork', blocks: [], department: 'environment', flag: false }),
      hasFee('F-PRE-TREE', { amount: 570, kind: 'fee', payable: 'separatePermit', flag: false, rows: ['PRE-TREE'] }),
      hasFee('F-DEP-7', { amount: 3000, kind: 'deposit', rows: ['F-DEP-7', 'PRE-TREE'] }),
      asks('protected_trees_count', { rows: ['PRE-TREE'] })));
  it('[+PRE-TREE] 12 trees: deposit capped at $10,000; permit 330 + 120 × 11 = $1,650', () =>
    expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'yes', protected_trees_count: 12 }, hasFee('F-DEP-7', { amount: 10_000 }), hasFee('F-PRE-TREE', { amount: 1650 })));
  it('[+PRE-TREE] count not given: permit $330 flagged with protected_trees_count; deposit unpriced', () =>
    expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'yes' },
      hasFee('F-PRE-TREE', { amount: 330, flag: { unsure: ['protected_trees_count'] } }), hasFee('F-DEP-7', { amount: null })));
  it('[-PRE-TREE] no trees', () => expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'no' }, noPre('PRE-TREE'), noFee('F-PRE-TREE'), noFee('F-DEP-7'), notAsks('protected_trees_count')));
});

describe('PRE-SOIL soil permit (exemption: shown on BP drawings; minor works ≤ 1.2 m)', () => {
  const soil = (a: Answers): Answers => ({ ...SFD_ADD, soil_removal_or_deposit: 'yes', ...a });
  it('[+PRE-SOIL] not shown on drawings, 1.3 m: permit before work, $1,125, $10,000 deposit', () =>
    expectEv(P, soil({ soil_shown_on_bp_drawings: 'no', soil_max_depth_m: 1.3 }),
      hasPre('PRE-SOIL', { gate: 'beforeWork', blocks: [], department: 'planning', flag: false, rows: ['PRE-SOIL'] }),
      hasFee('F-PRE-SOIL', { amount: 1125, payable: 'separatePermit' }),
      hasFee('F-DEP-9', { amount: 10_000, kind: 'deposit', rows: ['F-DEP-9', 'PRE-SOIL'] }),
      noWarn('soil-minor-works'),
      asks('soil_shown_on_bp_drawings', { rows: ['PRE-SOIL'] }), asks('soil_max_depth_m')));
  it('[-PRE-SOIL] exactly 1.2 m: minor works; info warning (flagged)', () =>
    expectEv(P, soil({ soil_shown_on_bp_drawings: 'no', soil_max_depth_m: 1.2 }),
      noPre('PRE-SOIL'), noFee('F-PRE-SOIL'), noFee('F-DEP-9'), hasWarn('soil-minor-works', { severity: 'info', flag: true, rows: ['PRE-SOIL'] })));
  it('[-PRE-SOIL] shown on the BP drawings: exempt, no warning', () =>
    expectEv(P, soil({ soil_shown_on_bp_drawings: 'yes', soil_max_depth_m: 3 }), noPre('PRE-SOIL'), noWarn('soil-minor-works'), silent('PRE-SOIL')));
  it('[+PRE-SOIL] depth not entered: flagged with soil_max_depth_m', () =>
    expectEv(P, soil({ soil_shown_on_bp_drawings: 'no' }), hasPre('PRE-SOIL', { flag: { q: [], unsure: ['soil_max_depth_m'] } })));
  it('[+PRE-SOIL] shown-on-drawings "unknown": flagged with that field', () =>
    expectEv(P, soil({ soil_shown_on_bp_drawings: 'unknown', soil_max_depth_m: 2 }), hasPre('PRE-SOIL', { flag: { q: [], unsure: ['soil_shown_on_bp_drawings'] } })));
  it('[+PRE-SOIL] shown-on-drawings not answered: flagged with that field', () =>
    expectEv(P, soil({ soil_max_depth_m: 2 }), hasPre('PRE-SOIL', { flag: { unsureIncl: ['soil_shown_on_bp_drawings'] } })));
  it('[-PRE-SOIL] no soil work', () => expectEv(P, { ...SFD_ADD, soil_removal_or_deposit: 'no', soil_max_depth_m: 3 }, noPre('PRE-SOIL'), notAsks('soil_max_depth_m')));
  it('soil question not asked for interior work', () => expectEv(P, SFD_INT, notAsks('soil_removal_or_deposit')));
});

// PRE-ROCK is a next step, not a prerequisite (matrix PRE-ROCK notes: "Because the permit needs an issued BP,
// it follows the BP; show it as a 'next step'"). See CONTRACT-ISSUES.md, Resolution #5.
describe('PRE-ROCK blasting / rock breaking', () => {
  it('[+PRE-ROCK] blasting for a pool on an RS lot: $1,125, $10,000 deposit, volume limits info', () =>
    expectEv(P, sfd({ work: 'pool_new', rock_removal: 'blasting', rock_volume_m3: 50 }),
      hasNext('rock-removal-permit', { when: 'afterIssuance', flag: false, rows: ['PRE-ROCK'] }),
      hasFee('F-PRE-ROCK', { amount: 1125 }), hasFee('F-DEP-9', { amount: 10_000, rows: ['PRE-ROCK'] }),
      hasWarn('rock-removal-limits', { severity: 'info', rows: ['PRE-ROCK'] }), asks('rock_volume_m3')));
  it('[+PRE-ROCK] rock breaking: $565', () => expectEv(P, sfd({ work: 'addition', rock_removal: 'rock_breaking' }), hasFee('F-PRE-ROCK', { amount: 565 })));
  it('[+PRE-ROCK] new house on an RS lot: no volume-limit warning', () =>
    expectEv(P, { ...SFD_NEW, rock_removal: 'blasting' }, hasNext('rock-removal-permit'), noWarn('rock-removal-limits')));
  it('[+PRE-ROCK] commercial zone: no volume-limit warning', () =>
    expectEv(parcel({ zone: 'C1' }), { permit: 'BP', building_type: 'commercial', work: 'addition', code_part: 3, rock_removal: 'blasting' }, hasNext('rock-removal-permit'), noWarn('rock-removal-limits')));
  it('[+PRE-ROCK] [+PRE-SOIL] soil and rock: one F-DEP-9 line citing both', () =>
    expectEv(P, { ...SFD_ADD, rock_removal: 'blasting', soil_removal_or_deposit: 'yes', soil_shown_on_bp_drawings: 'no', soil_max_depth_m: 2 },
      hasFee('F-DEP-9', { amount: 10_000, rows: ['PRE-SOIL', 'PRE-ROCK'] })));
  it('[-PRE-ROCK] no rock removal', () =>
    expectEv(P, sfd({ work: 'pool_new', rock_removal: 'none' }), noNext('rock-removal-permit'), noFee('F-PRE-ROCK'), noFee('F-DEP-9'), noWarn('rock-removal-limits'), notAsks('rock_volume_m3')));
});

describe('PRE-UL Upper Lands / Cypress Village / NE5', () => {
  it('[+PRE-UL] parcel in UL8: DP before issuance, no fee line', () =>
    expectEv(parcel({ dpa_codes: ['UL8'] }), SFD_NEW, hasPre('PRE-UL', { gate: 'beforeIssuance', blocks: ['BP'], department: 'planning', rows: ['PRE-UL', 'BP-ALL-007'] }),
      hasDoc('planning-approvals', { rows: ['BP-ALL-008'] })));
  it('[+PRE-UL] parcel in NE5', () => expectEv(parcel({ dpa_codes: ['NE5'] }), SFD_ADD, hasPre('PRE-UL')));
  it('[-PRE-UL] dpa_codes unknown (today\'s data): never fires', () => expectEv(P, SFD_NEW, noPre('PRE-UL'), silent('PRE-UL')));
  it('[-PRE-UL] dpa_codes known, none relevant', () => expectEv(parcel({ dpa_codes: ['NE13'] }), SFD_NEW, noPre('PRE-UL')));
});

describe('PRE-NEST nesting buffer', () => {
  it('[+PRE-NEST] tree cutting on a parcel with an unknown nesting buffer', () =>
    expectEv(P, { ...SFD_ADD, protected_trees_to_cut: 'yes' }, hasWarn('nesting-season', { rows: ['PRE-NEST'] })));
  it('[-PRE-NEST] no tree cutting', () => expectEv(P, SFD_ADD, noWarn('nesting-season'), silent('PRE-NEST')));
});
