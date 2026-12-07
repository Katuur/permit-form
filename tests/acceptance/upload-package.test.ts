/**
 * Upload validation, completeness and the downloadable application package
 * (RULES-CONTRACT §11, §12).
 */
import { createHash } from 'node:crypto';
import { unzipSync, strFromU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  DISCLAIMER, FEE_ESTIMATE_LABEL, MAX_FILES_PER_REQUIREMENT, MAX_FILE_NAME_LENGTH, MAX_PACKAGE_BYTES, MAX_UPLOAD_BYTES,
  buildPackage, checkCompleteness, evaluate, hasPdfSignature, validateUpload,
  type Answers, type DocumentId, type Evaluation, type FileLike, type PackageManifest, type Parcel, type UploadedFile,
} from '../../src/rules/contract';
import { P, realParcel } from './helpers';

const enc = new TextEncoder();
const codes = (v: ReturnType<typeof validateUpload>) => v.errors.map((e) => e.code);
const file = (name: string, size = 1000, type = 'application/pdf'): FileLike => ({ name, size, type });

describe('constants', () => {
  it('limits as documented', () => {
    expect(MAX_UPLOAD_BYTES).toBe(26_214_400);
    expect(MAX_PACKAGE_BYTES).toBe(262_144_000);
    expect(MAX_FILE_NAME_LENGTH).toBe(150);
    expect(MAX_FILES_PER_REQUIREMENT).toBe(10);
  });
});

describe('validateUpload', () => {
  it('null / undefined → exactly [no-file]', () => {
    for (const f of [null, undefined]) {
      const v = validateUpload(f, 'site-survey');
      expect(v.ok).toBe(false);
      expect(codes(v)).toEqual(['no-file']);
    }
  });
  it('an ordinary PDF is ok', () => expect(validateUpload(file('survey.pdf'), 'site-survey')).toEqual({ ok: true, errors: [] }));
  it('upper-case extension, empty MIME type, application/x-pdf and upper-case MIME are allowed', () => {
    expect(validateUpload(file('SURVEY.PDF', 10, ''), 'site-survey').ok).toBe(true);
    expect(validateUpload(file('a.pdf', 10, 'application/x-pdf'), 'site-survey').ok).toBe(true);
    expect(validateUpload(file('a.pdf', 10, 'APPLICATION/PDF'), 'site-survey').ok).toBe(true);
  });
  it('size boundary: exactly 25 MiB is allowed, one byte more is too-large', () => {
    expect(validateUpload(file('a.pdf', MAX_UPLOAD_BYTES), 'site-survey').ok).toBe(true);
    expect(codes(validateUpload(file('a.pdf', MAX_UPLOAD_BYTES + 1), 'site-survey'))).toEqual(['too-large']);
  });
  it('empty file', () => expect(codes(validateUpload(file('a.pdf', 0), 'site-survey'))).toEqual(['empty']));
  it('wrong extension or wrong MIME type → not-pdf', () => {
    expect(codes(validateUpload(file('plan.docx'), 'site-plan'))).toEqual(['not-pdf']);
    expect(codes(validateUpload(file('plan.pdf', 10, 'image/png'), 'site-plan'))).toEqual(['not-pdf']);
    expect(codes(validateUpload(file('pdf'), 'site-plan'))).toEqual(['not-pdf']);
    expect(codes(validateUpload(file('plan.pdf.exe', 10, ''), 'site-plan'))).toEqual(['not-pdf']);
  });
  it('name length boundary: 150 ok, 151 bad-name', () => {
    expect(validateUpload(file(`${'a'.repeat(146)}.pdf`), 'site-plan').ok).toBe(true);
    expect(codes(validateUpload(file(`${'a'.repeat(147)}.pdf`), 'site-plan'))).toEqual(['bad-name']);
  });
  it('bad names: blank, slash, backslash, control characters, DEL', () => {
    for (const n of ['   ', 'a/b.pdf', 'a\\b.pdf', 'a\u0007b.pdf', 'a\u0000.pdf', 'a\u007f.pdf', 'line\nbreak.pdf']) {
      expect(codes(validateUpload(file(n), 'site-plan')), JSON.stringify(n)).toContain('bad-name');
    }
  });
  it('all applicable errors, in order bad-name, not-pdf, empty', () =>
    expect(codes(validateUpload(file('a/b.txt', 0, 'text/plain'), 'site-plan'))).toEqual(['bad-name', 'not-pdf', 'empty']));
  it('not-pdf before too-large', () =>
    expect(codes(validateUpload(file('big.zip', MAX_UPLOAD_BYTES + 5, 'application/zip'), 'site-plan'))).toEqual(['not-pdf', 'too-large']));
  it('messages are non-empty and name the file (except no-file)', () => {
    const v = validateUpload(file('Drawing set.docx', 0, 'application/msword'), 'site-plan');
    expect(v.errors.length).toBe(2);
    for (const e of v.errors) {
      expect(e.message.trim().length).toBeGreaterThan(0);
      expect(e.message).toContain('Drawing set.docx');
    }
    expect(validateUpload(null, 'site-plan').errors[0]?.message.trim().length).toBeGreaterThan(0);
  });
  it('same limits for every requirement id', () => {
    for (const id of ['site-survey', 'rp:structural', 'sprinkler-drawings'] as DocumentId[]) {
      expect(validateUpload(file('a.pdf', MAX_UPLOAD_BYTES + 1), id).ok).toBe(false);
      expect(validateUpload(file('a.pdf'), id).ok).toBe(true);
    }
  });
});

