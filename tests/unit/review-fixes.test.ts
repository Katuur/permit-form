/**
 * Regression tests for the code review fixes (docs/reviews/code-review.md):
 * C1 declaration in the package, C2 malformed answers, C4 zip directories,
 * C5 package limits, C6 negative and zero numbers, S4, N8, N10.
 */
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  MAX_FILES_PER_REQUIREMENT,
  buildPackage,
  evaluate,
  type Answers,
  type DocumentId,
  type UploadedFile,
} from '../../src/rules/contract';
import { safeDir } from '../../src/rules/package';
import { sanitizeAnswers } from '../../src/rules/sanitize';
import { P } from '../acceptance/helpers';

const enc = new TextEncoder();
const pdf = (label: string) => enc.encode(`%PDF-1.7\n% ${label}\n%%EOF\n`);
const upload = (requirementId: DocumentId, name: string, over: Partial<UploadedFile> = {}): UploadedFile => {
  const bytes = pdf(name);
  return { requirementId, name, type: 'application/pdf', size: bytes.length, bytes, ...over };
};
const NOW = new Date('2026-12-06T18:30:00Z');
const BASE: Answers = {
  permit: 'BP', building_type: 'sfd', work: 'alteration_interior', construction_value: 60_000, applicant_role: 'owner',
  structural_change: 'no', applicant: { name: 'Pat', email: 'a@example.com' }, owners: [{ name: 'Pat Owner' }], description: 'Kitchen',
};
const fullUploads = (a: Answers, parcel = P): UploadedFile[] =>
  evaluate(parcel, a).documents.filter((d) => d.when === 'application').map((d) => upload(d.id, `${d.id}.pdf`));

describe('C2: evaluate never throws on malformed answers', () => {
  const bad: unknown[] = [
    { permit: 'BP', building_type: 'sfd', work: 'new', registered_professionals: 5 },
    { permit: 'BP', building_type: 'commercial', work: 'new', occupancy_classes: 'A1' },
    { permit: 'MECH', building_type: 'commercial', mech: { utility_services_m: 30 } },
    { permit: 'MECH', mech: 'lots' },
    { permit: 'BP', owners: 'Pat', applicant: 'Pat', approvals_in_hand: { a: 1 } },
    { permit: 'BP', building_type: 'sfd', work: 'new', registered_professionals: [null, 7, { x: 1 }] },
    null,
    'not answers',
  ];
  for (const a of bad) {
    it(`does not throw for ${JSON.stringify(a)}`, () => {
      expect(() => evaluate(P, a as Answers)).not.toThrow();
    });
  }
  it('drops unknown list values instead of using them', () => {
    expect(sanitizeAnswers({ occupancy_classes: ['A1', 'ZZ'], registered_professionals: ['structural', 'structural'] })).toEqual({
      occupancy_classes: ['A1'],
      registered_professionals: ['structural'],
    });
  });
  it('package builds from malformed answers too', async () => {
    const a = { ...BASE, owners: 'Pat' } as unknown as Answers;
    const r = await buildPackage({ parcel: P, answers: a, uploads: [] }, { now: NOW, allowIncomplete: true });
    expect(r.ok).toBe(true);
  });
});

