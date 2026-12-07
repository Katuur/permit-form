/**
 * Per-step validation. Pure: returns the problems on a step, each with the id
 * of the control the error summary links to.
 */
import type { CompletenessResult, Evaluation, QuestionField, UploadedFile } from '../rules/contract';
import { MAX_FILES_PER_REQUIREMENT, checkCompleteness } from '../rules/contract';
import { allowedRoles } from '../rules/derive';
import { FIELD_SPECS, MECH_FIELDS, STEPS, isUnsureFollowUp, mechFieldsFor, shownQuestions, specFor, specIn, type StepId } from './fields';
import { contactNeeds } from './contacts';
import { ROLE_LABELS } from './labels';
import { applyHigh, suggestions } from './prefill';
import { ownerIsApplicant, type Compiled, type Draft } from './state';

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
  // What the application uses: the applicant's answers, with high-confidence District-record values filled in.
  const sugg = suggestions(d.parcel, d.values);
  const values = applyHigh(d.values, sugg);
  const asked = shownQuestions(ev, values).map((q) => q.field).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  for (const field of asked) {
    const spec = specIn(field, values);
    if (spec.step !== step || spec.kind === 'handled') continue;
    const val = values[field];
    const target = questionTarget(field);
    const label = spec.label ?? ev.questions.find((q) => q.field === field)?.prompt ?? field;
    // Error messages are instructions ("Enter …", "Answer: …"), not "Question?: choose an answer".
    const name = label.replace(/\s*\([^)]*\)\s*$/, '');
    const example = spec.unit === '$' ? ' in dollars, for example 250000' : spec.integer ? ', for example 2' : spec.unit ? ` in ${spec.unit}, for example 12` : '';
    if (spec.kind === 'number') {
      const optional = spec.optional || isUnsureFollowUp(field, values);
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
      // m2: a District-record value is already showing and only needs "Yes, that's right".
      const shown = sugg[field]?.confidence === 'medium' && !d.expanded.includes(field);
      out.push({ key: field, target, message: shown ? `Confirm or change: ${label}` : spec.kind === 'text' ? `Enter an answer: ${label}` : `Answer: ${label}` });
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
    // Who is applying (moved here from the Project step, workflow audit M16) and whether they may (Table F).
    const ans = compiled.answers;
    if (!v.applicant_role) push('applicant_role', 'applicant_role-0', 'Choose who is applying.');
    else if (!allowedRoles(ans.permit, ans.building_type, ans.work).includes(v.applicant_role)) {
      push(
        v.applicant_role === 'tenant' ? 'tenant-role' : 'applicant_role',
        'applicant_role-0',
        v.applicant_role === 'tenant'
          ? 'A tenant can apply only for commercial, multi-family, institutional or industrial buildings, or tenant improvements. Change who is applying, or change the building or the work on the Permit and work step.'
          : `A ${ROLE_LABELS[v.applicant_role].toLowerCase()} cannot apply for this permit. Choose who is applying.`,
      );
    }
    out.push(...questionProblems('people', d, ev));
    const a = v.applicant ?? { name: '' };
    if (!a.name?.trim()) push('applicant-name', 'applicant-name', "Enter the applicant's full name.");
    if (!a.email?.trim()) push('applicant-email', 'applicant-email', 'Enter an email address for the applicant.');
    else if (!EMAIL_RE.test(a.email.trim())) push('applicant-email', 'applicant-email', 'Check the applicant email. It should look like name@example.com.');
    if (!phoneOk(a.phone) && !phoneOk(a.cell)) push('applicant-phone', 'applicant-phone', 'Enter at least one phone number for the applicant (phone or cell).');
    if (v.applicant_role && v.applicant_role !== 'owner' && !a.address?.trim()) {
      push('applicant-address', 'applicant-address', "Enter the applicant's mailing address. The Registered Owner's Authorization Letter needs it.");
    }
    // M3: an owner applying is owner 1, so their name is checked as the applicant's.
    const ownerMe = ownerIsApplicant(v);
    if (!ownerMe && !(compiled.answers.owners ?? []).some((o) => o.name.trim())) push('owner-0-name', 'owner-0-name', 'Enter the name of at least one registered owner.');
    d.owners.forEach((o, i) => {
      if (ownerMe && i === 0) return;
      if (o.email?.trim() && !EMAIL_RE.test(o.email.trim())) push(`owner-${i}-email`, `owner-${i}-email`, `Check the email for owner ${i + 1}.`);
    });
    // Only the contacts this permit and scope ask for (src/ui/contacts.ts).
    const needs = contactNeeds(compiled.answers, ev);
    const blocks = [
      ['designer', needs.designer],
      ['contractor', needs.contractor],
      ['tenant', needs.tenant],
      ['site_contact', needs.siteContact],
    ] as const;
    for (const [k, need] of blocks) {
      if (!need.shown) continue;
      const label = need.title.toLowerCase();
      if (need.required && !compiled.answers[k]?.name?.trim()) {
        push(
          `${k}-name`,
          `${k}-name`,
          k === 'contractor' && ['EL', 'MECH'].includes(v.permit ?? '') && v.applicant_role === 'owner'
            ? `Enter the name of the ${label} doing the work.${ev.questions.some((q) => q.field === 'homeowner_doing_own_work') ? ' A homeowner doing their own work can say so above.' : ''}`
            : `Enter the name of the ${label}.`,
        );
      }
      // A contact who is the applicant is checked as the applicant (M3).
      const isMe = (k === 'designer' && compiled.answers.designer_is_applicant) || (k === 'contractor' && compiled.answers.contractor_is_applicant);
      const e = isMe ? undefined : v[k]?.email?.trim();
      if (e && !EMAIL_RE.test(e)) push(`${k}-email`, `${k}-email`, `Check the email for the ${label}.`);
    }
    if (needs.contractor.shown && needs.contractor.tradeLicenceRequired && needs.contractor.tradeLicence && !v.contractor?.trade_licence?.trim()) {
      push('contractor-trade', 'contractor-trade', `Enter the contractor's ${lowerFirst(needs.contractor.tradeLicence)}.`);
    }
    // S46 J6: the Field Safety Representative on an electrical permit.
    if (v.permit === 'EL' && needs.contractor.shown && needs.contractor.tradeLicenceRequired) {
      if (!v.contractor?.fsr_name?.trim()) push('fsr-name', 'fsr-name', 'Enter the name of the Field Safety Representative (FSR).');
      if (!v.contractor?.fsr_number?.trim()) push('fsr-number', 'fsr-number', "Enter the FSR's registration number.");
    }
    for (const pro of needs.professionals) {
      const e = v.professionals?.[pro.discipline]?.email?.trim();
      const id = `pro-${pro.discipline}`;
      if (e && !EMAIL_RE.test(e)) push(`${id}-email`, `${id}-email`, `Check the email for the ${pro.title.replace(/ Registered Professional$/, '').toLowerCase()} Registered Professional.`);
    }
    if (needs.inspectionEmail.shown && v.inspection_email?.trim() && !EMAIL_RE.test(v.inspection_email.trim())) {
      push('inspection_email', 'inspection_email', 'Check the email for inspection notices.');
    }
  }

  if (step === 'project') {
    if (!v.permit) push('permit', 'permit-0', 'Choose which permit you are applying for.');
    out.push(...questionProblems('project', d, ev));
    const stop = ev.warnings.find((w) => w.severity === 'stop');
    if (stop) push(`stop-${stop.id}`, `warn-${stop.id}`, stop.message);
  }

  if (step === 'scope') {
    out.push(...questionProblems('scope', d, ev));
    if (compiled.answers.permit && !compiled.answers.description?.trim()) push('description', 'description', 'Describe the work in a sentence or two.');
    // Fee inputs for the parts of the plumbing work that were ticked (so the fee can be estimated).
    const ans = compiled.answers;
    if (ans.permit === 'MECH' && ans.mech_scope && ev.questions.some((q) => q.field === 'mech')) {
      const m = ans.mech ?? {};
      const shown = new Set(mechFieldsFor(ans).map((f) => f.key));
      const need: [string, boolean, string][] = [
        ['fixtures', ans.mech_scope.includes('fixtures'), 'Enter the number of plumbing fixtures.'],
        ['hot_water_input_kbtu', ans.mech_scope.includes('hydronic'), 'Enter the hot water heating input in thousands of BTU/h.'],
        ['repipe_units', ans.mech_scope.includes('repipe'), 'Enter the number of units being re-piped.'],
      ];
      for (const [key, ticked, msg] of need) {
        if (ticked && shown.has(key) && (m as Record<string, unknown>)[key] === undefined && d.badNumbers[`mech.${key}`] === undefined) push(`mech.${key}`, `mech-${key}`, msg);
      }
    }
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
