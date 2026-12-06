/**
 * Keeps docs/RULES-CONTRACT.md, src/rules/contract.ts and
 * research/requirements-matrix.md in step. It does not test rule behaviour
 * (the rules are not implemented yet).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DISCIPLINES,
  DOCUMENT_IDS,
  FEE_IDS,
  FEE_ESTIMATE_LABEL,
  NEXT_STEP_IDS,
  PERMIT_IDS,
  PREREQUISITE_IDS,
  WARNING_IDS,
  buildPackage,
  checkCompleteness,
  evaluate,
  findDocument,
  hasPdfSignature,
  outputsForRow,
  validateUpload,
  type Evaluation,
} from '../../src/rules/contract';

const root = join(__dirname, '..', '..');
const matrix = readFileSync(join(root, 'research/requirements-matrix.md'), 'utf8');
const contract = readFileSync(join(root, 'docs/RULES-CONTRACT.md'), 'utf8');

function section(text: string, startHeading: string, endHeading: string): string {
  const a = text.indexOf(startHeading);
  const b = text.indexOf(endHeading, a + startHeading.length);
  if (a < 0 || b < 0) throw new Error(`section ${startHeading} not found`);
  return text.slice(a, b);
}

/** First cell of each table row, when it looks like an id. */
function firstCells(text: string, re: RegExp, backticked = false): string[] {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    const m = /^\|\s*([^|]+?)\s*\|/.exec(line);
    if (!m) continue;
    const raw = m[1] ?? '';
    if (backticked && !/^`[^`]+`$/.test(raw)) continue;
    const cell = raw.replace(/`/g, '').replace(/\*/g, '').trim();
    if (re.test(cell)) out.push(cell);
  }
  return out;
}

const ROW_ID = /^(BP|DEMO|EL|MECH|SPR|GAS|PRE|F)-[A-Z0-9-]+$/;
const matrixRows = firstCells(matrix.slice(0, matrix.indexOf('## Comparison with the prototype')), ROW_ID);
const coverage = section(contract, '## 13. Row coverage table', '## 14. Excluded rows');
const excludedSection = section(contract, '## 14. Excluded rows', '## 15. Notes');

describe('row coverage table (§13)', () => {
  const covered = firstCells(coverage, ROW_ID);

  it('the matrix has the expected number of rows', () => {
    expect(matrixRows.length).toBe(293);
    expect(new Set(matrixRows).size).toBe(matrixRows.length);
  });

  it('lists every matrix row exactly once', () => {
    const dupes = covered.filter((id, i) => covered.indexOf(id) !== i);
    expect(dupes).toEqual([]);
    expect([...covered].sort()).toEqual([...matrixRows].sort());
  });

  it('excluded rows in §13 are exactly the rows explained in §14', () => {
    const excludedIn13 = coverage
      .split('\n')
      .filter((l) => /^\|\s*[A-Z]/.test(l) && /\|\s*excluded/.test(l))
      .map((l) => (/^\|\s*([^|]+?)\s*\|/.exec(l)?.[1] ?? '').trim());
    const in14 = firstCells(excludedSection, ROW_ID);
    expect([...excludedIn13].sort()).toEqual([...in14].sort());
  });

  it('every UNSUPPORTED matrix row is excluded', () => {
    const unsupported = matrix
      .split('\n')
      .filter((l) => /\|\s*\*\*UNSUPPORTED\*\*/.test(l) && /^\|\s*[A-Z]/.test(l))
      .map((l) => (/^\|\s*([^|]+?)\s*\|/.exec(l)?.[1] ?? '').trim())
      .filter((id) => ROW_ID.test(id));
    const in14 = new Set(firstCells(excludedSection, ROW_ID));
    expect(unsupported.length).toBeGreaterThan(0);
    for (const id of unsupported) expect(in14.has(id), id).toBe(true);
  });

  it('every output referenced in §13 is a known id', () => {
    const docIds = new Set<string>([...DOCUMENT_IDS, ...DISCIPLINES.map((d) => `rp:${d}`), 'rp:*']);
    const refs = (prefix: string) => [...coverage.matchAll(new RegExp(`${prefix}:\`([A-Za-z0-9:*_/-]+)\``, 'g'))].map((m) => m[1] ?? '');
    expect(refs('doc').length).toBeGreaterThan(100);
    expect(refs('warn').length).toBeGreaterThan(20);
    for (const d of refs('doc')) expect(docIds.has(d), `doc:${d}`).toBe(true);
    for (const p of refs('pre')) expect((PREREQUISITE_IDS as readonly string[]).includes(p), `pre:${p}`).toBe(true);
    for (const f of refs('fee')) {
      const ids = f.split('/');
      for (const id of ids) expect((FEE_IDS as readonly string[]).includes(id), `fee:${id}`).toBe(true);
    }
    for (const w of refs('warn')) expect((WARNING_IDS as readonly string[]).includes(w), `warn:${w}`).toBe(true);
    for (const n of refs('next')) expect((NEXT_STEP_IDS as readonly string[]).includes(n), `next:${n}`).toBe(true);
    for (const p of refs('permit')) expect((PERMIT_IDS as readonly string[]).includes(p), `permit:${p}`).toBe(true);
  });

  it('every Q-* id cited in the contract is an open question in the matrix', () => {
    const matrixQs = new Set([...section(matrix, '## Open questions for District staff', '## Documents Jac must download').matchAll(/\*\*(Q-[A-Z]+-\d+)\*\*/g)].map((m) => m[1]));
    const cited = new Set([...contract.matchAll(/\bQ-[A-Z]+-\d+\b/g)].map((m) => m[0]));
    for (const q of cited) expect(matrixQs.has(q), q).toBe(true);
  });
});