describe('hasPdfSignature', () => {
  const at = (offset: number, total: number) => {
    const b = new Uint8Array(total).fill(0x20);
    b.set(enc.encode('%PDF-'), offset);
    return b;
  };
  it('plain header', () => expect(hasPdfSignature(enc.encode('%PDF-1.7\n'))).toBe(true));
  it('after a UTF-8 BOM', () => expect(hasPdfSignature(new Uint8Array([0xef, 0xbb, 0xbf, ...enc.encode('%PDF-1.4')]))).toBe(true));
  it('empty / too short / wrong', () => {
    expect(hasPdfSignature(new Uint8Array())).toBe(false);
    expect(hasPdfSignature(enc.encode('%PDF'))).toBe(false);
    expect(hasPdfSignature(enc.encode('PK\u0003\u0004'))).toBe(false);
    expect(hasPdfSignature(enc.encode('%pdf-1.7'))).toBe(false);
  });
  it('offset boundary: signature starting at 1019 is inside the first 1,024 bytes; at 1020 it is not', () => {
    expect(hasPdfSignature(at(1019, 1024))).toBe(true);
    expect(hasPdfSignature(at(1020, 1100))).toBe(false);
  });
});

// ------------------------------------------------------------ helpers for uploads

const pdfBytes = (label: string) => enc.encode(`%PDF-1.7\n% ${label}\n%%EOF\n`);
const upload = (requirementId: DocumentId, name: string, bytes = pdfBytes(name), over: Partial<UploadedFile> = {}): UploadedFile => ({
  requirementId, name, type: 'application/pdf', size: bytes.length, bytes, ...over,
});
const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

/** A small BP whose application documents we can satisfy. */
const ANSWERS: Answers = {
  permit: 'BP', building_type: 'sfd', work: 'alteration_interior', construction_value: 60_000, applicant_role: 'owner',
  structural_change: 'no', applicant: { name: '<b>O\'Brien & "Co"</b>', email: 'a@example.com' }, owners: [{ name: 'Pat Owner' }],
  mydistrict_access_code: '918273', description: 'Kitchen <script>alert(1)</script> renovation',
};
const appDocs = (e: Evaluation) => e.documents.filter((d) => d.when === 'application').map((d) => d.id);
const fullUploads = (p: Parcel | null, a: Answers): UploadedFile[] => appDocs(evaluate(p, a)).map((id) => upload(id, `${id}.pdf`));

