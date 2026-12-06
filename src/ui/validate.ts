/**
 * Per-step validation. Pure: returns the problems on a step, each with the id
 * of the control the error summary links to.
 */
import type { CompletenessResult, Evaluation, QuestionField, UploadedFile } from '../rules/contract';
import { MAX_FILES_PER_REQUIREMENT, checkCompleteness } from '../rules/contract';
import { FIELD_SPECS, MECH_FIELDS, STEPS, isUnsureFollowUp, specFor, specIn, type StepId } from './fields';
import type { Compiled, Draft } from './state';

export interface Problem {
  key: string;
  message: string;
  /** id of the element to focus. */
  target: string;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function domId(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]/g, '-');
}

export function questionTarget(field: QuestionField): string {
  const kind = specFor(field).kind;
  return kind === 'yn' || kind === 'choice' || kind === 'multi' ? `q-${field}-0` : `q-${field}`;
}

export function fileTarget(docId: string): string {
  return `file-${domId(docId)}`;
}

function phoneOk(s: string | undefined): boolean {
  return (s ?? '').replace(/\D/g, '').length >= 7;
}

function questionProblems(step: StepId, d: Draft, ev: Evaluation): Problem[] {
  const out: Problem[] = [];
  const order = Object.keys(FIELD_SPECS) as QuestionField[];
  const asked = ev.questions.map((q) => q.field).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  for (const field of asked) {
    const spec = specIn(field, d.values);
    if (spec.step !== step || spec.kind === 'handled') continue;
    const val = d.values[field];
    const target = questionTarget(field);
    const label = spec.label ?? ev.questions.find((q) => q.field === field)?.prompt ?? field;
    // Error messages are instructions ("Enter …", "Answer: …"), not "Question?: choose an answer".
    const name = label.replace(/\s*\([^)]*\)\s*$/, '');
    const example = spec.unit === '$' ? ' in dollars, for example 250000' : spec.integer ? ', for example 2' : spec.unit ? ` in ${spec.unit}, for example 12` : '';
    if (spec.kind === 'number') {
      const optional = spec.optional || isUnsureFollowUp(field, d.values);
      if (d.badNumbers[field] !== undefined) {
        const how = /^how many/i.test(name);
        const kind = spec.integer ? 'a whole number' : 'a number';
        out.push({ key: field, target, message: how ? `${name.replace(/\?$/, '')}? Enter ${kind}${example}.` : `Enter the ${lowerFirst(name)} as ${kind}${example}.` });
      } else if (val === undefined) {
        if (!optional) out.push({ key: field, target, message: numberPrompt(name, example) });
      } else if (typeof val === 'number' && val < (spec.min ?? 0)) {
        out.push({ key: field, target, message: `${name}: enter ${spec.min ?? 0} or more.` });
      }
      continue;
    }
    if (spec.optional) continue;
    if (spec.kind === 'check') {
      if (val !== true) out.push({ key: field, target, message: 'Tick the box to confirm you will send the hazardous materials survey.' });
    } else if (spec.kind === 'multi') {
      if (!Array.isArray(val) || val.length === 0) out.push({ key: field, target, message: `Choose at least one answer: ${label}` });
    } else if (val === undefined || val === '') {
      out.push({ key: field, target, message: spec.kind === 'text' ? `Enter an answer: ${label}` : `Answer: ${label}` });
    }
  }
  return out;
}

function lowerFirst(s: string): string {
  return /^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s;
}

function numberPrompt(name: string, example: string): string {
  if (/^how many/i.test(name)) return `${name.replace(/\?$/, '')}? Enter a number${example}.`;
  return `Enter the ${lowerFirst(name)}${example}.`;
}

export interface ValidationContext {
  draft: Draft;
  compiled: Compiled;
  uploads: UploadedFile[];
}

