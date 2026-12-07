/**
 * The downloadable application package (RULES-CONTRACT.md §12). Built
 * entirely in the browser; nothing is sent anywhere.
 */
import { strToU8, zipSync, type Zippable } from 'fflate';
import type {
  Answers,
  DocumentId,
  Evaluation,
  GeneratedForm,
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
import { QUESTION_PROMPTS } from './catalogue';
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
    pendingStaffConfirmation: c.pendingStaffConfirmation.map((x) => x.id),
    complete: c.ok,
    declaration,
    generatedForms: [],
  };
  const forms = generatedForms(ev, state.parcel, answers, declaration, now.toISOString());
  manifest.generatedForms = forms.map((f) => f.form);
  const summaryHtml = renderSummary(manifest, ev, answers, included.map((i) => i.file));

  const files: Zippable = {
    'manifest.json': [strToU8(JSON.stringify(manifest, null, 2)), { level: 6, mtime: now }],
    'summary.html': [strToU8(summaryHtml), { level: 6, mtime: now }],
  };
  for (const f of forms) files[f.form.path] = [strToU8(f.html), { level: 6, mtime: now }];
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
  const whenLabel = { application: 'With the application', beforeIssuance: 'Before the permit is issued', beforeInspection: 'Before inspection', generated: 'Written from this application' };
  const generatedFor = (id: string) => m.generatedForms.find((f) => f.requirementId === id);
  const forms = m.generatedForms.length
    ? `<p>This online application takes the place of the District's paper application form. The form below is written from the answers in this package. The District may still ask the applicant to sign its paper form (staff to confirm).</p>\n${table(
        ['District form', 'File in this package'],
        m.generatedForms.map((f) => [`${esc(f.title)} (${esc(f.formCode)})`, esc(f.path)]),
      )}`
    : '';

  const body = [
    ...(forms ? [section('Application form', forms)] : []),
    section('Property', property),
    section('Applicant and contacts', people),
    section('Project', project),
    section('Values from District records', records),
    section('Permits', table(['Permit', 'Role'], ev.permits.map((x) => [esc(x.name), esc(x.role)]))),
    section('Approvals needed first', table(['Approval', 'Status'], ev.prerequisites.map((x) => [esc(x.name), esc(x.status)]))),
    section(
      'Documents',
      table(['Document', 'When', 'Uploaded files'], ev.documents.map((d) => [
        esc(d.name),
        esc(whenLabel[d.when]),
        filesFor(d.id).join('<br>') ||
          (generatedFor(d.id)
            ? `written from this application: ${esc(generatedFor(d.id)!.path)}`
            : m.pendingStaffConfirmation.includes(d.id)
              ? 'not uploaded: staff to confirm whether it is needed'
              : 'not uploaded'),
      ])),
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

// ------------------------------------------------------------------ generated District forms (applicant review C1)

const FORM_FILES: Record<string, { code: string; file: string }> = {
  'application-form:S01': { code: 'S01', file: 'S01-building-permit-application.html' },
  'application-form:S32': { code: 'S32', file: 'S32-building-permit-application.html' },
  'demolition-application-form': { code: 'S02', file: 'S02-demolition-permit-application.html' },
  'electrical-application-form': { code: 'S46', file: 'S46-electrical-permit-application.html' },
  'mechanical-application-form': { code: 'S51', file: 'S51-mechanical-permit-application.html' },
};

/** Fields shown in the form's own blocks (people, description), not in the answers table. */
const FORM_SKIP = new Set([
  'applicant', 'owners', 'tenant', 'designer', 'contractor', 'professionals', 'site_contact', 'inspection_email', 'record_sources',
  'description', 'description_basis', 'notes', 'site_address', 'owner_is_applicant', 'designer_is_applicant', 'contractor_is_applicant',
]);

function label(field: string): string {
  const p = (QUESTION_PROMPTS as Record<string, string | undefined>)[field];
  return p ?? field.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase());
}

function value(v: unknown): string {
  if (v === 'yes') return 'Yes';
  if (v === 'no') return 'No';
  if (v === 'unknown') return 'Not sure';
  if (v === true) return 'Yes';
  if (Array.isArray(v)) return v.map((x) => String(x).replace(/_/g, ' ')).join(', ') || 'None';
  if (typeof v === 'object' && v !== null) {
    return Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(x) ? x.join(', ') : String(x)}`).join('; ');
  }
  return String(v).replace(/_/g, ' ');
}

/**
 * One printable page per generated document: the District form it replaces, filled in from the
 * answers. Deterministic (no clock other than `generatedAt`), no scripts, no external resources.
 */
export function generatedForms(
  ev: Evaluation,
  parcel: Parcel | null,
  answers: Omit<Answers, 'mydistrict_access_code'>,
  declaration: PackageManifest['declaration'],
  generatedAt: string,
): { form: GeneratedForm; html: string }[] {
  const out: { form: GeneratedForm; html: string }[] = [];
  for (const doc of ev.documents) {
    if (doc.when !== 'generated') continue;
    const key = doc.id === 'application-form' ? `application-form:${doc.rowIds.includes('BP-MFC-001') ? 'S32' : 'S01'}` : doc.id;
    const f = FORM_FILES[key];
    if (!f) continue;
    const form: GeneratedForm = { requirementId: doc.id, formCode: f.code, title: doc.name, path: `forms/${f.file}` };
    out.push({ form, html: renderForm(form, doc.permit, ev, parcel, answers, declaration, generatedAt) });
  }
  return out;
}

function renderForm(
  form: GeneratedForm,
  permit: string,
  ev: Evaluation,
  p: Parcel | null,
  a: Omit<Answers, 'mydistrict_access_code'>,
  decl: PackageManifest['declaration'],
  generatedAt: string,
): string {
  const dl = (rows: [string, string | undefined | null][]) =>
    `<dl>${rows.filter((r) => r[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const c = a.contractor;
  const contractorExtra = c
    ? [c.business_licence ? `Business licence ${esc(c.business_licence)}` : '', c.trade_licence ? `Licence / TQ ${esc(c.trade_licence)}` : '',
      c.fsr_name ? `FSR ${esc(c.fsr_name)}${c.fsr_number ? ` (${esc(c.fsr_number)})` : ''}${c.fsr_class ? `, class ${esc(c.fsr_class)}` : ''}` : ''].filter(Boolean).join('; ')
    : '';
  const pros = Object.entries(a.professionals ?? {}).map(([d, x]): [string, string] => [`Registered Professional (${d.replace(/_/g, ' ')})`, person(x)]);
  const answerRows = Object.entries(a)
    .filter(([k, v]) => !FORM_SKIP.has(k) && v !== undefined)
    .map(([k, v]) => `<tr><th scope="row">${esc(label(k))}</th><td>${esc(value(v))}</td></tr>`)
    .join('\n');
  const permits = ev.permits.filter((x) => x.role !== 'primary').map((x) => esc(x.name)).join('; ');
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<title>${esc(form.title)} (${esc(form.formCode)}) – ${esc(p?.address_label ?? a.site_address ?? 'No address matched')}</title>
<style>
body { font-family: system-ui, sans-serif; margin: 2rem; color: #111; max-width: 52rem; }
.banner { border: 2px solid #b00; padding: .5rem 1rem; font-weight: bold; }
.note { border: 1px solid #888; padding: .5rem 1rem; }
h1 { font-size: 1.4rem; } h2 { font-size: 1.1rem; border-bottom: 2px solid #111; margin-top: 1.5rem; }
dl { display: grid; grid-template-columns: 16rem 1fr; gap: .25rem 1rem; } dt { font-weight: bold; } dd { margin: 0; }
table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #ccc; padding: .25rem .5rem; text-align: left; vertical-align: top; }
.sign { margin-top: 2rem; border-top: 1px solid #111; width: 20rem; padding-top: .25rem; }
@media print { body { margin: 0; } section { break-inside: avoid; } }
</style>
</head>
<body>
<p class="banner">${esc(DISCLAIMER)}</p>
<h1>${esc(form.title)} <small>(District form ${esc(form.formCode)})</small></h1>
<p class="note">Written from the online application. It takes the place of the District's paper form. The District may still ask the applicant or owners to sign its paper form; staff will confirm.</p>
<section><h2>Property</h2>
${dl([
    ['Address', esc(p?.address_label ?? a.site_address ?? 'No address matched')],
    ['PID', p ? esc(p.pid ?? '–') : null],
    ['Legal description', p ? esc(p.legal_description ?? '–') : null],
    ['Zone', p ? esc(p.zone ?? '–') : null],
  ])}
</section>
<section><h2>Applicant, owners and contacts</h2>
${dl([
    ['Applying as', a.applicant_role ? esc(a.applicant_role.replace(/_/g, ' ')) : null],
    ['Applicant', person(a.applicant) || '–'],
    ['Registered owner(s)', (a.owners ?? []).map((o) => person(o)).join('<br>') || '–'],
    ['Tenant', person(a.tenant)],
    ['Architect or designer', person(a.designer)],
    ['Contractor', c ? `${person(c)}${contractorExtra ? `<br>${contractorExtra}` : ''}` : null],
    ...pros,
    ['Site contact', person(a.site_contact)],
    ['Inspection notices', a.inspection_email ? esc(a.inspection_email) : null],
  ])}
</section>
<section><h2>Description of work</h2>
<p>${esc(a.description ?? '–')}</p>${a.notes ? `\n<p><b>Notes for staff:</b> ${esc(a.notes)}</p>` : ''}
${permits ? `<p><b>Other permits this project needs:</b> ${permits}</p>` : ''}
</section>
<section><h2>Answers (${esc(permit)} permit)</h2>
<table><tbody>
${answerRows}
</tbody></table>
</section>
<section><h2>Declaration</h2>
${declarationHtml(decl)}
<p class="sign">Owner's signature, if the District asks for one</p>
</section>
<p>Generated ${esc(generatedAt)}.</p>
</body>
</html>
`;
}
