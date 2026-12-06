/**
 * Fee estimates (matrix "Fees", F-*; RULES-CONTRACT.md §6). Fees and Charges
 * Bylaw 5383, 2026 schedule. Runs after every requirement module, because
 * several lines follow emitted documents and prerequisites.
 *
 * Each line has one contribution: its fee row, flagged per the "Staff" column
 * of §6. Requirement rows listed with a line are context rows (CONTRACT-ISSUES
 * #8): they show which requirement the fee follows but do not change its flag.
 */
import type { FeeId, FeeItem, FeeSummary, PrerequisiteId, RowId } from './contract';
import { FEE_ESTIMATE_LABEL } from './constants';
import { contribution, trace, type Branch, type Ctx, type Field, type Out } from './engine';
import { foreshoreBranches, rockRemoval } from './prerequisites';

const round2 = (x: number): number => Math.sign(x) * (Math.round(Math.abs(x) * 100) / 100) + 0;
const ceilK = (x: number) => Math.ceil(Math.max(0, x) / 1000);
const ceilH = (x: number) => Math.ceil(Math.max(0, x) / 100);
const clamp = (lo: number, hi: number, x: number) => Math.min(hi, Math.max(lo, x));

/** F-BP-1 building permit fee F(V). */
export function buildingPermitFee(V: number): number {
  if (V < 5_001) return 150;
  if (V < 250_001) return 150 + 14.7 * ceilK(V - 5_001);
  if (V < 500_001) return 3_751.5 + 14.0 * ceilK(V - 250_001);
  if (V < 750_001) return 7_251.5 + 12.75 * ceilK(V - 500_001);
  return 10_439 + 11.6 * ceilK(V - 750_001);
}

/** F-EL-1 electrical permit fee E(v). */
export function electricalFee(v: number): number {
  if (v < 1_001) return 150;
  if (v < 10_001) return 150 + 8.5 * ceilH(v - 1_000);
  if (v < 50_001) return 915 + 3.8 * ceilH(v - 10_000);
  if (v < 100_001) return 2_435 + 3.25 * ceilH(v - 50_000);
  if (v < 250_001) return 4_060 + 2.4 * ceilH(v - 100_000);
  return 7_660 + 1.85 * ceilH(v - 250_000);
}

const NO_V = 'Construction value not entered';

interface LineSpec {
  amount: number | null;
  reason?: string;
  kind?: FeeItem['kind'];
  payable: FeeItem['payable'];
  inputs?: FeeItem['inputs'];
  /** Fee row first, then requirement rows (context). */
  rows: RowId[];
  flag?: Branch;
  unsure?: Field[];
  index?: number;
}

class Fees {
  readonly lines: FeeItem[] = [];
  add(id: FeeId, s: LineSpec): void {
    const [feeRow, ...ctxRows] = s.rows;
    const t = trace([contribution(feeRow ?? id, s.unsure ?? [], s.flag ?? {})], ctxRows);
    const amount = s.amount === null ? null : round2(s.amount);
    this.lines.push({
      id,
      ...(s.index !== undefined ? { index: s.index } : {}),
      name: FEE_NAMES[id],
      kind: s.kind ?? 'fee',
      payable: s.payable,
      inputs: s.inputs ?? {},
      amount,
      reason: amount === null ? (s.reason ?? 'Cannot be estimated from the answers given') : null,
      estimate: true,
      ...t,
    });
  }
  has(id: FeeId): boolean {
    return this.lines.some((l) => l.id === id);
  }
}

