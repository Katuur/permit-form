/**
 * The downloadable application package (RULES-CONTRACT.md §12). Built
 * entirely in the browser; nothing is sent anywhere.
 */
import { strToU8, zipSync, type Zippable } from 'fflate';
import type {
  Answers,
  DocumentId,
  Evaluation,
  ManifestUpload,
  PackageManifest,
  PackageOptions,
  PackageResult,
  PackageState,
  Parcel,
  Person,
  UploadedFile,
} from './contract';
import { APP_VERSION, DISCLAIMER, FEE_ESTIMATE_LABEL, MAX_FILES_PER_REQUIREMENT } from './constants';
import { evaluateRules } from './evaluate';
import { sanitizeAnswers } from './sanitize';
import { completeness, uploadErrors } from './upload';

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Safe file name inside the zip (§12). */
export function safeName(original: string): string {
  const dot = original.lastIndexOf('.');
  const base = dot > 0 ? original.slice(0, dot) : original;
  const clean = (s: string) =>
    s
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
  const cut = clean(clean(base).slice(0, 80));
  return `${cut || 'file'}.pdf`;
}

/**
 * Directory for a requirement inside the zip: `:` → `-`, then the same
 * `[a-z0-9._-]` cleaning as safeName. A result made only of dots (`.`, `..`)
 * or empty becomes `other`, so no entry can leave `uploads/` (zip-slip).
 */
export function safeDir(requirementId: string): string {
  const d = requirementId
    .replace(/:/g, '-')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return d === '' || /^\.+$/.test(d) ? 'other' : d;
}