describe('id catalogues match the document', () => {
  it('§4 document table = DOCUMENT_IDS + rp:<discipline>', () => {
    const docs = firstCells(section(contract, '## 4. Documents', '### 4.1'), /^[a-z0-9:<>-]+$/, true);
    const expected = [...DOCUMENT_IDS, 'rp:<discipline>'];
    expect([...docs].sort()).toEqual([...expected].sort());
  });

  it('§5 prerequisite table = PREREQUISITE_IDS', () => {
    const pres = firstCells(section(contract, '## 5. Prerequisite approvals', '## 6. Fees'), /^PRE-[A-Z-]+$/);
    expect([...pres].sort()).toEqual([...PREREQUISITE_IDS].sort());
  });

  it('§6 fee tables = FEE_IDS', () => {
    const fees = new Set(firstCells(section(contract, '## 6. Fees', '## 7. Departments'), /^F-[A-Z0-9:-]+$/));
    // F-DEP-1/2/3/4/8 appear in the selection table's "Line" column, not the first column.
    for (const m of section(contract, '### 6.2', '### 6.3').matchAll(/`(F-DEP-\d+)`/g)) fees.add(m[1] ?? '');
    expect([...fees].sort()).toEqual([...FEE_IDS].sort());
  });

  it('§8 warnings = WARNING_IDS and §9 next steps = NEXT_STEP_IDS', () => {
    const w = firstCells(section(contract, '## 8. Warnings', '## 9. Next steps'), /^[a-z0-9-]+$/, true);
    const n = firstCells(section(contract, '## 9. Next steps', '## 10. Follow-up questions'), /^[a-z0-9-]+$/, true);
    expect([...w].sort()).toEqual([...WARNING_IDS].sort());
    expect([...n].sort()).toEqual([...NEXT_STEP_IDS].sort());
  });

  it('the fee label constant is quoted verbatim in the document', () => {
    expect(contract).toContain(FEE_ESTIMATE_LABEL);
  });
});

describe('contract stubs', () => {
  it('rule functions are not implemented yet', async () => {
    expect(() => evaluate(null, {})).toThrow(/not implemented/);
    expect(() => validateUpload({ name: 'a.pdf', type: 'application/pdf', size: 1 }, 'site-plan')).toThrow(/not implemented/);
    expect(() => hasPdfSignature(new Uint8Array())).toThrow(/not implemented/);
    await expect(buildPackage({ parcel: null, answers: {}, uploads: [] })).rejects.toThrow(/not implemented/);
  });

  it('helpers work on a hand-made evaluation', () => {
    const t = { staffToConfirm: false, questionIds: [], unsureAnswers: [], sourceRefs: ['S01'] };
    const ev: Evaluation = {
      permits: [{ ...t, id: 'BP', name: 'Building permit', why: 'x', role: 'primary', issuer: 'district', department: 'permits_inspections', rowIds: ['BP-ALL-001'] }],
      documents: [{ ...t, id: 'site-plan', name: 'Site plan', why: 'x', when: 'application', permit: 'BP', department: 'permits_inspections', rowIds: ['BP-SFD-003', 'BP-RW-003'] }],
      prerequisites: [],
      departments: [],
      questions: [{ field: 'variance', prompt: 'x', rowIds: ['BP-ALL-009'], answered: false }],
      fees: [],
      feeSummary: { application: 0, issuance: 0, deposits: 0, separatePermits: 0, unpriced: 0, label: FEE_ESTIMATE_LABEL },
      warnings: [],
      nextSteps: [],
      meta: { dataAsOf: null, feeSchedule: '', disclaimer: '' },
    };
    expect(outputsForRow(ev, 'BP-RW-003')).toEqual([{ kind: 'document', id: 'site-plan' }]);
    expect(outputsForRow(ev, 'BP-ALL-009')).toEqual([{ kind: 'question', id: 'variance' }]);
    expect(outputsForRow(ev, 'BP-ALL-001')).toEqual([{ kind: 'permit', id: 'BP' }]);
    expect(outputsForRow(ev, 'EL-001')).toEqual([]);
    expect(findDocument(ev, 'site-plan')?.rowIds).toContain('BP-SFD-003');
    expect(() => checkCompleteness(ev, [])).toThrow(/not implemented/);
  });
});