export function computeFees(c: Ctx, out: Out): FeeItem[] {
  const f = new Fees();
  const { A, V } = c;
  const bpApp = c.isBP && !c.work('demolition_only');
  const Fv = V === null ? null : buildingPermitFee(V);

  // ---------------- §6.1 building permit
  if (c.isBP && !c.work('solar', 'demolition_only')) {
    f.add('F-BP-1', { amount: Fv, reason: NO_V, payable: 'issuance', inputs: { V }, rows: ['F-BP-1', 'BP-ALL-005'] });
  }
  if (c.SOLAR) f.add('F-BP-R1', { amount: 150, payable: 'issuance', inputs: {}, rows: ['F-BP-R1', 'BP-SOL-001'], flag: { q: ['Q-SOL-1'] } });
  if (bpApp) {
    const Fb = c.SOLAR ? 150 : Fv;
    f.add('F-BP-2', {
      amount: Fb === null ? null : Math.max(150, 0.5 * Fb),
      reason: NO_V,
      payable: 'application',
      inputs: { V },
      rows: ['F-BP-2', 'BP-ALL-001'],
      flag: { q: ['Q-FEE-1'] },
    });
  }
  const wpr = c.yes('water_penetration_repair');
  if (c.isBP && c.type('multi_family') && c.work('repair') && wpr) {
    f.add('F-BP-R2', {
      amount: Fv === null ? null : -0.9 * Fv,
      reason: NO_V,
      kind: 'reduction',
      payable: 'issuance',
      inputs: { V },
      rows: ['F-BP-R2'],
      flag: { q: ['Q-FEE-3'] },
      unsure: wpr,
    });
  }
  const rps = out.rpIds();
  if (c.isBP && rps.length > 0 && A.energy_path !== 'passive_house') {
    const cp = out.hasDoc('cp-application');
    const rows: RowId[] = ['F-BP-R3'];
    if (c.codePart === 3) rows.push('BP-MFC-016');
    if (cp) rows.push('BP-MFC-008');
    f.add('F-BP-R3', {
      amount: null,
      reason: 'Applies only if a Registered Professional certifies Code compliance; not deducted in this estimate',
      kind: 'reduction',
      payable: 'issuance',
      inputs: { rate: 0.05, max: cp ? 10_000 : c.codePart === 3 ? 500 : 250 },
      rows,
      flag: { q: ['Q-FEE-2'] },
    });
  }
  if (c.isBP && A.energy_path === 'passive_house') {
    f.add('F-BP-R4', {
      amount: null,
      reason: "Requires a Passive House certifier's design-stage letter",
      kind: 'reduction',
      payable: 'issuance',
      inputs: { rate: 0.1 },
      rows: ['F-BP-R4', 'BP-SFD-015'],
    });
  }

  // F-LD-1: land development review fees, collected at BP application only (matrix F-LD-1; CONTRACT-ISSUES #3).
  const major = c.majorProject;
  const ldInputs = { V, new_dwelling_units: c.num('new_dwelling_units'), major };
  if (c.isBP && out.hasDoc('tmp')) {
    f.add('F-LD-1:TMP', { amount: major ? 1_130 : 565, payable: 'application', inputs: ldInputs, rows: ['F-LD-1', 'BP-SFD-022'], flag: { q: ['Q-FEE-6'] } });
  }
  if (c.isBP && out.hasDoc('esc-plan')) {
    f.add('F-LD-1:ESC', {
      amount: major ? 1_130 : 565,
      payable: 'application',
      inputs: ldInputs,
      rows: ['F-LD-1', 'BP-SFD-021'],
      flag: { q: ['Q-FEE-6', 'Q-FEE-7'] },
    });
  }
  if (c.isBP && out.hasDoc('swmp')) {
    f.add('F-LD-1:SWMP', { amount: c.type('sfd', 'duplex') ? 565 : 1_130, payable: 'application', inputs: {}, rows: ['F-LD-1', 'BP-SFD-017'] });
  }
  if (c.isBP && out.hasDoc('works-services-agreement')) {
    f.add('F-LD-1:WS', {
      amount: null,
      reason: 'Depends on the utility security amount',
      payable: 'application',
      inputs: {},
      rows: ['F-LD-1', 'BP-MFC-045'],
      flag: { flag: true },
    });
  }
  if (out.hasDoc('alternative-solution')) f.add('F-MISC-1', { amount: 585, payable: 'application', rows: ['F-MISC-1', 'BP-ALL-015'] });
  if (A.permit !== undefined) f.add('F-MISC-5', { amount: 96, payable: 'application', rows: ['F-MISC-5'], flag: { q: ['Q-FEE-8'] } });
  if (c.isBP && c.MFC && !c.work('demolition_only')) {
    f.add('F-FIRE', { amount: V === null ? null : Math.max(150, 0.0011 * V), reason: NO_V, payable: 'issuance', inputs: { V }, rows: ['F-FIRE', 'BP-MFC-013'] });
  }

  // ---------------- §6.2 deposits
  if (bpApp) {
    const dep = (id: FeeId, lo: number, hi: number, rows: RowId[], flag: Branch = {}) =>
      f.add(id, {
        amount: V === null ? null : clamp(lo, hi, 0.0075 * V),
        reason: NO_V,
        kind: 'deposit',
        payable: 'issuance',
        inputs: { V },
        rows: [id, ...rows, 'BP-ALL-017'],
        flag,
      });
    if (c.work('temporary_building')) {
      f.add('F-DEP-8', {
        amount: V === null ? null : 0.1 * V,
        reason: NO_V,
        kind: 'deposit',
        payable: 'issuance',
        inputs: { V },
        rows: ['F-DEP-8', 'BP-OTH-002', 'BP-ALL-017'],
      });
    } else if (c.work('tenant_improvement')) dep('F-DEP-4', 500, 1_000, ['BP-TI-003']);
    else if (c.MFC && c.work('new', 'addition')) dep('F-DEP-1', 5_000, 20_000, ['BP-MFC-012']);
    else if (c.MFC) dep('F-DEP-2', 2_500, 20_000, [], c.type('multi_family') ? { q: ['Q-FEE-4'] } : {});
    else if (c.type('accessory') || c.work('accessory_structure')) dep('F-DEP-3', 500, 2_500, ['BP-ACC-004']);
    else if (c.work('garage_carport', 'deck', 'retaining_wall', 'solar', 'power_pole', 'building_move')) {
      const rows: RowId[] = c.work('garage_carport', 'deck') ? ['BP-ACC-004'] : c.work('retaining_wall') ? ['BP-RW-005'] : [];
      dep('F-DEP-2', 2_500, 20_000, rows, { q: ['Q-FEE-4'] });
    } else if (c.SFDTYPE) {
      const rows: RowId[] = ['BP-SFD-030'];
      if (c.CH) rows.push('BP-CH-006');
      if (c.POOL) rows.push('BP-POOL-007');
      dep('F-DEP-2', 2_500, 20_000, rows);
    } else dep('F-DEP-2', 2_500, 20_000, [], { flag: true });
  }
  if (c.separateDemo) {
    f.add('F-DEP-5', { amount: 25_000, kind: 'deposit', payable: 'issuance', rows: ['F-DEP-5', 'DEMO-008', 'BP-ALL-017'] });
  }
  const le = out.docs.get('landscape-estimate');
  if (le) {
    const t = trace(le.contribs);
    f.add('F-DEP-6', {
      amount: null,
      reason: 'Equal to the landscape cost estimate',
      kind: 'deposit',
      payable: 'issuance',
      rows: ['F-DEP-6', 'BP-SFD-027'],
      flag: { q: t.questionIds, flag: t.staffToConfirm },
      unsure: t.unsureAnswers,
    });
  }
  // A count of 0 is read as 1: the tree permit and security are for at least one tree (§2.2).
  const rawTrees = c.num('protected_trees_count');
  const treesN = rawTrees === null ? null : Math.max(1, rawTrees);
  if (out.pres.has('PRE-TREE')) {
    f.add('F-DEP-7', {
      amount: treesN === null ? null : Math.min(10_000, 1_000 * treesN),
      reason: 'Number of protected trees not entered',
      kind: 'deposit',
      payable: 'issuance',
      inputs: { n: treesN },
      rows: ['F-DEP-7', 'PRE-TREE'],
    });
  }
  const rock = rockRemoval(c);
  if (out.pres.has('PRE-SOIL') || rock) {
    const rows: RowId[] = ['F-DEP-9'];
    if (out.pres.has('PRE-SOIL')) rows.push('PRE-SOIL');
    if (rock) rows.push('PRE-ROCK');
    f.add('F-DEP-9', { amount: 10_000, kind: 'deposit', payable: 'issuance', rows });
  }
  const dw = c.yes('driveway_change');
  if (c.isBP && dw) f.add('F-DEP-10', { amount: 5_000, kind: 'deposit', payable: 'issuance', rows: ['F-DEP-10'], flag: { flag: true }, unsure: dw });

  // ---------------- §6.3 demolition, electrical, plumbing, sprinkler
  if (out.permits.has('DEMO')) {
    const s = A.demolition_structure;
    if (s === 'accessory' || s === 'garage_carport') {
      f.add('F-DEMO-1', { amount: 150, payable: 'application', inputs: { structure: s }, rows: ['F-DEMO-1', 'DEMO-008'] });
    } else {
      f.add('F-DEMO-2', {
        amount: 2_015,
        payable: 'application',
        inputs: { structure: s ?? null },
        rows: ['F-DEMO-2', 'DEMO-008'],
        unsure: s === undefined ? ['demolition_structure'] : [],
      });
    }
  }
  if (c.isEL) {
    const ev = c.num('electrical_value');
    const v = ev ?? (V === null ? null : 0.04 * V);
    f.add('F-EL-1', {
      amount: v === null ? null : electricalFee(v),
      reason: 'Value of electrical work (or construction value) not entered',
      payable: 'application',
      inputs: { v, defaulted: ev === null && v !== null },
      rows: ['F-EL-1', 'F-EL-2', 'EL-006'],
    });
    const ts = c.yes('el_temporary_service');
    if (ts) f.add('F-EL-3', { amount: 150, payable: 'application', rows: ['F-EL-3'], unsure: ts });
  }
  if (c.isMECH) {
    const m = A.mech ?? {};
    const n = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
    const fixtures = n(m.fixtures);
    const sfdDup = c.type('sfd', 'duplex');
    const mechLines = (): number => f.lines.filter((l) => /^F-(PL|DR|HW)-/.test(l.id)).length;
    if (fixtures !== null && fixtures >= 1 && fixtures <= 4) f.add('F-PL-1', { amount: 150, payable: 'application', inputs: { fixtures }, rows: ['F-PL-1', 'MECH-001'] });
    if (fixtures !== null && fixtures > 4) {
      f.add('F-PL-2', { amount: 150 + 31 * (fixtures - 4), payable: 'application', inputs: { fixtures }, rows: ['F-PL-2', 'MECH-001'], flag: { q: ['Q-FEE-9'] } });
    }
    const repipe = n(m.repipe_units);
    if (repipe !== null && repipe >= 1) f.add('F-PL-3', { amount: 150 + 31 * repipe, payable: 'application', inputs: { units: repipe }, rows: ['F-PL-3'] });
    if (m.pool_hot_tub) f.add('F-PL-4', { amount: 150, payable: 'application', rows: ['F-PL-4', 'BP-POOL-004'] });
    if (m.drain_tile && sfdDup) f.add('F-DR-1', { amount: 150, payable: 'application', rows: ['F-DR-1', 'MECH-007'] });
    if (m.roof_drainage && sfdDup) f.add('F-DR-2', { amount: 94, payable: 'application', rows: ['F-DR-2', 'MECH-007'] });
    const tile = n(m.drain_tile_m);
    if (!sfdDup && tile !== null && tile > 0) {
      f.add('F-DR-3', { amount: 150 + 31 * Math.ceil(tile / 30), payable: 'application', inputs: { m: tile }, rows: ['F-DR-3', 'MECH-007'] });
    }
    const leaders = n(m.rainwater_leaders);
    if (!sfdDup && leaders !== null && leaders > 0) {
      f.add('F-DR-4', { amount: 150 + 31 * leaders, payable: 'application', inputs: { n: leaders }, rows: ['F-DR-4', 'MECH-007'] });
    }
    (m.utility_services_m ?? []).forEach((len, index) => {
      const L = n(len) ?? 0;
      f.add('F-DR-5', {
        amount: 150 + 31 * Math.ceil(Math.max(0, L - 30) / 30),
        payable: 'application',
        inputs: { m: n(len) },
        rows: ['F-DR-5', 'MECH-007'],
        index,
      });
    });
    const kbtu = n(m.hot_water_input_kbtu);
    if (kbtu !== null && kbtu > 0) {
      f.add('F-HW-1', { amount: 150 + 3.65 * Math.ceil(kbtu), payable: 'application', inputs: { kbtu }, rows: ['F-HW-1', 'MECH-004'] });
    }
    if (mechLines() === 0) {
      f.add('F-PL-1', { amount: null, reason: 'Enter plumbing quantities', payable: 'application', inputs: { fixtures }, rows: ['F-PL-1', 'MECH-001'] });
    }
  }
  if (c.isSPR) {
    const heads = c.num('sprinkler_heads_new_or_relocated');
    f.add('F-SP-1', {
      amount: heads === null ? null : 150 + 3.65 * heads,
      reason: 'Number of sprinkler heads not entered',
      payable: 'application',
      inputs: { heads },
      rows: ['F-SP-1', 'SPR-001'],
    });
    const dev = A.mech?.sprinkler_devices;
    if (typeof dev === 'number' && dev > 0) f.add('F-SP-2', { amount: 30 * dev, payable: 'application', inputs: { n: dev }, rows: ['F-SP-2'] });
  }

  // ---------------- §6.4 prerequisite fees (separate permits)
  const required = (id: PrerequisiteId) => out.pres.has(id) && !(A.approvals_in_hand ?? []).includes(id);
  const pre = (id: FeeId, row: RowId, amount: number | null, extra: Partial<LineSpec> = {}) =>
    f.add(id, { amount, payable: 'separatePermit', rows: [row], ...extra });

  if (required('PRE-WF')) {
    const t = trace(out.pres.get('PRE-WF')?.contribs ?? []);
    pre('F-PRE-WF', 'PRE-WF', 2_770, { flag: { q: t.questionIds, flag: t.staffToConfirm }, unsure: t.unsureAnswers });
  }
  if (required('PRE-FS')) {
    const fs = foreshoreBranches(c);
    const dwellNewAdd = Boolean(fs.dwellNew || fs.dwellAddFar);
    const onlyTrees = !fs.dwellNew && !fs.dwellAddFar && !fs.dwellExt && !fs.struct && !fs.landOther && Boolean(fs.landTrees);
    const amount = dwellNewAdd ? 2_770 : onlyTrees ? 330 + 120 * ((treesN ?? 1) - 1) : 890;
    pre('F-PRE-FS', 'PRE-FS', amount, { flag: { flag: true }, inputs: onlyTrees ? { n: treesN } : {} });
  }
  if (required('PRE-ENV')) pre('F-PRE-ENV', 'PRE-ENV', c.work('new', 'addition') ? 2_770 : 890, { flag: { flag: true } });
  if (required('PRE-CREEK')) {
    pre('F-PRE-CREEK', 'PRE-CREEK', V === null ? null : Math.max(103, 0.01 * V), { reason: NO_V, inputs: { V }, flag: { q: ['Q-DP-5'] } });
  }
  if (required('PRE-CH')) pre('F-PRE-CH', 'PRE-CH', 3_025);
  if (required('PRE-DUP')) pre('F-PRE-DUP', 'PRE-DUP', 4_460);
  if (required('PRE-FC')) {
    if (c.work('new')) {
      const units = c.num('new_dwelling_units');
      const amt = c.type('commercial', 'institutional', 'industrial') || units === null || units <= 3 ? 8_815 : units <= 20 ? 14_095 : 23_215;
      pre('F-PRE-FC', 'PRE-FC', amt, { inputs: { new_dwelling_units: units } });
    } else pre('F-PRE-FC', 'PRE-FC', 3_845, { flag: { flag: true } });
  }
  if (required('PRE-HER-LC')) {
    if (c.work('new')) pre('F-PRE-HER-LC', 'PRE-HER-LC', 4_690, { flag: { q: ['Q-HER-2'] } });
    else pre('F-PRE-HER-LC', 'PRE-HER-LC', 1_280);
  }
  if (required('PRE-DVP')) pre('F-PRE-DVP', 'PRE-DVP', 5_640, { flag: { flag: true } });
  if (required('PRE-BOV')) pre('F-PRE-BOV', 'PRE-BOV', 880);
  if (required('PRE-TREE')) {
    pre('F-PRE-TREE', 'PRE-TREE', 330 + 120 * ((treesN ?? 1) - 1), { inputs: { n: treesN }, unsure: treesN === null ? ['protected_trees_count'] : [] });
  }
  if (required('PRE-SOIL')) pre('F-PRE-SOIL', 'PRE-SOIL', 1_125);
  if (rock) pre('F-PRE-ROCK', 'PRE-ROCK', A.rock_removal === 'blasting' ? 1_125 : 565, { inputs: { type: A.rock_removal ?? null } });

  return f.lines;
}