describe('checkCompleteness', () => {
  it('every application document uploaded → ok', () => {
    const e = evaluate(P, ANSWERS);
    expect(appDocs(e).length).toBeGreaterThan(3);
    const c = checkCompleteness(e, fullUploads(P, ANSWERS));
    expect(c).toMatchObject({ ok: true, missing: [], unexpected: [], invalid: [], tooLarge: false, tooManyFiles: [] });
  });
  it('one missing → listed in missing, not ok', () => {
    const e = evaluate(P, ANSWERS);
    const ups = fullUploads(P, ANSWERS).filter((u) => u.requirementId !== 'title-search');
    const c = checkCompleteness(e, ups);
    expect(c.ok).toBe(false);
    expect(c.missing.map((d) => d.id)).toEqual(['title-search']);
  });
  it('beforeIssuance / beforeInspection documents never make it incomplete', () => {
    const e = evaluate(parcel1989(), { ...ANSWERS });
    expect(e.documents.some((d) => d.when !== 'application')).toBe(true);
    expect(checkCompleteness(e, fullUploads(parcel1989(), ANSWERS)).ok).toBe(true);
  });
  it('upload for a document that is not required → unexpected', () => {
    const e = evaluate(P, ANSWERS);
    const extra = upload('sprinkler-drawings', 'x.pdf');
    const c = checkCompleteness(e, [...fullUploads(P, ANSWERS), extra]);
    expect(c.ok).toBe(false);
    expect(c.unexpected).toEqual([extra]);
  });
  it('bytes without the PDF signature → invalid with not-pdf, and the document is missing', () => {
    const e = evaluate(P, ANSWERS);
    const bad = upload('site-plan', 'site.pdf', enc.encode('GIF89a not a pdf'));
    const ups = [...fullUploads(P, ANSWERS).filter((u) => u.requirementId !== 'site-plan'), bad];
    const c = checkCompleteness(e, ups);
    expect(c.ok).toBe(false);
    expect(c.invalid.length).toBe(1);
    expect(c.invalid[0]?.file).toBe(bad);
    expect(c.invalid[0]?.errors.map((x) => x.code)).toEqual(['not-pdf']);
    // Applicant walkthrough 2, P2-1 (§16 item 34): the SFD interior-alteration site plan is "Staff to confirm",
    // so without a valid upload it is pending staff confirmation, not missing; the invalid file still fails.
    expect(c.missing.map((d) => d.id)).toEqual([]);
    expect(c.pendingStaffConfirmation.map((d) => d.id)).toEqual(['site-plan']);
  });
  it('validateUpload errors come before the signature error', () => {
    const e = evaluate(P, ANSWERS);
    const bad = upload('site-plan', 'a/b.pdf', enc.encode('hello'));
    const c = checkCompleteness(e, [...fullUploads(P, ANSWERS), bad]);
    expect(c.invalid.find((i) => i.file === bad)?.errors.map((x) => x.code)).toEqual(['bad-name', 'not-pdf']);
  });
  it('more than 10 files for one requirement → tooManyFiles', () => {
    const e = evaluate(P, ANSWERS);
    const many = Array.from({ length: MAX_FILES_PER_REQUIREMENT + 1 }, (_, i) => upload('floor-roof-plans', `p${i}.pdf`));
    const c = checkCompleteness(e, [...fullUploads(P, ANSWERS), ...many]);
    expect(c.ok).toBe(false);
    expect(c.tooManyFiles).toEqual(['floor-roof-plans']);
  });
  it('exactly 10 files for one requirement is fine', () => {
    const e = evaluate(P, ANSWERS);
    const ten = Array.from({ length: 9 }, (_, i) => upload('floor-roof-plans', `p${i}.pdf`));
    expect(checkCompleteness(e, [...fullUploads(P, ANSWERS), ...ten]).ok).toBe(true);
  });
  it('total declared size over 250 MiB → tooLarge', () => {
    const e = evaluate(P, ANSWERS);
    const ups = fullUploads(P, ANSWERS);
    // 11 files of 24 MiB = 264 MiB across different requirements (each file within the per-file limit)
    const ids = appDocs(e);
    const big = Array.from({ length: 11 }, (_, i) => upload(ids[i % ids.length] as DocumentId, `big${i}.pdf`, pdfBytes(`big${i}`), { size: 24 * 1024 * 1024 }));
    const c = checkCompleteness(e, [...ups, ...big]);
    expect(c.tooLarge).toBe(true);
    expect(c.ok).toBe(false);
  });
});

function parcel1989(): Parcel {
  return { ...P, year_built: 1989 };
}

// ------------------------------------------------------------ buildPackage

const NOW = new Date('2026-12-06T18:30:00Z');

