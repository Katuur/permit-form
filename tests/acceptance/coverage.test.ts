/**
 * Meta-test: every coded row in RULES-CONTRACT.md §13 has at least one
 * acceptance test that asserts it fires (`[+ROW]` in the test name) and one
 * that asserts it does not (`[-ROW]`). Excluded rows (§14) are covered by
 * excluded-and-general.test.ts. This test does not call the rules, so it runs
 * before the engine exists.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from './helpers';

const ROW_ID = /^(BP|DEMO|EL|MECH|SPR|GAS|PRE|F)-[A-Z0-9-]+$/;

function codedRows(): { coded: string[]; excluded: string[] } {
  const contract = readFileSync(join(ROOT, 'docs/RULES-CONTRACT.md'), 'utf8');
  const a = contract.indexOf('## 13. Row coverage table');
  const b = contract.indexOf('## 14. Excluded rows');
  const coded: string[] = [];
  const excluded: string[] = [];
  for (const line of contract.slice(a, b).split('\n')) {
    const m = /^\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|/.exec(line);
    if (!m) continue;
    const id = (m[1] ?? '').replace(/[`*]/g, '').trim();
    if (!ROW_ID.test(id)) continue;
    if (/^excluded/.test((m[2] ?? '').trim())) excluded.push(id);
    else coded.push(id);
  }
  return { coded, excluded };
}

function tags(): { plus: Set<string>; minus: Set<string> } {
  const dir = join(ROOT, 'tests/acceptance');
  const plus = new Set<string>();
  const minus = new Set<string>();
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.test.ts') || f === 'coverage.test.ts') continue;
    const src = readFileSync(join(dir, f), 'utf8');
    for (const m of src.matchAll(/\[([+-])((?:BP|DEMO|EL|MECH|SPR|GAS|PRE|F)-[A-Z0-9-]+?)\]/g)) {
      (m[1] === '+' ? plus : minus).add(m[2] ?? '');
    }
  }
  return { plus, minus };
}

describe('acceptance coverage of §13', () => {
  const { coded, excluded } = codedRows();
  const { plus, minus } = tags();

  it('§13 lists 293 rows, 21 excluded', () => {
    expect(coded.length + excluded.length).toBe(293);
    expect(excluded.length).toBe(21);
  });
  it('every coded row has a trigger test [+ROW]', () => {
    expect(coded.filter((r) => !plus.has(r))).toEqual([]);
  });
  it('every coded row has a non-trigger test [-ROW]', () => {
    expect(coded.filter((r) => !minus.has(r))).toEqual([]);
  });
  it('every excluded row is in the EXCLUDED battery and has no trigger test', () => {
    const src = readFileSync(join(ROOT, 'tests/acceptance/excluded-and-general.test.ts'), 'utf8');
    expect(excluded.filter((r) => !src.includes(`'${r}'`))).toEqual([]);
    expect(excluded.filter((r) => plus.has(r))).toEqual([]);
  });
  it('tags only name real rows', () => {
    const all = new Set([...coded, ...excluded]);
    expect([...plus, ...minus].filter((r) => !all.has(r))).toEqual([]);
  });
});