export function summarize(fees: readonly FeeItem[]): FeeSummary {
  let application = 0;
  let issuance = 0;
  let deposits = 0;
  let separatePermits = 0;
  let unpriced = 0;
  for (const l of fees) {
    if (l.amount === null) {
      unpriced++;
      continue;
    }
    if (l.kind === 'deposit') deposits += l.amount;
    else if (l.payable === 'application') application += l.amount;
    else if (l.payable === 'issuance') issuance += l.amount;
    if (l.payable === 'separatePermit') separatePermits += l.amount;
  }
  return {
    application: round2(application),
    issuance: round2(issuance),
    deposits: round2(deposits),
    separatePermits: round2(separatePermits),
    unpriced,
    label: FEE_ESTIMATE_LABEL,
  };
}

const FEE_NAMES: Record<FeeId, string> = {
  'F-BP-1': 'Building permit fee',
  'F-BP-2': 'Building permit application fee',
  'F-BP-R1': 'Solar-only building permit fee',
  'F-BP-R2': 'Water-penetration repair reduction',
  'F-BP-R3': 'Registered Professional certification reduction',
  'F-BP-R4': 'Passive House reduction',
  'F-LD-1:TMP': 'Traffic Management Plan review fee',
  'F-LD-1:ESC': 'Erosion and Sediment Control review fee',
  'F-LD-1:SWMP': 'Stormwater Management Plan review fee',
  'F-LD-1:WS': 'Works and services review fee',
  'F-MISC-1': 'Alternative solution review fee',
  'F-MISC-5': 'Digital processing fee',
  'F-FIRE': 'Fire & Rescue development review fee',
  'F-DEP-1': 'Damage deposit (new multi-family, commercial or institutional building)',
  'F-DEP-2': 'Damage deposit',
  'F-DEP-3': 'Damage deposit (accessory building)',
  'F-DEP-4': 'Damage deposit (tenant improvement)',
  'F-DEP-5': 'Demolition deposit (no building permit)',
  'F-DEP-6': 'Landscape security',
  'F-DEP-7': 'Replacement tree security',
  'F-DEP-8': 'Temporary building deposit',
  'F-DEP-9': 'Soil, blasting or rock-breaking damage deposit',
  'F-DEP-10': 'Driveway crossing security',
  'F-DEMO-1': 'Demolition permit fee (accessory building)',
  'F-DEMO-2': 'Demolition permit fee',
  'F-EL-1': 'Electrical permit fee',
  'F-EL-3': 'Temporary construction service fee',
  'F-PL-1': 'Plumbing fee (up to 4 fixtures)',
  'F-PL-2': 'Plumbing fee (more than 4 fixtures)',
  'F-PL-3': 'Re-pipe fee',
  'F-PL-4': 'Pool, spa or hot tub plumbing fee',
  'F-DR-1': 'Drain tile fee',
  'F-DR-2': 'Roof drainage fee',
  'F-DR-3': 'Drain tile fee (other buildings)',
  'F-DR-4': 'Roof drainage fee (other buildings)',
  'F-DR-5': 'Utility service fee',
  'F-HW-1': 'Hot water heating fee',
  'F-SP-1': 'Fire sprinkler fee',
  'F-SP-2': 'Standpipe and sprinkler device fee',
  'F-PRE-WF': 'Wildfire Development Permit fee',
  'F-PRE-FS': 'Foreshore Development Permit fee',
  'F-PRE-ENV': 'Environmental Development Permit fee',
  'F-PRE-CREEK': 'Creek and watercourse approval fee',
  'F-PRE-CH': 'Coach House Development Permit fee',
  'F-PRE-DUP': 'Duplex Development Permit fee',
  'F-PRE-FC': 'Form and Character Development Permit fee',
  'F-PRE-HER-LC': 'Heritage Alteration Permit fee',
  'F-PRE-DVP': 'Development Variance Permit fee',
  'F-PRE-BOV': 'Board of Variance fee',
  'F-PRE-TREE': 'Tree permit fee',
  'F-PRE-SOIL': 'Soil Permit fee',
  'F-PRE-ROCK': 'Blasting or Rock-breaking Permit fee',
};