describe('C4: zip directories cannot escape uploads/', () => {
  it('hostile registered professional is dropped, so no rp:../../evil document', () => {
    const e = evaluate(P, { ...BASE, registered_professionals: ['../../evil' as never, 'structural'] });
    expect(e.documents.map((d) => d.id)).not.toContain('rp:../../evil');
    expect(e.documents.map((d) => d.id)).toContain('rp:structural');
  });
  it('safeDir cleans the requirement id', () => {
    expect(safeDir('rp:structural')).toBe('rp-structural');
    expect(safeDir('rp:../../evil')).toBe('rp-..-..-evil'); // one harmless segment: no slash
    expect(safeDir('..')).toBe('other');
    expect(safeDir('.')).toBe('other');
    expect(safeDir('/')).toBe('other');
    expect(safeDir('a/../../b')).not.toContain('/');
  });
  it('every zip entry stays under uploads/ with no .. segment', async () => {
    const a: Answers = { ...BASE, registered_professionals: ['mechanical'] };
    const r = await buildPackage({ parcel: P, answers: a, uploads: fullUploads(a) }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    for (const name of Object.keys(unzipSync(r.zip))) {
      expect(name.split('/')).not.toContain('..');
      expect(name).toMatch(/^(manifest\.json|summary\.html|forms\/S\d\d-[a-z0-9-]+\.html|uploads\/[a-z0-9._-]+\/[a-z0-9._-]+)$/);
    }
  });
});

describe('C5: package limits hold even for an incomplete test package', () => {
  it('over 250 MiB in total: refused even with allowIncomplete', async () => {
    const ups = fullUploads(BASE);
    const big = Array.from({ length: 11 }, (_, i) => upload(ups[i % ups.length]!.requirementId, `big${i}.pdf`, { size: 24 * 1024 * 1024 }));
    const r = await buildPackage({ parcel: P, answers: BASE, uploads: [...ups, ...big] }, { now: NOW, allowIncomplete: true });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.completeness.tooLarge).toBe(true);
  });
  it('more files than allowed for one document: only the first 10 are zipped', async () => {
    const ups = fullUploads(BASE);
    const extra = Array.from({ length: MAX_FILES_PER_REQUIREMENT + 2 }, (_, i) => upload('site-survey', `survey-${i}.pdf`));
    const r = await buildPackage({ parcel: P, answers: BASE, uploads: [...ups, ...extra] }, { now: NOW, allowIncomplete: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.uploads.filter((u) => u.requirementId === 'site-survey').length).toBe(MAX_FILES_PER_REQUIREMENT);
    expect(r.manifest.complete).toBe(false);
  });
});

describe('C6: negative and zero numbers', () => {
  it('a negative construction value is treated as absent (no negative deposit)', () => {
    const e = evaluate(P, { permit: 'BP', building_type: 'sfd', work: 'temporary_building', construction_value: -5 });
    for (const f of e.fees) if (f.amount !== null) expect(f.amount, f.id).toBeGreaterThanOrEqual(0);
    expect(e.fees.find((f) => f.id === 'F-DEP-8')?.amount).toBeNull();
  });
  it('zero protected trees is read as one tree for the tree fees', () => {
    const e = evaluate(P, { ...BASE, work: 'addition', protected_trees_to_cut: 'yes', protected_trees_count: 0 });
    expect(e.fees.find((f) => f.id === 'F-DEP-7')?.amount).toBe(1_000);
    expect(e.fees.find((f) => f.id === 'F-PRE-TREE')?.amount).toBe(330);
  });
});

describe('C1: the declaration is in the package', () => {
  it('manifest and summary record who declared, and when; the signature is escaped', async () => {
    const decl = { truthful: true, signature: '<i>Pat</i> Owner', signedAt: '2026-12-06T18:00:00.000Z' };
    const r = await buildPackage({ parcel: P, answers: BASE, uploads: fullUploads(BASE), declaration: decl }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.declaration).toEqual(decl);
    const m = JSON.parse(strFromU8(unzipSync(r.zip)['manifest.json']!)) as { declaration: unknown };
    expect(m.declaration).toEqual(decl);
    expect(r.summaryHtml).toContain('The applicant declared that');
    expect(r.summaryHtml).toContain('&lt;i&gt;Pat&lt;/i&gt; Owner');
    expect(r.summaryHtml).toContain('2026-12-06T18:00:00.000Z');
  });
  it('signedAt defaults to generatedAt; no declaration → null and "Not signed"', async () => {
    const a = await buildPackage({ parcel: P, answers: BASE, uploads: fullUploads(BASE), declaration: { truthful: true, signature: 'Pat' } }, { now: NOW });
    expect(a.ok && a.manifest.declaration?.signedAt).toBe(NOW.toISOString());
    const b = await buildPackage({ parcel: P, answers: BASE, uploads: fullUploads(BASE) }, { now: NOW });
    expect(b.ok && b.manifest.declaration).toBeNull();
    expect(b.ok && b.summaryHtml).toContain('Not signed.');
  });
});

describe('N8: manually entered address in the package', () => {
  it('summary and file name use site_address when no parcel matched', async () => {
    const a: Answers = { ...BASE, site_address: 'Unit 3, 123 Fake Road, V7V 1A1' };
    const r = await buildPackage({ parcel: null, answers: a, uploads: fullUploads(a, null as never) }, { now: NOW, allowIncomplete: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.summaryHtml).toContain('Unit 3, 123 Fake Road, V7V 1A1');
    expect(r.fileName).toBe('dwv-permit-application-unit-3-123-fake-road-v7v-1a1-2026-12-06.zip');
  });
});

describe('S4 and N10: question details', () => {
  it('contractor_business_licence counts as answered from the contractor block', () => {
    const e = evaluate(P, { ...BASE, contractor: { name: 'Builder Ltd', business_licence: 'BL-1' } });
    expect(e.questions.find((q) => q.field === 'contractor_business_licence')?.answered).toBe(true);
  });
  it('coach house that is also a suite job cites both rows for suite_rented', () => {
    const e = evaluate(P, { permit: 'BP', building_type: 'coach_house', work: 'secondary_suite' });
    expect(e.questions.find((q) => q.field === 'suite_rented')?.rowIds).toEqual(expect.arrayContaining(['BP-CH-005', 'BP-SS-006']));
  });
});

describe('N9: generated files are current', () => {
  it('src/rules/row-sources.ts matches research/requirements-matrix.md', async () => {
    const { execFileSync } = await import('node:child_process');
    const { join } = await import('node:path');
    const root = join(__dirname, '..', '..');
    expect(() => execFileSync(process.execPath, [join(root, 'scripts/gen-row-sources.mjs'), '--check'], { cwd: root, stdio: 'pipe' })).not.toThrow();
  });
});

describe('C2: stored drafts are checked field by field', () => {
  it('bad fields fall back to blank values; the access code is never kept', async () => {
    const { normalizeDraft, compile, loadDraft } = await import('../../src/ui/state');
    const d = normalizeDraft({
      version: 1, step: 9, address: 5, parcel: { foo: 1 }, owners: 'Pat', attempted: 'all', declaration: null,
      values: { permit: 'BP', registered_professionals: 5, mydistrict_access_code: '1234' },
    });
    expect(d).not.toBeNull();
    if (!d) return;
    expect(d.step).toBe(5);
    expect(d.parcel).toBeNull();
    expect(d.owners).toEqual([{ kind: 'person', name: '' }]);
    expect(d.values).toEqual({ permit: 'BP' });
    expect(d.attempted).toEqual([]);
    expect(() => compile(d)).not.toThrow();
    expect(normalizeDraft({ version: 4 })).toBeNull();
    expect(loadDraft({ getItem: () => '{not json' }).step).toBe(0);
  });
});