export function slug(parcel: Parcel | null, siteAddress?: string): string {
  const label = parcel ? parcel.address_label : (siteAddress ?? '');
  const s = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'no-address';
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function buildApplicationPackage(state: PackageState, options: PackageOptions = {}): Promise<PackageResult> {
  const safeAnswers = sanitizeAnswers(state.answers);
  const ev = evaluateRules(state.parcel, safeAnswers);
  const c = completeness(ev, state.uploads);
  // Over the package size limit the zip is never built, even for testing: it would be held in memory whole.
  if (c.tooLarge || (!c.ok && !options.allowIncomplete)) return { ok: false, completeness: c };

  const now = options.now ?? new Date();
  const emitted = new Map(ev.documents.map((d) => [d.id as string, d]));

  // Included uploads: valid, for an emitted document, numbered per requirement in input order.
  const perReq = new Map<DocumentId, number>();
  const included: { file: UploadedFile; path: string }[] = [];
  for (const u of state.uploads) {
    if (!emitted.has(u.requirementId) || uploadErrors(u).length > 0) continue;
    const n = (perReq.get(u.requirementId) ?? 0) + 1;
    if (n > MAX_FILES_PER_REQUIREMENT) continue;
    perReq.set(u.requirementId, n);
    const dir = safeDir(u.requirementId);
    included.push({ file: u, path: `uploads/${dir}/${String(n).padStart(2, '0')}-${safeName(u.name)}` });
  }
  const uploads: ManifestUpload[] = [];
  for (const { file, path } of included) {
    uploads.push({
      requirementId: file.requirementId,
      rowIds: emitted.get(file.requirementId)?.rowIds ?? [],
      originalName: file.name,
      path,
      size: file.bytes.length,
      sha256: await sha256Hex(file.bytes),
    });
  }

  const { mydistrict_access_code: _code, ...answers } = safeAnswers;
  void _code;
  const d = state.declaration;
  const declaration: PackageManifest['declaration'] = d
    ? { truthful: d.truthful === true, signature: String(d.signature ?? '').trim(), signedAt: d.signedAt ?? now.toISOString() }
    : null;
  const manifest: PackageManifest = {
    format: 'dwv-permit-package/1',
    generatedAt: now.toISOString(),
    appVersion: options.appVersion ?? APP_VERSION,
    disclaimer: DISCLAIMER,
    feeEstimateLabel: FEE_ESTIMATE_LABEL,
    parcel: state.parcel,
    answers,
    evaluation: ev,
    uploads,
    missingDocuments: c.missing.map((x) => x.id),
    complete: c.ok,
    declaration,
  };
  const summaryHtml = renderSummary(manifest, ev, answers, included.map((i) => i.file));

  const files: Zippable = {
    'manifest.json': [strToU8(JSON.stringify(manifest, null, 2)), { level: 6, mtime: now }],
    'summary.html': [strToU8(summaryHtml), { level: 6, mtime: now }],
  };
  for (const { file, path } of included) files[path] = [file.bytes, { level: 0, mtime: now }];
  const zip = zipSync(files);

  return {
    ok: true,
    fileName: `dwv-permit-application-${slug(state.parcel, answers.site_address)}-${now.toISOString().slice(0, 10)}.zip`,
    zip,
    manifest,
    summaryHtml,
  };
}

function declarationHtml(d: PackageManifest['declaration']): string {
  if (!d) return '<p>Not signed.</p>';
  const text = 'the information in this application is true and complete, and all registered owners know about this application and agree to it.';
  return `<p>${d.truthful ? `The applicant declared that ${text}` : `<strong>Not declared:</strong> the applicant did not tick the declaration that ${text}`}</p>
<dl><dt>Signed (typed name)</dt><dd>${esc(d.signature) || '–'}</dd><dt>Signed at</dt><dd>${esc(d.signedAt)}</dd></dl>`;
}

const money = (n: number | null): string =>
  n === null ? 'not estimated' : `$${n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function person(p: Person | undefined): string {
  if (!p) return '';
  return [p.name, p.company, p.address, p.postal_code, p.phone, p.cell, p.email].filter(Boolean).map(esc).join(', ');
}

function renderSummary(m: PackageManifest, ev: Evaluation, answers: Omit<Answers, 'mydistrict_access_code'>, files: UploadedFile[]): string {
  const p = m.parcel;
  const rows = (cells: string[][]) => cells.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('\n');
  const section = (title: string, body: string) => `<section><h2>${esc(title)}</h2>\n${body}\n</section>`;
  const table = (head: string[], body: string[][]) =>
    body.length === 0
      ? '<p>None.</p>'
      : `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>\n${rows(body)}\n</tbody></table>`;

  const property = p
    ? `<dl><dt>Address</dt><dd>${esc(p.address_label)}</dd><dt>PID</dt><dd>${esc(p.pid ?? '–')}</dd><dt>Legal description</dt><dd>${esc(
        p.legal_description ?? '–',
      )}</dd><dt>Zone</dt><dd>${esc(p.zone ?? '–')}</dd><dt>Data as of</dt><dd>${esc(p.data_as_of)}</dd></dl>`
    : answers.site_address
      ? `<p>No address matched. Address entered by the applicant (staff will confirm the parcel): ${esc(answers.site_address)}</p>`
      : '<p>No address matched.</p>';

  const contact = (label: string, p: Person | undefined) => (p && person(p) ? `<dt>${esc(label)}</dt><dd>${person(p)}</dd>` : '');
  const contractor = answers.contractor;
  const licences = [
    contractor?.business_licence ? `business licence ${contractor.business_licence}` : '',
    contractor?.trade_licence ? `trade licence ${contractor.trade_licence}` : '',
  ].filter(Boolean).map(esc).join(', ');
  const people = `<dl><dt>Applicant</dt><dd>${person(answers.applicant) || '–'}</dd><dt>Owners</dt><dd>${
    (answers.owners ?? []).map((o) => person(o)).join('<br>') || '–'
  }</dd>${contact('Tenant', answers.tenant)}${contact('Architect or designer', answers.designer)}${
    contractor && person(contractor) ? `<dt>Contractor</dt><dd>${person(contractor)}${licences ? ` (${licences})` : ''}</dd>` : ''
  }${Object.entries(answers.professionals ?? {}).map(([d, p]) => contact(`Registered Professional (${d.replace(/_/g, ' ')})`, p)).join('')}${contact(
    'Site contact',
    answers.site_contact,
  )}${answers.inspection_email ? `<dt>Inspection notices</dt><dd>${esc(answers.inspection_email)}</dd>` : ''}</dl>`;

  const skip = new Set(['applicant', 'owners', 'tenant', 'designer', 'contractor', 'professionals', 'site_contact', 'inspection_email', 'record_sources']);
  // Workflow audit m8: which values came from the District records and which the applicant changed.
  const sourceText = { records: 'From District records', confirmed: 'From District records, confirmed by the applicant', changed: 'Changed by the applicant (staff to confirm)' } as const;
  const records = table(
    ['Answer', 'District records', 'In this application', 'Source'],
    (answers.record_sources ?? []).map((r) => [esc(r.field), esc(r.record), esc(r.value), esc(sourceText[r.source])]),
  );
  const project = table(
    ['Question', 'Answer'],
    Object.entries(answers)
      .filter(([k]) => !skip.has(k))
      .map(([k, v]) => [esc(k), esc(typeof v === 'object' ? JSON.stringify(v) : v)]),
  );

  const filesFor = (id: string) => files.filter((f) => f.requirementId === id).map((f) => esc(f.name));
  const whenLabel = { application: 'With the application', beforeIssuance: 'Before the permit is issued', beforeInspection: 'Before inspection' };

  const body = [
    section('Property', property),
    section('Applicant and contacts', people),
    section('Project', project),
    section('Values from District records', records),
    section('Permits', table(['Permit', 'Role'], ev.permits.map((x) => [esc(x.name), esc(x.role)]))),
    section('Approvals needed first', table(['Approval', 'Status'], ev.prerequisites.map((x) => [esc(x.name), esc(x.status)]))),
    section(
      'Documents',
      table(['Document', 'When', 'Uploaded files'], ev.documents.map((d) => [esc(d.name), esc(whenLabel[d.when]), filesFor(d.id).join('<br>') || 'not uploaded'])),
    ),
    section(
      'Fee estimate',
      `<p>${esc(FEE_ESTIMATE_LABEL)}</p>\n${table(['Fee', 'Amount'], ev.fees.map((f) => [esc(f.name), esc(money(f.amount))]))}\n<p>Due with the application: ${esc(
        money(ev.feeSummary.application),
      )}. Due at issuance: ${esc(money(ev.feeSummary.issuance))}. Deposits: ${esc(money(ev.feeSummary.deposits))}. Separate permits: ${esc(
        money(ev.feeSummary.separatePermits),
      )}.</p>${
        ev.fees.some((f) => f.id === 'F-BP-2')
          ? '\n<p>Whether the application fee is credited against the permit fee at issuance is not confirmed by the District (Q-FEE-1). If it is, the amount due at issuance is lower than shown.</p>'
          : ''
      }`,
    ),
    section('Warnings', table(['Warning', 'Staff to confirm'], ev.warnings.map((w) => [esc(w.message), w.staffToConfirm ? 'Yes' : '']))),
    section('Next steps', table(['Step'], ev.nextSteps.map((n) => [esc(n.text)]))),
    section('Declaration', declarationHtml(m.declaration)),
  ].join('\n');

  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<title>Permit application summary – ${esc(p?.address_label ?? answers.site_address ?? 'No address matched')}</title>
<style>
body { font-family: system-ui, sans-serif; margin: 2rem; color: #111; }
.banner { border: 2px solid #b00; padding: .5rem 1rem; font-weight: bold; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid #ccc; padding: .25rem .5rem; text-align: left; vertical-align: top; }
dt { font-weight: bold; }
@media print { body { margin: 0; } section { break-inside: avoid; } }
</style>
</head>
<body>
<p class="banner">${esc(DISCLAIMER)}</p>
<h1>Permit application summary</h1>
${body}
<p>Generated ${esc(m.generatedAt)}.</p>
</body>
</html>
`;
}