export function validateStep(step: StepId, ctx: ValidationContext): Problem[] {
  const { draft: d, compiled } = ctx;
  const ev = compiled.evaluation;
  const v = d.values;
  const out: Problem[] = [];
  const push = (key: string, target: string, message: string) => out.push({ key, target, message });

  if (step === 'property') {
    if (d.address.manual) {
      if (!d.address.manualStreet.trim()) push('manual-street', 'manual-street', 'Enter the street address of the property.');
    } else if (!d.parcel) {
      if (d.address.label && d.address.rows.length === 1) push('address', 'address-search', 'The property details are still loading. Wait a moment, then continue.');
      else if (d.address.rows.length > 1) push('parcel-pick', 'parcel-pick-0', 'Choose which parcel at this address the work is on.');
      else push('address', 'address-search', 'Search for the property address and choose it from the list, or choose "I can\'t find the address".');
    }
  }

  if (step === 'people') {
    if (!v.applicant_role) push('applicant_role', 'applicant_role-0', 'Choose who is applying.');
    const a = v.applicant ?? { name: '' };
    if (!a.name?.trim()) push('applicant-name', 'applicant-name', "Enter the applicant's full name.");
    if (!a.email?.trim()) push('applicant-email', 'applicant-email', 'Enter an email address for the applicant.');
    else if (!EMAIL_RE.test(a.email.trim())) push('applicant-email', 'applicant-email', 'Check the applicant email. It should look like name@example.com.');
    if (!phoneOk(a.phone) && !phoneOk(a.cell)) push('applicant-phone', 'applicant-phone', 'Enter at least one phone number for the applicant (phone or cell).');
    if (v.applicant_role && v.applicant_role !== 'owner' && !a.address?.trim()) {
      push('applicant-address', 'applicant-address', "Enter the applicant's mailing address. The Registered Owner's Authorization Letter needs it.");
    }
    if (!d.owners.some((o) => o.name.trim())) push('owner-0-name', 'owner-0-name', 'Enter the name of at least one registered owner.');
    d.owners.forEach((o, i) => {
      if (o.email?.trim() && !EMAIL_RE.test(o.email.trim())) push(`owner-${i}-email`, `owner-${i}-email`, `Check the email for owner ${i + 1}.`);
    });
    for (const [k, label] of [['designer', 'architect or designer'], ['contractor', 'contractor'], ['site_contact', 'site contact']] as const) {
      const e = v[k]?.email?.trim();
      if (e && !EMAIL_RE.test(e)) push(`${k}-email`, `${k}-email`, `Check the email for the ${label}.`);
    }
    if (v.inspection_email?.trim() && !EMAIL_RE.test(v.inspection_email.trim())) push('inspection_email', 'inspection_email', 'Check the email for inspection notices.');
    if (ev.questions.some((q) => q.field === 'contractor') && !v.contractor?.name?.trim()) {
      push('contractor-name', 'contractor-name', 'Enter the contractor doing the work. A homeowner doing their own work can say so on the Project step.');
    }
  }

  if (step === 'project') {
    if (!v.permit) push('permit', 'permit-0', 'Choose which permit you are applying for.');
    if (!v.description?.trim()) push('description', 'description', 'Describe the work in a sentence or two.');
    out.push(...questionProblems('project', d, ev));
    if (v.applicant_role === 'tenant' && v.permit === 'BP' && v.building_type && !['multi_family', 'commercial', 'institutional', 'industrial'].includes(v.building_type) && v.work !== 'tenant_improvement') {
      push('tenant-role', 'q-building_type-0', 'A tenant can apply only for commercial, multi-family, institutional or industrial buildings, or tenant improvements. Change the building type, or change who is applying on the Applicant step.');
    }
    const stop = ev.warnings.find((w) => w.severity === 'stop');
    if (stop) push(`stop-${stop.id}`, `warn-${stop.id}`, stop.message);
  }

  if (step === 'scope') {
    out.push(...questionProblems('scope', d, ev));
    if (ev.questions.some((q) => q.field === 'mech')) {
      for (const mf of MECH_FIELDS) {
        if (d.badNumbers[`mech.${mf.key}`] === undefined) continue;
        push(
          `mech.${mf.key}`,
          `mech-${mf.key}`,
          mf.kind === 'list'
            ? `${mf.label}: enter each length as a number, separated by semicolons or spaces, for example 12; 45.`
            : `${mf.label}: enter a number, for example 3.`,
        );
      }
    }
  }

  if (step === 'documents') {
    const c: CompletenessResult = checkCompleteness(ev, ctx.uploads);
    for (const doc of c.missing) push(`doc-${doc.id}`, fileTarget(doc.id), `${doc.name}: upload at least one PDF.`);
    for (const id of c.tooManyFiles) push(`many-${id}`, fileTarget(id), `Upload no more than ${MAX_FILES_PER_REQUIREMENT} files for one document.`);
    if (c.tooLarge) push('too-large', 'documents-list', 'All uploads together are larger than 250 MB. Remove or compress some files.');
  }

  if (step === 'review') {
    if (!d.declaration.truthful) push('decl-truthful', 'decl-truthful', 'Tick the declaration to confirm the information is true and complete.');
    if (!d.declaration.signature.trim()) push('decl-signature', 'decl-signature', 'Type your full name as your signature.');
  }
  return out;
}

export function firstInvalidStep(ctx: ValidationContext): number {
  return STEPS.findIndex((s) => validateStep(s.id, ctx).length > 0);
}