describe('buildPackage', () => {
  const realP = () => realParcel(5, '437 11th Street');

  it('incomplete without allowIncomplete → ok: false with the completeness result', async () => {
    const r = await buildPackage({ parcel: realP(), answers: ANSWERS, uploads: [] }, { now: NOW });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.completeness.ok).toBe(false);
    expect(r.completeness.missing.length).toBeGreaterThan(0);
  });

  it('complete package: file name, zip entries, manifest, summary', async () => {
    const p = realP();
    const ups = fullUploads(p, ANSWERS);
    // rename the site survey to exercise the safe-name rule
    const survey = ups.find((u) => u.requirementId === 'site-survey');
    expect(survey).toBeDefined();
    if (survey) survey.name = 'Site Survey (final).PDF';
    const r = await buildPackage({ parcel: p, answers: ANSWERS, uploads: ups }, { now: NOW, appVersion: '9.9.9' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;

    expect(r.fileName).toBe('dwv-permit-application-437-11th-street-2026-12-06.zip');

    const entries = unzipSync(r.zip);
    const names = Object.keys(entries).sort();
    const expectedUploads = r.manifest.uploads.map((u) => u.path);
    // Applicant review C1: the District application forms are written into forms/ (no upload).
    const forms = r.manifest.generatedForms.map((f) => f.path);
    expect(forms).toEqual(['forms/S01-building-permit-application.html']);
    expect(names).toEqual(['manifest.json', 'summary.html', ...forms, ...expectedUploads].sort());
    expect(strFromU8(entries['forms/S01-building-permit-application.html'] ?? new Uint8Array())).toContain('Building Permit Application Form');
    expect(expectedUploads).toContain('uploads/site-survey/01-site-survey-final.pdf');
    for (const u of r.manifest.uploads) expect(u.path).toMatch(/^uploads\/[a-z0-9-]+\/\d\d-[a-z0-9._-]+\.pdf$/);

    const m = JSON.parse(strFromU8(entries['manifest.json'] ?? new Uint8Array())) as PackageManifest;
    expect(m).toEqual(r.manifest);
    expect(m.format).toBe('dwv-permit-package/1');
    expect(m.generatedAt).toBe(NOW.toISOString());
    expect(m.appVersion).toBe('9.9.9');
    expect(m.disclaimer).toBe(DISCLAIMER);
    expect(m.feeEstimateLabel).toBe(FEE_ESTIMATE_LABEL);
    expect(m.parcel).toEqual(p);
    expect(m.complete).toBe(true);
    expect(m.missingDocuments).toEqual([]);
    expect(m.evaluation).toEqual(evaluate(p, ANSWERS));
    expect('mydistrict_access_code' in m.answers).toBe(false);
    const { mydistrict_access_code: _code, ...rest } = ANSWERS;
    void _code;
    expect(m.answers).toEqual(rest);

    // uploads: one manifest entry per file, sizes and SHA-256 match the bytes in the zip
    expect(m.uploads.length).toBe(ups.length);
    for (const u of m.uploads) {
      const bytes = entries[u.path];
      expect(bytes, u.path).toBeDefined();
      if (!bytes) continue;
      expect(u.size).toBe(bytes.length);
      expect(u.sha256).toBe(sha256(bytes));
      expect(u.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(u.rowIds.length).toBeGreaterThan(0);
    }
    expect(m.uploads.find((u) => u.requirementId === 'site-survey')?.originalName).toBe('Site Survey (final).PDF');

    // summary.html
    const html = r.summaryHtml;
    expect(strFromU8(entries['summary.html'] ?? new Uint8Array())).toBe(html);
    expect(html.trimStart().toLowerCase().startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('lang="en-CA"');
    expect(html).toMatch(/<meta\s+name="robots"\s+content="noindex,nofollow"\s*\/?>/);
    expect(html).toMatch(/<style[\s>]/);
    expect(html.toLowerCase()).not.toContain('<script');
    expect(html).not.toMatch(/(src|href)\s*=\s*["']?https?:\/\/[^"'>\s]+\.(css|js|png|jpe?g|svg|woff2?)/i);
    expect(html).toContain(DISCLAIMER);
    expect(html).toContain(FEE_ESTIMATE_LABEL);
    expect(html).toContain('437 11th Street');
    expect(html).toContain(NOW.toISOString());
    // HTML escaping of user text
    expect(html).not.toContain('<b>O\'Brien');
    expect(html).toContain('&lt;b&gt;');
    expect(html).toContain('&amp;');
  });

  it('MyDistrict access code appears nowhere in the package', async () => {
    const p = realP();
    const r = await buildPackage({ parcel: p, answers: ANSWERS, uploads: fullUploads(p, ANSWERS) }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(JSON.stringify(r.manifest)).not.toContain('918273');
    expect(r.summaryHtml).not.toContain('918273');
    for (const [name, bytes] of Object.entries(unzipSync(r.zip))) expect(strFromU8(bytes, true), name).not.toContain('918273');
  });

  it('deterministic with options.now: identical manifest, summary and zip bytes', async () => {
    const p = realP();
    const state = { parcel: p, answers: ANSWERS, uploads: fullUploads(p, ANSWERS) };
    const a = await buildPackage(state, { now: NOW });
    const b = await buildPackage(state, { now: new Date(NOW.getTime()) });
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(b.manifest).toEqual(a.manifest);
    expect(b.summaryHtml).toBe(a.summaryHtml);
    expect(Buffer.from(b.zip).equals(Buffer.from(a.zip))).toBe(true);
  });

  it('allowIncomplete: invalid uploads left out and recorded as missing; complete false', async () => {
    const p = realP();
    const ups = fullUploads(p, ANSWERS).map((u) => (u.requirementId === 'site-plan' ? { ...u, bytes: enc.encode('not a pdf') } : u));
    const r = await buildPackage({ parcel: p, answers: ANSWERS, uploads: ups }, { now: NOW, allowIncomplete: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.complete).toBe(false);
    // P2-1 (§16 item 34): the flagged site plan is recorded as pending staff confirmation, not missing.
    expect(r.manifest.missingDocuments).toEqual([]);
    expect(r.manifest.pendingStaffConfirmation).toEqual(['site-plan']);
    expect(r.manifest.uploads.some((u) => u.requirementId === 'site-plan')).toBe(false);
    expect(Object.keys(unzipSync(r.zip)).some((n) => n.startsWith('uploads/site-plan/'))).toBe(false);
  });

  it('upload order and numbering within a requirement; rp:<discipline> directory', async () => {
    const p = realP();
    const a: Answers = { ...ANSWERS, registered_professionals: ['structural'] };
    const ups = fullUploads(p, a);
    ups.push(upload('floor-roof-plans', 'Second sheet.pdf'), upload('floor-roof-plans', 'Third sheet.pdf'));
    const r = await buildPackage({ parcel: p, answers: a, uploads: ups }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const paths = r.manifest.uploads.filter((u) => u.requirementId === 'floor-roof-plans').map((u) => u.path);
    expect(paths).toEqual([
      'uploads/floor-roof-plans/01-floor-roof-plans.pdf',
      'uploads/floor-roof-plans/02-second-sheet.pdf',
      'uploads/floor-roof-plans/03-third-sheet.pdf',
    ]);
    expect(r.manifest.uploads.find((u) => u.requirementId === 'rp:structural')?.path).toBe('uploads/rp-structural/01-rp-structural.pdf');
  });

  it('safe names: diacritics removed, long base names cut to 80 characters, extension forced to .pdf', async () => {
    const p = realP();
    const ups = fullUploads(p, ANSWERS);
    const sp = ups.find((u) => u.requirementId === 'site-plan');
    const fr = ups.find((u) => u.requirementId === 'floor-roof-plans');
    if (!sp || !fr) throw new Error('fixture needs site-plan and floor-roof-plans');
    sp.name = 'Plan d’implantation — Été.pdf';
    fr.name = `${'x'.repeat(120)}.Pdf`;
    const r = await buildPackage({ parcel: p, answers: ANSWERS, uploads: ups }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const spPath = r.manifest.uploads.find((u) => u.requirementId === 'site-plan')?.path ?? '';
    expect(spPath).toMatch(/^uploads\/site-plan\/01-plan-d-implantation-ete\.pdf$/);
    const frPath = r.manifest.uploads.find((u) => u.requirementId === 'floor-roof-plans')?.path ?? '';
    expect(frPath).toBe(`uploads/floor-roof-plans/01-${'x'.repeat(80)}.pdf`);
  });

  it('no parcel: file name uses "no-address" and the summary says no address matched', async () => {
    const a: Answers = { ...ANSWERS };
    const r = await buildPackage({ parcel: null, answers: a, uploads: fullUploads(null, a) }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.fileName).toBe('dwv-permit-application-no-address-2026-12-06.zip');
    expect(r.manifest.parcel).toBeNull();
    expect(r.summaryHtml).toContain('No address matched');
  });

  it('unit address slug: 201-475 13th Street', async () => {
    const p = realParcel(56, '201-475 13th Street');
    const a: Answers = { permit: 'BP', building_type: 'multi_family', work: 'alteration_interior', code_part: 9, construction_value: 60_000, built_pre_1990: 'no' };
    const r = await buildPackage({ parcel: p, answers: a, uploads: fullUploads(p, a) }, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.fileName).toBe('dwv-permit-application-201-475-13th-street-2026-12-06.zip');
  });

  it('default appVersion is 0.1.0', async () => {
    const p = realP();
    const r = await buildPackage({ parcel: p, answers: ANSWERS, uploads: fullUploads(p, ANSWERS) }, { now: NOW });
    expect(r.ok && r.manifest.appVersion).toBe('0.1.0');
  });
});
