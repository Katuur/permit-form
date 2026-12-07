/**
 * Step views. Each returns markup (escaped via `html`); app.ts morphs it into
 * the page and handles events through data-* attributes:
 *   data-path="values.applicant.name"  text bound to a draft path
 *   data-field / data-kind             follow-up question inputs
 *   data-action="..."                  buttons
 */
import type {
  Answers,
  DocumentItem,
  Evaluation,
  FeeItem,
  Parcel,
  Person,
  QuestionField,
  QuestionItem,
  Traceable,
  UploadedFile,
  WarningItem,
} from '../rules/contract';
import { BUILDING_TYPES, FEE_ESTIMATE_LABEL, PERMIT_TYPES, WORK_TYPES } from '../rules/contract';
import {
  type Derived,
  allowedBuildingTypes,
  allowedDemolitionStructures,
  allowedRoles,
  allowedWork,
  combinableWork,
  deriveFromParcel,
  propertyState,
  tradeWhereOptions,
  workNeedsStaff,
  workTypeConflict,
} from '../rules/derive';
import type { AddressMatch, ParcelCandidate } from '../data/parcels';
import { attr, html, raw, type Html } from './html';
import { type ContactNeed, contactNeeds } from './contacts';
import { FIELD_SPECS, MECH_FIELDS, SECTIONS, STEPS, isUnsureFollowUp, mechFieldsFor, mechRequiredKeys, shownQuestions, specFor, specIn, stepIndex, type FieldSpec, type Option, type StepId } from './fields';
import { type Suggestion, type Suggestions, applyHigh, suggestions } from './prefill';
import {
  BUILDING_TYPE_LABELS,
  DEPARTMENT_LABELS,
  EXISTING_LABELS,
  GATE_LABELS,
  NEXT_STEP_WHEN_LABELS,
  PERMIT_HINTS,
  PERMIT_LABELS,
  ROLE_LABELS,
  WHEN_LABELS,
  WORK_LABELS,
  money,
  plural,
} from './labels';
import type { Compiled, Draft, OwnerKind } from './state';
import { contractorIsApplicant, designerIsApplicant, manualAddressText, ownerIsApplicant } from './state';
import { domId, fileTarget, type Problem } from './validate';

export interface ViewModel {
  draft: Draft;
  compiled: Compiled;
  uploads: UploadedFile[];
  uploadErrors: Record<string, string[]>;
  /** Live problems on the current step (inline messages). */
  problems: Problem[];
  /** Error summary, frozen at the last Continue or Download (GOV.UK pattern). */
  summary: Problem[];
  /** Address search UI state. */
  search: { matches: AddressMatch[]; active: number; open: boolean; status: string; loading: boolean; indexFailed: boolean };
  candidates: ParcelCandidate[] | null;
  dataAsOf: string | null;
  packageStatus: { kind: 'ok' | 'error' | 'busy'; text: string } | null;
}

// ------------------------------------------------------------------ small parts

// Source tags are a visual aid only (explained in the side-panel legend), so they stay out of
// labels' accessible names.
const srcTag = (src: 'form' | 'new') =>
  src === 'form' ? html`<span class="src form" aria-hidden="true">DWV form</span>` : html`<span class="src new" aria-hidden="true">New</span>`;

function errMsg(id: string, msg: string | undefined): Html {
  return msg ? html`<p class="errmsg" id="${id}-err"><span aria-hidden="true">! </span><span class="sr">Error: </span>${msg}</p>` : raw('');
}

function describedBy(...ids: (string | false | null | undefined)[]): Html {
  const list = ids.filter(Boolean).join(' ');
  return list ? html` aria-describedby="${list}"` : raw('');
}

function problemFor(vm: ViewModel, key: string): string | undefined {
  return vm.problems.find((p) => p.key === key)?.message;
}

interface TextOpts {
  type?: string;
  hint?: string;
  optional?: boolean;
  /** Not required on its own, but not marked "(optional)" either (e.g. one of two phone numbers). */
  hideOptional?: boolean;
  autocomplete?: string;
  inputmode?: string;
  src?: 'form' | 'new';
  error?: string;
  maxlength?: number;
}

function textInput(id: string, path: string, label: string, value: string | undefined, o: TextOpts = {}): Html {
  const hintId = o.hint ? `${id}-hint` : null;
  const errId = o.error ? `${id}-err` : null;
  return html`<div class="f${o.error ? ' invalid' : ''}">
    <label for="${id}">${label}${o.optional && !o.hideOptional ? html` <span class="opt-tag">(optional)</span>` : ''} ${srcTag(o.src ?? 'form')}</label>
    ${o.hint ? html`<div class="hint" id="${hintId}">${o.hint}</div>` : ''}
    ${errMsg(id, o.error)}
    <input type="${o.type ?? 'text'}" id="${id}" data-path="${path}" value="${value ?? ''}" autocomplete="${o.autocomplete ?? 'off'}"${attr('inputmode', o.inputmode, o.inputmode)}${attr('maxlength', o.maxlength, o.maxlength)}${attr('aria-required', !o.optional, 'true')}${attr('aria-invalid', o.error, 'true')}${describedBy(hintId, errId)}>
  </div>`;
}

interface PersonOpts {
  required?: boolean;
  address?: boolean;
  company?: boolean;
  /** The mailing address is required (applicant who is not the owner). */
  addressRequired?: boolean;
  /** Why the address is required (walkthrough 2, n14: cite the authorization letter only when it is listed). */
  addressHint?: string;
  /** Autofill tokens for the person using the form (WCAG 1.3.5); everyone else gets autocomplete off. */
  self?: boolean;
  /** m7: a company or strata owner is named as on the land title. */
  nameLabel?: string;
  nameHint?: string;
}

function personFields(prefix: string, path: string, p: Person | undefined, vm: ViewModel, o: PersonOpts = {}): Html {
  const val = (k: keyof Person) => (p?.[k] as string | undefined) ?? '';
  const opt = !o.required;
  // Test build: testers are told not to enter real information, but the tokens are the production ones.
  const ac = (token: string) => (o.self ? token : 'off');
  const phoneErr = problemFor(vm, `${prefix}-phone`);
  const phones = o.required
    ? html`<fieldset class="qset phones${phoneErr ? ' invalid' : ''}" id="${prefix}-phones" aria-describedby="${prefix}-phones-hint${phoneErr ? ` ${prefix}-phone-err` : ''}">
        <legend class="q">Phone</legend>
        <div class="hint" id="${prefix}-phones-hint">Enter at least one phone number.</div>
        ${errMsg(`${prefix}-phone`, phoneErr)}
        <div class="row">
          ${textInput(`${prefix}-phone`, `${path}.phone`, 'Phone', val('phone'), { type: 'tel', optional: true, hideOptional: true, autocomplete: ac('tel') })}
          ${textInput(`${prefix}-cell`, `${path}.cell`, 'Cell', val('cell'), { type: 'tel', optional: true, hideOptional: true, autocomplete: ac('mobile tel') })}
        </div>
      </fieldset>`
    : html`<div class="row">
        ${textInput(`${prefix}-phone`, `${path}.phone`, 'Phone', val('phone'), { type: 'tel', optional: true, autocomplete: ac('tel') })}
        ${textInput(`${prefix}-cell`, `${path}.cell`, 'Cell', val('cell'), { type: 'tel', optional: true, autocomplete: ac('mobile tel') })}
      </div>`;
  return html`<div class="row">
      ${textInput(`${prefix}-name`, `${path}.name`, o.nameLabel ?? 'Full name', val('name'), { optional: opt, autocomplete: o.nameLabel ? 'off' : ac('name'), hint: o.nameHint, error: problemFor(vm, `${prefix}-name`) })}
      ${o.company !== false ? textInput(`${prefix}-company`, `${path}.company`, 'Company', val('company'), { optional: true, autocomplete: ac('organization') }) : ''}
    </div>
    <div class="row">
      ${textInput(`${prefix}-email`, `${path}.email`, 'Email', val('email'), { type: 'email', optional: opt, autocomplete: ac('email'), error: problemFor(vm, `${prefix}-email`) })}
    </div>
    ${phones}
    ${o.address !== false
      ? html`<div class="row">
          ${textInput(`${prefix}-address`, `${path}.address`, 'Mailing address', val('address'), {
            optional: !o.addressRequired,
            autocomplete: ac('street-address'),
            hint: o.addressRequired ? o.addressHint : undefined,
            error: problemFor(vm, `${prefix}-address`),
          })}
          ${textInput(`${prefix}-postal`, `${path}.postal_code`, 'Postal code', val('postal_code'), { optional: true, autocomplete: ac('postal-code') })}
        </div>`
      : ''}`;
}

/**
 * "Staff to confirm" toggletip (a disclosure button and a panel that stays
 * open until Escape, an outside click or focus leaving it; app.ts keeps the
 * open state). The text is for applicants: internal row and question ids are
 * kept out of it and stay in data attributes and in the package manifest.
 */
function staffBadge(item: Traceable, key: string, labelFor: (f: QuestionField) => string): Html {
  if (!item.staffToConfirm) return raw('');
  const id = `tip-${domId(key)}`;
  const unsure = item.unsureAnswers.map(labelFor);
  // M1/M6: the plain reason staff need to check, so step 4 and step 5 say the same thing.
  const notes = item.staffNotes ?? [];
  return html`<span class="tt" data-rows="${item.rowIds.join(' ')}" data-questions="${item.questionIds.join(' ')}"><button type="button" class="badge staff" data-action="tip" aria-expanded="false" aria-controls="${id}"><span aria-hidden="true">?</span> Staff to confirm</button><span class="tip" id="${id}" hidden>District staff will check whether this applies to your project. You don't need to do anything now.${
    notes.length ? html` ${notes.join(' ')}` : ''
  }${unsure.length ? html` You answered “Not sure” to: ${unsure.join('; ')}.` : ''}</span></span>`;
}

function fieldLabel(ev: Evaluation, f: QuestionField, v: Answers = {}): string {
  return specIn(f, v).label ?? ev.questions.find((q) => q.field === f)?.prompt ?? String(f);
}

// ------------------------------------------------------------------ what the records say (workflow audit)

interface FormCtx {
  d: Derived;
  sugg: Suggestions;
  /** The draft values with the high-confidence record values filled in (what the application uses). */
  eff: Answers;
  expanded: (key: string) => boolean;
}

function formCtx(vm: ViewModel): FormCtx {
  const v = vm.draft.values;
  const sugg = suggestions(vm.draft.parcel, v);
  const set = new Set(vm.draft.expanded);
  return { d: deriveFromParcel(vm.draft.parcel), sugg, eff: applyHigh(v, sugg), expanded: (k) => set.has(k) };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The question shows the District-records card instead of its inputs. */
function showsRecordCard(field: QuestionField, sug: Suggestion, vm: ViewModel, fc: FormCtx): boolean {
  if (fc.expanded(field)) return false;
  const typed = (vm.draft.values as Record<string, unknown>)[field];
  return typed === undefined || same(typed, sug.value);
}

function recordCard(field: QuestionField, label: string, sug: Suggestion, vm: ViewModel, src: Html, error: string | undefined): Html {
  const typed = (vm.draft.values as Record<string, unknown>)[field];
  const needsConfirm = sug.confidence === 'medium' && typed === undefined;
  const confirmed = typed !== undefined;
  return html`<div class="f record${error ? ' invalid' : ''}" id="qf-${field}" role="group" aria-labelledby="q-${field}-q">
    <p class="q" id="q-${field}-q">${label} ${src}</p>
    ${errMsg(`q-${field}`, error)}
    <p class="recval"><b id="q-${field}-value">${sug.label}</b> <span class="hint">${confirmed ? 'You confirmed this. ' : ''}${sug.origin === 'answers' ? 'Suggested from your answers' : 'From District records'} (${sug.reason}).</span></p>
    ${needsConfirm
      ? html`<p class="hint" id="q-${field}-ask">Is that right?</p><div class="nav-inline"><button type="button" class="btn" id="q-${field}-0" data-action="confirm-suggestion" data-field="${field}" aria-describedby="q-${field}-q q-${field}-value">Yes, that's right</button><button type="button" class="btn link" data-action="expand" data-key="${field}">No, change it<span class="sr"> (${label})</span></button></div>`
      : html`<button type="button" class="btn link" id="q-${field}-0" data-action="expand" data-key="${field}">Change<span class="sr"> ${label}</span></button>`}
  </div>`;
}

/** Options for the fields the property filters (Tables B, C, D; M2–M6), with the current answer always kept. */
function optionsFor(field: QuestionField, spec: FieldSpec, fc: FormCtx): { options: Option[]; hidden: number; allKey: string | null } {
  const v = fc.eff;
  const cur = (v as Record<string, unknown>)[field];
  const keep = (vals: readonly string[], all: readonly string[], key: string, label: (x: string) => string) => {
    const showAll = fc.expanded(key);
    const list = all.filter((x) => showAll || vals.includes(x) || String(cur) === x);
    return { options: list.map((x) => ({ value: x, label: label(x) })), hidden: all.length - list.length, allKey: key };
  };
  const base = (x: string) => spec.options?.find((o) => o.value === x)?.label ?? x;
  if (field === 'additional_works') {
    // C2: other work that can go on the same building permit, from what the property allows.
    const state = propertyState(fc.d, v.existing_building, v.building_type);
    const allowed = allowedWork(state);
    const list = v.work ? combinableWork(v.work).filter((w) => (allowed.includes(w) && !workTypeConflict(w, v.building_type)) || (Array.isArray(cur) && cur.includes(w))) : [];
    return { options: list.map((x) => ({ value: x, label: WORK_LABELS[x] })), hidden: 0, allKey: null };
  }
  if (field === 'mech_scope') {
    // m9: a grease interceptor is for a commercial kitchen, not a house.
    const house = v.building_type === 'sfd' || v.building_type === 'duplex' || v.building_type === 'coach_house';
    const sel = Array.isArray(cur) ? (cur as string[]) : [];
    return { options: (spec.options ?? []).filter((o) => !(house && o.value === 'grease_interceptor') || sel.includes(o.value)), hidden: 0, allKey: null };
  }
  if (field === 'building_type') {
    // m14: on a vacant lot every building is new, whatever the work answer says so far.
    return keep(allowedBuildingTypes(fc.d.existing === 'none' && v.permit === 'BP' ? 'new' : v.work, fc.d), BUILDING_TYPES, 'building_type:all', (x) => BUILDING_TYPE_LABELS[x as keyof typeof BUILDING_TYPE_LABELS]);
  }
  if (field === 'work' && v.permit === 'BP') {
    const state = propertyState(fc.d, v.existing_building, v.building_type);
    const allowed = allowedWork(state).filter((w) => !workTypeConflict(w, v.building_type));
    const all = WORK_TYPES.filter((w) => w !== 'demolition_only' || cur === 'demolition_only');
    return keep(allowed, all, 'work:all', (x) => {
      // m6: the suite option says whether there is one already.
      const lbl = x === 'secondary_suite' ? (fc.d.hasSuite ? 'Alter the existing secondary suite' : 'Add a secondary suite') : WORK_LABELS[x as keyof typeof WORK_LABELS];
      return workNeedsStaff(x as never, state) ? `${lbl} (staff will confirm)` : lbl;
    });
  }
  if (field === 'trade_where') {
    const opts = tradeWhereOptions(v.permit, v.existing_building ?? fc.d.existing);
    return { options: (spec.options ?? []).filter((o) => opts.includes(o.value as never) || String(cur) === o.value), hidden: 0, allKey: null };
  }
  if (field === 'demolition_structure') {
    const allowed = allowedDemolitionStructures(v.existing_building ?? fc.d.existing);
    return keep(allowed, (spec.options ?? []).map((o) => o.value), 'demolition_structure:all', base);
  }
  return { options: spec.options ?? [], hidden: 0, allKey: null };
}

// ------------------------------------------------------------------ question controls

function questionControl(q: QuestionItem, vm: ViewModel): Html {
  const { field } = q;
  const fc = formCtx(vm);
  const spec = specIn(field, fc.eff);
  const label = spec.label ?? q.prompt;
  const value = (fc.eff as Record<string, unknown>)[field];
  const error = problemFor(vm, field);
  const hintId = spec.hint ? `q-${field}-hint` : null;
  const errId = error ? `q-${field}-err` : null;
  const src = srcTag(spec.src);
  const hint = spec.hint ? html`<div class="hint" id="${hintId}">${spec.hint}</div>` : '';
  const unsureParent = isUnsureFollowUp(field, vm.draft.values);
  const optTag = spec.optional || unsureParent ? html` <span class="opt-tag">(optional)</span>` : '';
  const sug = fc.sugg[field];
  if (sug && showsRecordCard(field, sug, vm, fc)) return recordCard(field, label, sug, vm, src, error);
  const recordNote =
    sug && sug.origin !== 'answers' && !same(value, sug.value)
      ? html`<div class="hint recnote" id="q-${field}-rec">District records: ${sug.label} (${sug.reason}).${
          value === undefined
            ? ''
            : field === 'demolition_structure' && ['garage_carport', 'accessory', 'retaining_wall', 'other'].includes(String(value))
              ? ' The records describe the main building; a garage, shed, wall or other structure is often not recorded.'
              : ' You chose something different, so staff will check it.'
        }</div>`
      : '';

  if (spec.kind === 'yn' || spec.kind === 'choice') {
    const filtered = spec.kind === 'choice' ? optionsFor(field, spec, fc) : { options: [], hidden: 0, allKey: null };
    const options: { value: string; label: string }[] =
      spec.kind === 'yn'
        ? [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, ...(spec.unsure === false ? [] : [{ value: 'unknown', label: 'Not sure' }])]
        : field === 'approvals_in_hand'
          ? []
          : filtered.options;
    const cur = value === undefined ? '' : String(value);
    const more =
      filtered.allKey && filtered.hidden > 0
        ? html`<p class="morelink"><button type="button" class="btn link" id="more-${field}" data-action="expand" data-key="${filtered.allKey}">${field === 'work' ? 'My project isn’t listed' : 'Show other options'}<span class="sr"> (${label})</span></button> <span class="hint">${field === 'work' ? 'Shows every type of work. Staff will check work that District records do not expect for this property.' : 'Shows the options District records do not expect for this property. Staff will check your choice.'}</span></p>`
        : filtered.allKey && fc.expanded(filtered.allKey)
          ? html`<p class="hint" id="all-${field}">Showing all options. Staff will check a choice that District records do not expect for this property.</p>`
          : '';
    return html`<fieldset class="${spec.kind === 'yn' ? 'yn' : 'qset'}${error ? ' invalid' : ''}" id="qf-${field}"${describedBy(hintId, sug && !same(value, sug.value) && `q-${field}-rec`, errId)}>
      <legend class="q">${label}${optTag} ${src}</legend>
      ${hint}${recordNote}${errMsg(`q-${field}`, error)}
      <div class="opts">${options.map(
        (o, i) => html`<label class="opt"><input type="radio" name="q-${field}" id="q-${field}-${i}" data-field="${field}" data-kind="${spec.kind}" value="${o.value}"${attr('checked', cur === o.value)}${attr('aria-invalid', error, 'true')}>${o.label}</label>`,
      )}</div>${more}
    </fieldset>`;
  }
  if (spec.kind === 'multi') {
    const options =
      field === 'approvals_in_hand'
        ? vm.compiled.evaluation.prerequisites.filter((p) => p.gate !== 'beforeWork').map((p) => ({ value: p.id, label: p.name }))
        : field === 'additional_works' || field === 'mech_scope'
          ? optionsFor(field, spec, fc).options
          : (spec.options ?? []);
    if (!options.length && field === 'additional_works') return raw('');
    const cur = new Set(Array.isArray(value) ? (value as string[]) : []);
    return html`<fieldset class="qset${error ? ' invalid' : ''}" id="qf-${field}"${describedBy(hintId, errId)}>
      <legend class="q">${label}${optTag} ${src}</legend>
      ${hint}${errMsg(`q-${field}`, error)}
      <div class="opts">${options.map(
        (o, i) => html`<label class="opt"><input type="checkbox" id="q-${field}-${i}" data-field="${field}" data-kind="multi" value="${o.value}"${attr('checked', cur.has(o.value))}>${o.label}</label>`,
      )}</div>
    </fieldset>`;
  }
  if (spec.kind === 'number' || spec.kind === 'text') {
    const shown = spec.kind === 'number' ? (vm.draft.badNumbers[field] ?? (value === undefined ? '' : String(value))) : ((value as string | undefined) ?? '');
    const unsureHint = unsureParent ? html`<div class="hint" id="q-${field}-unsure">You answered “Not sure” above, so you can leave this blank. Staff will ask you later.</div>` : '';
    return html`<div class="f${error ? ' invalid' : ''}" id="qf-${field}">
      <label for="q-${field}">${label}${optTag} ${src}</label>
      ${hint}${unsureHint}${errMsg(`q-${field}`, error)}
      <input type="text" id="q-${field}" data-field="${field}" data-kind="${spec.kind}" value="${shown}" autocomplete="off"${attr('inputmode', spec.kind === 'number', spec.integer ? 'numeric' : 'decimal')}${attr('aria-required', !spec.optional && !unsureParent, 'true')}${attr('aria-invalid', error, 'true')}${describedBy(hintId, unsureParent && `q-${field}-unsure`, errId)}>
    </div>`;
  }
  if (spec.kind === 'check') {
    return html`<div class="f${error ? ' invalid' : ''}" id="qf-${field}">
      ${errMsg(`q-${field}`, error)}
      <label class="check"><input type="checkbox" id="q-${field}" data-field="${field}" data-kind="check"${attr('checked', value === true)} aria-required="true"${attr('aria-invalid', error, 'true')}${describedBy(errId)}><span>${label} ${src}</span></label>
    </div>`;
  }
  if (spec.kind === 'mech') {
    const m = (vm.draft.values.mech ?? {}) as Record<string, unknown>;
    // P6-1: each quantity says whether it is required, as validation treats it.
    const req = new Set(mechRequiredKeys(fc.eff));
    const anyReq = req.size > 0;
    return html`<fieldset class="qset" id="qf-${field}"${describedBy(hintId)}>
      <legend class="q">${label}${optTag} ${src}</legend>${hint}
      <div class="row">${mechFieldsFor(fc.eff).map((mf) => {
        if (mf.kind === 'check') {
          return html`<label class="check"><input type="checkbox" id="mech-${mf.key}" data-mech="${mf.key}" data-kind="check"${attr('checked', m[mf.key] === true)}><span>${mf.label}</span></label>`;
        }
        const bad = vm.draft.badNumbers[`mech.${mf.key}`];
        const err = problemFor(vm, `mech.${mf.key}`);
        const shown = bad ?? (Array.isArray(m[mf.key]) ? (m[mf.key] as number[]).join('; ') : m[mf.key] === undefined ? '' : String(m[mf.key]));
        const hintM = mf.hint ? html`<div class="hint" id="mech-${mf.key}-hint">${mf.hint}</div>` : '';
        const tag = anyReq && !req.has(mf.key) ? html` <span class="opt-tag">(optional)</span>` : '';
        return html`<div class="f${err ? ' invalid' : ''}"><label for="mech-${mf.key}">${mf.label}${tag}</label>${hintM}${errMsg(`mech-${mf.key}`, err)}<input type="text" id="mech-${mf.key}" data-mech="${mf.key}" data-kind="${mf.kind}" inputmode="decimal" autocomplete="off" value="${shown}"${attr('aria-required', req.has(mf.key), 'true')}${attr('aria-invalid', err, 'true')}${describedBy(mf.hint && `mech-${mf.key}-hint`, err && `mech-${mf.key}-err`)}></div>`;
      })}</div>
    </fieldset>`;
  }
  return raw('');
}

function questionSections(step: 'project' | 'scope', vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const order = Object.keys(FIELD_SPECS) as QuestionField[];
  const qs = shownQuestions(ev, vm.compiled.answers)
    .filter((q) => specFor(q.field).step === step && specFor(q.field).kind !== 'handled')
    .sort((a, b) => order.indexOf(a.field) - order.indexOf(b.field));
  return html`${SECTIONS[step].map((section) => {
    const items = qs.filter((q) => specFor(q.field).section === section);
    if (!items.length) return '';
    return html`<fieldset class="sect" id="sect-${domId(section)}"><legend>${section}</legend><div class="qlist">${items.map((q) => questionControl(q, vm))}</div></fieldset>`;
  })}`;
}

// ------------------------------------------------------------------ property step

function flag(kind: 'warn' | 'info' | 'good', icon: string, text: string): Html {
  return html`<span class="flag ${kind}"><span aria-hidden="true">${icon}</span> ${text}</span>`;
}

/** Only https links from the data are rendered (a stored parcel could carry any scheme). */
function safeHttps(url: string | null): boolean {
  return typeof url === 'string' && /^https:\/\//i.test(url);
}

export function propertyCard(p: Parcel, dataAsOf: string | null): Html {
  const d = deriveFromParcel(p);
  // m4: only an apartment, townhouse or commercial strata unit is part of a larger strata lot.
  const strataUnit = p.is_strata_unit && d.strataKind !== 'bare_land';
  const flags: Html[] = [];
  if (p.wildfire_dpa) flags.push(flag('warn', '▲', 'Wildfire hazard development permit area'));
  if (p.foreshore_dpa) flags.push(flag('warn', '▲', 'Foreshore development permit area'));
  if (p.heritage_status === 'register') flags.push(flag('info', '◆', `Heritage: ${p.heritage_status_raw ?? 'on the register'}`));
  else if (p.heritage_status_raw) flags.push(flag('info', '◇', `Heritage inventory: ${p.heritage_status_raw} (not on the register)`));
  if (p.is_strata_unit) flags.push(flag('info', '■', d.strataKind === 'bare_land' ? 'Bare-land strata lot' : 'Strata lot'));
  if (p.year_built !== null && p.year_built < 1990) flags.push(flag('warn', '▲', `Built ${p.year_built}: a hazardous materials survey is needed for demolition or renovation`));
  if (!flags.length) flags.push(flag('good', '✓', 'No development permit area or heritage listing in the map data'));
  const lot = p.lot_area_m2 === null ? 'Not recorded' : `${Math.round(p.lot_area_m2).toLocaleString('en-CA')} m²${strataUnit ? ' (whole strata lot)' : ''}`;
  const building = d.existing === 'none' ? 'None (vacant land)' : d.existing === 'outbuilding_only' ? 'Outbuilding only' : d.buildingType ? BUILDING_TYPE_LABELS[d.buildingType] : null;
  return html`<section class="propcard" aria-labelledby="propcard-h" id="propcard">
    <h2 id="propcard-h">${p.address_label}</h2>
    <dl class="prop">
      <div><dt>Zone</dt><dd>${safeHttps(p.zone_bylaw_url) ? html`<a href="${p.zone_bylaw_url}" target="_blank" rel="noopener">${p.zone ?? 'Zoning'} zoning rules<span class="sr"> (opens in a new tab)</span></a>` : (p.zone ?? 'Not recorded')}${p.zoning_class ? html` · ${p.zoning_class}` : ''}</dd></div>
      <div><dt>Lot area</dt><dd class="tabnum">${lot}</dd></div>
      <div><dt>Year built</dt><dd class="tabnum">${p.year_built ?? 'Not in the District record'}</dd></div>
      <div><dt>Parcel ID (PID)</dt><dd class="tabnum">${p.pid ?? '–'}</dd></div>
      <div><dt>Postal code</dt><dd>${p.postal_code ?? '–'}</dd></div>
      <div><dt>Community plan designation</dt><dd>${p.ocp_designation ?? '–'}</dd></div>
      <div><dt>Current use</dt><dd>${p.actual_use ?? '–'}</dd></div>
      <div><dt>Strata</dt><dd>${p.is_strata_unit ? (d.strataKind === 'bare_land' ? 'Yes, bare-land strata lot' : 'Yes, strata lot') : 'No'}</dd></div>
      ${building ? html`<div><dt>Building on the lot</dt><dd id="prop-building">${building}${p.year_built ? ` (built ${p.year_built})` : ''} <span class="hint">· used to pre-fill the form</span></dd></div>` : ''}
    </dl>
    ${d.notZoned ? html`<div class="callout warn" id="not-zoned-note"><b>Important:</b> This property is not zoned by the District. It may be on First Nations reserve land, where another authority issues permits. Check with the District before you apply. Staff will confirm.</div>` : ''}
    ${d.parkingStall ? html`<div class="callout info" id="parking-note">This is a parking stall. Choose the building address or the unit the work is in.</div>` : ''}
    ${strataUnit ? html`<div class="callout info" id="strata-note">This is a unit in a strata. Work on the whole building or the outside is normally applied for by the strata corporation, using the building's address.</div>` : ''}
    ${p.is_strata_unit && d.strataKind === 'bare_land' ? html`<div class="callout info" id="strata-note">This is a bare-land strata lot. Your strata bylaws may need strata approval for the work.</div>` : ''}
    <p class="hint legal">Legal description: ${p.legal_description ?? '–'}</p>
    <div class="flags">${flags}</div>
    <p class="hint">Property data: District of West Vancouver open map data, as of ${dataAsOf ?? p.data_as_of}. Watercourses, nesting sites and some development permit areas are not in the map data yet, so the form asks about them.</p>
  </section>`;
}

/** C6, m3: what stands on the lot, from the records, with a way to say the records are wrong. */
function buildingsOnLot(vm: ViewModel): Html {
  const fc = formCtx(vm);
  const rec = fc.d.existing;
  const typed = vm.draft.values.existing_building;
  const open = fc.expanded('existing_building') || (typed !== undefined && typed !== rec) || rec === null;
  if (rec === null && typed === undefined && !fc.expanded('existing_building')) return raw('');
  if (!open && rec !== null) {
    // m3: a condo or commercial unit is not "a house".
    const bt = fc.d.buildingType;
    const recLabel = rec === 'principal' && bt && bt !== 'sfd' && bt !== 'duplex' && bt !== 'coach_house' ? `A building (${BUILDING_TYPE_LABELS[bt].toLowerCase()})` : EXISTING_LABELS[rec];
    return html`<p class="hint" id="existing-building">Buildings on the lot: <b>${recLabel}</b>, from District records. <button type="button" class="btn link" data-action="expand" data-key="existing_building">Something is wrong<span class="sr"> with the buildings on the lot</span></button></p>`;
  }
  const cur = typed ?? rec ?? '';
  return html`<fieldset class="qset" id="existing-building"${describedBy('existing-building-hint')}>
    <legend class="q">What is on the lot now? ${srcTag('new')}</legend>
    <div class="hint" id="existing-building-hint">${rec ? `District records: ${EXISTING_LABELS[rec]}. If you choose something different, staff will check it.` : 'District records do not say.'}</div>
    <div class="opts">${(Object.keys(EXISTING_LABELS) as (keyof typeof EXISTING_LABELS)[]).map(
      (k, i) => html`<label class="opt"><input type="radio" name="existing_building" id="existing_building-${i}" data-path="values.existing_building" value="${k}"${attr('checked', cur === k)}>${EXISTING_LABELS[k]}</label>`,
    )}</div>
  </fieldset>`;
}

function vProperty(vm: ViewModel): Html {
  const d = vm.draft;
  const a = d.address;
  const s = vm.search;
  const err = problemFor(vm, 'address');
  const listId = 'address-results';
  const activeId = s.open && s.matches[s.active] ? `addr-opt-${s.active}` : '';
  const combobox = html`<div class="f combo${err ? ' invalid' : ''}">
      <label for="address-search">Property address ${srcTag('form')}</label>
      <div class="hint" id="address-search-hint">Start typing the street number and name, for example 4230 Rockridge Cres. For a unit, type it first: 203-215 14th Street. Use the up and down arrow keys to choose an address from the list, then press Enter.</div>
      ${errMsg('address-search', err)}
      <input type="text" id="address-search" role="combobox" aria-autocomplete="list" aria-controls="${listId}" aria-expanded="${s.open && s.matches.length ? 'true' : 'false'}"${attr('aria-activedescendant', activeId, activeId)} data-action="address-input" value="${a.query}" autocomplete="off" spellcheck="false" aria-required="true"${attr('aria-invalid', err, 'true')}${describedBy('address-search-hint', 'address-status', err && 'address-search-err')}${attr('disabled', vm.search.indexFailed)}>
      <ul class="listbox" id="${listId}" role="listbox" aria-label="Matching addresses"${attr('hidden', !(s.open && s.matches.length))}>
        ${s.matches.map(
          (m, i) => html`<li role="option" id="addr-opt-${i}" class="${i === s.active ? 'active' : ''}" aria-selected="${i === s.active ? 'true' : 'false'}" data-action="pick-address" data-index="${i}">${m.label}${m.rows.length > 1 ? html` <span class="hint">(${m.rows.length} parcels)</span>` : ''}</li>`,
        )}
      </ul>
      <p class="hint" id="address-status" aria-live="polite">${s.status}</p>
    </div>`;

  let body: Html;
  if (a.manual) {
    body = html`<fieldset class="sect" id="manual-address"><legend>Enter the address yourself</legend>
      <div class="callout info">We could not match this address to a District parcel. You can still apply: staff will confirm the zoning and legal description when they first check your application, and we will ask a few questions the map data would normally answer.</div>
      <div class="row">${textInput('manual-street', 'address.manualStreet', 'Street address', a.manualStreet, { error: problemFor(vm, 'manual-street'), autocomplete: 'street-address' })}</div>
      <div class="row">${textInput('manual-unit', 'address.manualUnit', 'Unit or suite', a.manualUnit, { optional: true })}${textInput('manual-postal', 'address.manualPostal', 'Postal code', a.manualPostal, { optional: true, autocomplete: 'postal-code' })}</div>
      <p><button type="button" class="btn link" data-action="manual-off">Search the address list again</button></p>
    </fieldset>`;
  } else {
    const pickErr = problemFor(vm, 'parcel-pick');
    body = html`
      ${a.unitNote ? html`<div class="callout info" id="unit-note">${a.unitNote}</div>` : ''}
      ${a.rows.length > 1 && vm.candidates
        ? html`<fieldset class="qset${pickErr ? ' invalid' : ''}" id="parcel-pick"${describedBy('parcel-pick-hint', pickErr && 'parcel-pick-err')}>
            <legend class="q">More than one parcel has the address ${a.label ?? ''}. Which one is the work on?</legend>
            <div class="hint" id="parcel-pick-hint">Check the PID or legal description on your property tax notice or land title search.</div>
            ${errMsg('parcel-pick', pickErr)}
            <div class="picklist">${vm.candidates.map(
              (c, i) => html`<label class="opt block"><input type="radio" name="parcel-pick" id="parcel-pick-${i}" data-action="pick-parcel" value="${c.row}"${attr('checked', d.parcel?.row === c.row)}><span><b>PID ${c.pid ?? 'not recorded'}</b><span class="hint"> · Folio ${c.folio ?? '–'}</span><br><span class="hint">${c.legal ?? 'No legal description'}</span></span></label>`,
            )}</div>
          </fieldset>`
        : ''}
      ${d.parcel ? propertyCard(d.parcel, vm.dataAsOf) : ''}
      ${d.parcel ? buildingsOnLot(vm) : ''}
      <p><button type="button" class="btn link" id="manual-on" data-action="manual-on">I can't find the address</button></p>`;
  }
  return html`<p class="lede">Start with the property address. We look up the zoning and anything about the lot that changes what you need to submit.</p>
    <div class="sect">${a.manual ? '' : combobox}${body}</div>`;
}

// ------------------------------------------------------------------ people step

function contactSection(id: string, need: ContactNeed, body: Html): Html {
  if (!need.shown) return raw('');
  // M1: the same "Staff to confirm" as the documents step when the rule behind the contact is unsure.
  const pill = need.required ? html` <span class="pill warn">Required</span>` : need.staffToConfirm ? html` <span class="pill staff">Staff to confirm</span>` : '';
  return html`<fieldset class="sect contact" id="${id}"${describedBy(`${id}-why`)}><legend>${need.title}${pill}</legend>
    <p class="hint why" id="${id}-why">${need.why}</p>
    ${body}
  </fieldset>`;
}

function vPeople(vm: ViewModel): Html {
  const v = vm.draft.values;
  const role = v.applicant_role;
  const notOwner = role && role !== 'owner';
  const ev = vm.compiled.evaluation;
  const needs = contactNeeds(vm.compiled.answers, ev);
  const c = needs.contractor;
  const kinds: [OwnerKind, string][] = [['person', 'A person'], ['company', 'A company'], ['strata', 'A strata corporation']];
  const a0 = vm.compiled.answers;
  // Table F: who can apply for this permit; the current choice always stays visible.
  const roles = allowedRoles(a0.permit, a0.building_type, a0.work);
  const shownRoles = (Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).filter((r) => roles.includes(r) || r === role);
  const roleErr = problemFor(vm, 'applicant_role') ?? problemFor(vm, 'tenant-role');
  const homeownerQ = ev.questions.find((q) => q.field === 'homeowner_doing_own_work');
  const contractorRole = role === 'contractor' || role === 'demolition_contractor';
  const me = contractorIsApplicant(v);
  const ownerMe = ownerIsApplicant(v);
  const designerMe = designerIsApplicant(v);
  const meChoice = (name: string, on: boolean, legend: string) =>
    html`<fieldset class="qset" id="${name.replace(/_/g, '-')}"><legend class="q">${legend}</legend><div class="opts">
      <label class="opt"><input type="radio" name="${name}" id="${name}-0" data-path="values.${name}" data-bool="true" value="true"${attr('checked', on)}>Me (the applicant)</label>
      <label class="opt"><input type="radio" name="${name}" id="${name}-1" data-path="values.${name}" data-bool="true" value="false"${attr('checked', !on)}>Someone else</label>
    </div></fieldset>`;
  const ownerNames: Record<OwnerKind, { nameLabel?: string; nameHint?: string; company?: boolean }> = {
    person: {},
    company: { nameLabel: 'Company name', nameHint: 'As shown on the land title.', company: false },
    strata: { nameLabel: 'Strata corporation name', nameHint: 'As shown on the land title, for example The Owners, Strata Plan LMS1234.', company: false },
  };
  const authNote =
    needs.ownerAuthorization === 'required'
      ? "Because you are not the registered owner, every owner must sign a Registered Owner's Authorization Letter. You will upload it on the Documents step."
      : needs.ownerAuthorization === 'staff'
        ? "Because you are not the registered owner, District staff will tell you if every owner must sign a Registered Owner's Authorization Letter."
        : null;
  return html`<p class="lede">Tell us who is applying and who owns the property. The other contacts depend on the permit and work you chose, and each one says why it is asked.</p>
  <fieldset class="sect" id="who-applying"><legend>Who is applying</legend>
    <fieldset class="qset${roleErr ? ' invalid' : ''}" id="applicant_role"${describedBy(roles.includes('tenant') && 'applicant_role-hint', roleErr && 'applicant_role-err')}>
      <legend class="q">I am applying as the ${srcTag('form')}</legend>
      ${errMsg('applicant_role', roleErr)}
      <div class="opts">${shownRoles.map(
        (r, i) => html`<label class="opt"><input type="radio" name="applicant_role" id="applicant_role-${i}" data-path="values.applicant_role" value="${r}"${attr('checked', role === r)}${attr('aria-invalid', roleErr, 'true')}>${ROLE_LABELS[r]}</label>`,
      )}</div>
      ${roles.includes('tenant') ? html`<div class="hint" id="applicant_role-hint">Tenants can apply only for work in commercial, multi-family, institutional or industrial buildings, or for a tenant improvement.</div>` : ''}
    </fieldset>
    ${notOwner && authNote ? html`<div class="callout info" id="owner-authorization-note">${authNote}</div>` : ''}
    ${homeownerQ ? questionControl(homeownerQ, vm) : ''}
  </fieldset>
  <fieldset class="sect"><legend>Applicant</legend>
    ${personFields('applicant', 'values.applicant', v.applicant, vm, { required: true, self: true, addressRequired: !!notOwner, addressHint: applicantAddressReason(needs.ownerAuthorization) })}
  </fieldset>
  <fieldset class="sect" id="owners"><legend>Registered owners</legend>
    <p class="hint">List every owner shown on the land title.${needs.ownerAuthorization ? " If someone else is applying, every owner signs the Registered Owner's Authorization Letter." : ''}</p>
    ${needs.strataApproval ? html`<div class="callout info" id="strata-approval-note">The unit is in a strata, so the strata corporation must approve the work. You will upload the strata approval letter on the Documents step.</div>` : ''}
    ${vm.draft.owners.map(
      (o, i) => html`<fieldset class="owner" id="owner-${i}"><legend>Owner ${i + 1}</legend>
        ${i === 0 && role === 'owner' ? meChoice('owner_is_applicant', ownerMe, 'Owner 1 is') : ''}
        ${i === 0 && ownerMe
          ? html`<p class="hint" id="owner-me">Your details above are used for owner 1.</p>`
          : html`<fieldset class="qset"><legend class="q">This owner is</legend><div class="opts">${kinds.map(
              ([k, l], j) => html`<label class="opt"><input type="radio" name="owner-${i}-kind" id="owner-${i}-kind-${j}" data-path="owners.${i}.kind" value="${k}"${attr('checked', o.kind === k)}>${l}</label>`,
            )}</div></fieldset>
        ${o.kind === 'company' ? html`<div class="callout info">For a company owner, upload a corporate search showing who has signing authority. The owner's authorization must be signed by a signing officer.</div>` : ''}
        ${o.kind === 'strata' ? html`<div class="callout info">For a strata corporation, upload the AGM minutes naming the strata council members who sign.</div>` : ''}
        ${personFields(`owner-${i}`, `owners.${i}`, o, vm, { required: i === 0, ...ownerNames[o.kind] })}`}
        ${vm.draft.owners.length > 1 ? html`<button type="button" class="btn link" data-action="remove-owner" data-index="${i}">Remove owner ${i + 1}<span class="sr"> ${o.name}</span></button>` : ''}
      </fieldset>`,
    )}
    <p><button type="button" class="btn" data-action="add-owner">Add another owner</button></p>
  </fieldset>
  ${contactSection('tenant-block', needs.tenant, personFields('tenant', 'values.tenant', v.tenant, vm))}
  ${contactSection(
    'designer-block',
    needs.designer,
    html`${role === 'architect_designer' ? meChoice('designer_is_applicant', designerMe, 'The architect or designer is') : ''}
    ${designerMe ? html`<p class="hint" id="designer-me">Your details above are used for the architect or designer.</p>` : personFields('designer', 'values.designer', v.designer, vm, { required: needs.designer.required })}`,
  )}
  ${needs.professionals.length
    ? html`<fieldset class="sect contact" id="professionals-block"><legend>Registered Professionals</legend>
        <p class="hint">Your answers need these Registered Professionals (engineers or other professionals who seal drawings and give letters of assurance). You upload their documents on the Documents step.${needs.coordinatingProfessional ? ' The owner also names one of them as the coordinating Registered Professional on Schedule A.' : ''}</p>
        ${needs.professionals.map(
          (p) => html`<fieldset class="owner" id="pro-${p.discipline}"${describedBy(`pro-${p.discipline}-why`)}><legend>${p.title}</legend>
            <p class="hint why" id="pro-${p.discipline}-why">${p.why}</p>
            ${personFields(`pro-${p.discipline}`, `values.professionals.${p.discipline}`, v.professionals?.[p.discipline], vm, { address: false })}
          </fieldset>`,
        )}
      </fieldset>`
    : ''}
  ${c.homeowner
    ? html`<div class="callout info" id="contractor-homeowner">You said you are a homeowner doing the work yourself, so no contractor is needed.</div>`
    : contactSection(
        'contractor-block',
        c,
        html`${contractorRole ? meChoice('contractor_is_applicant', me, 'The contractor is') : ''}
        ${me ? html`<p class="hint" id="contractor-me">Your details above are used for the contractor. Add the licence numbers below.</p>` : personFields('contractor', 'values.contractor', v.contractor, vm, { required: c.required })}
        <div class="row">
          ${textInput('contractor-licence', 'values.contractor.business_licence', 'West Vancouver or North Shore business licence number', v.contractor?.business_licence, { optional: true })}
          ${c.tradeLicence ? textInput('contractor-trade', 'values.contractor.trade_licence', c.tradeLicence, v.contractor?.trade_licence, { optional: !c.tradeLicenceRequired, error: problemFor(vm, 'contractor-trade') }) : ''}
        </div>
        ${v.permit === 'EL'
          ? html`<fieldset class="qset" id="fsr-block"${describedBy('fsr-hint')}><legend class="q">Field Safety Representative (FSR) ${srcTag('form')}</legend>
              <div class="hint" id="fsr-hint">The FSR responsible for the work, as on the District's electrical permit form.</div>
              <div class="row">
                ${textInput('fsr-name', 'values.contractor.fsr_name', 'FSR name', v.contractor?.fsr_name, { optional: !c.tradeLicenceRequired, error: problemFor(vm, 'fsr-name') })}
                ${textInput('fsr-number', 'values.contractor.fsr_number', 'FSR registration number', v.contractor?.fsr_number, { optional: !c.tradeLicenceRequired, error: problemFor(vm, 'fsr-number') })}
              </div>
              <div class="row">${textInput('fsr-class', 'values.contractor.fsr_class', 'FSR class', v.contractor?.fsr_class, { optional: true, hint: 'For example: Class A, B or C.' })}</div></fieldset>`
          : ''}`,
      )}
  ${needs.siteContact.shown || needs.inspectionEmail.shown
    ? html`<fieldset class="sect contact" id="site-block"><legend>${needs.siteContact.shown ? 'Site contact and notices' : 'Inspection notices'}</legend>
        ${needs.siteContact.shown ? html`<p class="hint why" id="site_contact-why">${needs.siteContact.why}</p>${personFields('site_contact', 'values.site_contact', v.site_contact, vm, { address: false, company: false })}` : ''}
        <div class="row">
          ${textInput('inspection_email', 'values.inspection_email', 'Email for inspection notices', v.inspection_email, { type: 'email', optional: true, hint: needs.inspectionEmail.why.replace(/^Optional: if/, 'If'), error: problemFor(vm, 'inspection_email') })}
        </div>
      </fieldset>`
    : ''}`;
}

// ------------------------------------------------------------------ project & scope

function warningList(ws: WarningItem[], ev: Evaluation, title: string, id: string, v: Answers = {}): Html {
  if (!ws.length) return raw('');
  const sev = { stop: 'Stop', warning: 'Important', info: 'Good to know' } as const;
  const cls = { stop: 'bad', warning: 'warn', info: 'info' } as const;
  const order = { stop: 0, warning: 1, info: 2 } as const;
  return html`<section class="warnings" aria-labelledby="${id}"><h2 id="${id}">${title}</h2><ul class="wlist">${[...ws]
    .sort((a, b) => order[a.severity] - order[b.severity])
    .map(
      (w) => html`<li class="callout ${cls[w.severity]}" id="warn-${w.id}" tabindex="-1"><b>${sev[w.severity]}:</b> ${w.message} ${staffBadge(w, `w-${w.id}`, (f) => fieldLabel(ev, f, v))}</li>`,
    )}</ul></section>`;
}

function vProject(vm: ViewModel): Html {
  const v = vm.draft.values;
  const permitErr = problemFor(vm, 'permit');
  const ev = vm.compiled.evaluation;
  const fc = formCtx(vm);
  const a = vm.compiled.answers;
  const vacantDemo = a.permit === 'DEMO' && (a.existing_building ?? fc.d.existing) === 'none';
  return html`<p class="lede">This decides which permits, documents and reviews you need. Questions appear only when they matter for your project${vm.draft.parcel ? ', and what the District records already say about the property is filled in for you' : ''}.</p>
  <fieldset class="sect"><legend>Permit</legend>
    <fieldset class="qset${permitErr ? ' invalid' : ''}" id="permit"${describedBy(permitErr && 'permit-err')}>
      <legend class="q">Which permit are you applying for? ${srcTag('form')}</legend>
      ${errMsg('permit', permitErr)}
      <div class="picklist">${PERMIT_TYPES.map(
        (p, i) => html`<label class="opt block"><input type="radio" name="permit" id="permit-${i}" data-path="values.permit" value="${p}"${attr('checked', v.permit === p)}><span><b>${PERMIT_LABELS[p]}</b><br><span class="hint">${PERMIT_HINTS[p]}</span></span></label>`,
      )}</div>
    </fieldset>
    ${vacantDemo ? html`<div class="callout info" id="vacant-demo-note">District records show this lot as vacant, so only an accessory building, garage or carport, retaining wall or other structure is listed below. If there is a building on the lot, say so on the Property step (“Something is wrong”).</div>` : ''}
  </fieldset>
  ${questionSections('project', vm)}
  ${a.permit === 'BP' ? html`<p class="hint" id="demo-instead">Only demolishing a building? <button type="button" class="btn link" data-action="switch-demo">Apply for a demolition permit instead</button></p>` : ''}
  <div id="project-warnings">${warningList(ev.warnings.filter((w) => w.severity !== 'info'), ev, 'Check before you continue', 'project-warn-h', a)}</div>`;
}

function vScope(vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const qs = questionSections('scope', vm);
  const v = vm.draft.values;
  const generated = vm.compiled.generatedSummary;
  const edited = typeof v.description === 'string' && v.description.trim() !== '' && v.description !== generated;
  // M11: the applicant edited the description, then changed answers it was written from.
  const stale = edited && typeof v.description_basis === 'string' && v.description_basis !== generated;
  const summary = vm.compiled.answers.permit
    ? html`<fieldset class="sect" id="summary-block"><legend>Summary of work</legend>
        <div class="f">
          <label for="description">Description of work ${srcTag('form')}</label>
          <div class="hint" id="description-hint">We wrote this from your answers. It goes on the application form as the description of work. You can edit it.</div>
          <textarea id="description" data-path="values.description" rows="3"${describedBy('description-hint')}>${v.description ?? generated}</textarea>
          ${stale ? html`<div class="callout warn" id="description-stale">You changed some answers after editing this description. Check that it still describes the work, or use the summary written from your answers.</div>` : ''}
          ${edited ? html`<p><button type="button" class="btn link" data-action="regen-summary">Use the summary written from my answers</button></p>` : ''}
        </div>
        <div class="f">
          <label for="notes">Anything else staff should know? <span class="opt-tag">(optional)</span> ${srcTag('new')}</label>
          <textarea id="notes" data-path="values.notes" rows="3">${v.notes ?? ''}</textarea>
        </div>
      </fieldset>`
    : '';
  return html`<p class="lede">Each answer can add or remove a requirement; the panel ${raw('<span class="wide-only">on the right</span><span class="narrow-only">below</span>')} updates as you go. Where you see “Not sure”, you can choose it if you don't know: District staff will confirm.</p>
  ${qs.value.trim() ? qs : html`<p class="callout info">No further questions for this permit.</p>`}
  ${summary}
  <div id="scope-warnings">${warningList(ev.warnings, ev, 'Things to know about your project', 'scope-warn-h', vm.compiled.answers)}</div>`;
}

// ------------------------------------------------------------------ documents

function permitsSection(ev: Evaluation): Html {
  const role = { primary: 'You are applying for this', related: 'Also needed (separate District permit)', external: 'Not a District permit' } as const;
  return html`<section class="block" aria-labelledby="permits-h"><h2 id="permits-h">Permits you need</h2>
    ${ev.permits.length
      ? html`<ul class="cards" id="permit-list">${ev.permits.map(
          (p) => html`<li class="item" id="permit-${p.id}"><div><b>${p.name}</b> <span class="pill">${role[p.role]}</span> ${staffBadge(p, `p-${p.id}`, (f) => fieldLabel(ev, f))}</div>
            <div class="why">${p.why}</div>
            ${p.department ? html`<div class="hint">Reviewed by ${DEPARTMENT_LABELS[p.department]}</div>` : ''}
            ${p.url ? html`<div><a href="${p.url}" target="_blank" rel="noopener">Apply with Technical Safety BC<span class="sr"> (opens in a new tab)</span></a></div>` : ''}</li>`,
        )}</ul>`
      : html`<p>Choose a permit on the Project step.</p>`}
  </section>`;
}

function prerequisitesSection(ev: Evaluation): Html {
  if (!ev.prerequisites.length) return raw('');
  return html`<section class="block" aria-labelledby="pre-h"><h2 id="pre-h">Approvals needed first</h2>
    <p class="hint">You need these separate approvals too. We won't review your building plans until the ones marked “Must be approved before you apply” are done. The permit can't be issued until the others are done.</p>
    <ul class="cards" id="prereq-list">${ev.prerequisites.map(
      (p) => html`<li class="item gate" id="pre-${p.id}"><div><b>${p.name}</b> <span class="pill ${p.status === 'obtained' ? 'good' : 'warn'}">${p.status === 'obtained' ? '✓ You have this' : 'Required'}</span> ${staffBadge(p, `pre-${p.id}`, (f) => fieldLabel(ev, f))}</div>
        <div class="why">${p.why}</div>
        <div class="hint"><b>${GATE_LABELS[p.gate]}</b>${p.blocks.length ? ` (blocks: ${p.blocks.map((b) => PERMIT_LABELS[b]).join(', ')})` : ''} · ${DEPARTMENT_LABELS[p.department]}</div></li>`,
    )}</ul>
  </section>`;
}

/** Why an applicant who is not the owner gives a mailing address (walkthrough 2, n14). */
export function applicantAddressReason(auth: false | 'required' | 'staff'): string {
  return auth
    ? "Needed because you are not the owner: the owners' authorization letter names you and your address."
    : 'Needed because you are not the owner: the permit application records the applicant’s mailing address.';
}

function fmtSize(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/** Applicant walkthrough 2, P2-1: an application document only "Staff to confirm" never blocks the download. */
export function pendingStaff(doc: DocumentItem): boolean {
  return doc.when === 'application' && doc.staffToConfirm;
}

/** The plain reason a "Staff may ask for these" document is listed. */
function staffReason(doc: DocumentItem): string {
  const notes = doc.staffNotes ?? [];
  return `Staff will tell you if they need this. ${notes.length ? notes.join(' ') : 'District staff have not confirmed that it applies to work like yours.'} You can upload it now if you have it.`;
}

function documentItem(doc: DocumentItem, vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const files = vm.uploads.filter((u) => u.requirementId === doc.id);
  const errs = vm.uploadErrors[doc.id] ?? [];
  const missingErr = problemFor(vm, `doc-${doc.id}`);
  const did = domId(doc.id);
  const inputId = fileTarget(doc.id);
  // C1: the District form this application replaces is written into the package; nothing to upload.
  const canUpload = doc.when !== 'beforeInspection' && doc.when !== 'generated';
  const state = doc.when === 'generated'
    ? html`<span class="state ok"><span aria-hidden="true">✓</span> Included in your package</span>`
    : files.length
    ? html`<span class="state ok"><span aria-hidden="true">✓</span> ${plural(files.length, 'file')} added</span>`
    : doc.when === 'application' && doc.staffToConfirm
      ? html`<span class="state later">Optional: staff may ask</span>`
      : doc.when === 'application'
      ? html`<span class="state miss">${missingErr ? html`<span class="sr">Error: </span>` : ''}Missing</span>`
      : html`<span class="state later">${doc.when === 'beforeIssuance' ? 'Later: before issuance' : 'Later: before inspection'}</span>`;
  const primary = vm.draft.values.permit;
  return html`<li class="doc${missingErr ? ' missing' : ''}" id="doc-${did}">
    <div class="doc-main">
      <b id="doc-${did}-name">${doc.name}</b> ${staffBadge(doc, `d-${doc.id}`, (f) => fieldLabel(ev, f))}
      <div class="why" id="doc-${did}-why">${doc.why}${pendingStaff(doc) ? html` <span class="staff-why">${staffReason(doc)}</span>` : ''}</div>
      <div class="hint">${pendingStaff(doc) ? 'Optional now: send it if staff ask' : WHEN_LABELS[doc.when]} · ${DEPARTMENT_LABELS[doc.department]}${doc.permit !== primary ? ` · for the ${PERMIT_LABELS[doc.permit].toLowerCase()}` : ''}</div>
      ${files.length
        ? html`<ul class="files">${files.map(
            (f) => html`<li><span aria-hidden="true">✓</span> ${f.name} <span class="hint">(${fmtSize(f.size)})</span> <button type="button" class="btn link" data-action="remove-file" data-doc="${doc.id}" data-name="${f.name}">Remove<span class="sr"> ${f.name}</span></button></li>`,
          )}</ul>`
        : ''}
      ${errs.length ? html`<ul class="errmsg-list" id="doc-${did}-errors">${errs.map((e) => html`<li class="errmsg"><span class="sr">Error: </span>${e}</li>`)}</ul>` : ''}
      ${errMsg(`doc-${did}`, missingErr)}
    </div>
    <div class="act">${state}${canUpload
      ? html`<input type="file" class="sr-file" id="${inputId}" data-action="upload" data-doc="${doc.id}" accept="application/pdf,.pdf" multiple${attr('aria-invalid', missingErr, 'true')}${describedBy(`doc-${did}-why`, errs.length > 0 && `doc-${did}-errors`, missingErr && `doc-${did}-err`)}><label class="up" for="${inputId}">${files.length ? 'Add more' : 'Upload PDF'}<span class="sr"> for ${doc.name}</span></label>`
      : ''}</div>
  </li>`;
}

function vDocuments(vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const groups: [(d: DocumentItem) => boolean, string, string][] = [
    [(d) => d.when === 'generated', 'Written from your answers', 'This online form is your application. We write these District forms from your answers and put them in your package, so you do not fill them in or upload them. Staff may still ask you to sign a paper copy.'],
    [(d) => d.when === 'application' && !d.staffToConfirm, 'Upload with your application', 'These must be uploaded before you can download the application package.'],
    [pendingStaff, 'Staff may ask for these', 'The District has not confirmed that these apply to your project. They do not stop you downloading the package. Upload them now if you have them, or wait for staff to tell you.'],
    [(d) => d.when === 'beforeIssuance', 'Needed before the permit is issued', 'You can upload these now or send them later.'],
    [(d) => d.when === 'beforeInspection', 'Needed before inspections', 'Listed so you know what is coming. Nothing to upload now.'],
  ];
  return html`<p class="lede">This list is built from your answers. Each item says why it is needed. Upload PDF files only, up to 25 MB each.</p>
  ${permitsSection(ev)}
  ${prerequisitesSection(ev)}
  <section class="block" aria-labelledby="docs-h" id="documents-list" tabindex="-1"><h2 id="docs-h">Documents</h2>
    <p class="hint">Files stay in this browser and go only into the package you download. They are not saved in your draft: if you reload the page, add them again.</p>
    ${groups.map(([inGroup, title, hint]) => {
      const docs = ev.documents.filter(inGroup);
      if (!docs.length) return '';
      return html`<h3>${title}</h3><p class="hint">${hint}</p><ul class="docs">${docs.map((d) => documentItem(d, vm))}</ul>`;
    })}
  </section>`;
}

// ------------------------------------------------------------------ review

function fmtAnswer(f: QuestionField, value: unknown, ev: Evaluation, v: Answers): string {
  const spec: FieldSpec = specIn(f, v);
  // Walkthrough 2, n7: an optional tick list left blank means none.
  if (value === undefined) return spec.kind === 'multi' && spec.optional ? 'None' : 'Not answered';
  if (spec.kind === 'yn') return value === 'yes' ? 'Yes' : value === 'no' ? 'No' : 'Not sure';
  if (spec.kind === 'check') return value ? 'Confirmed' : 'Not confirmed';
  if (f === 'approvals_in_hand') {
    const ids = value as string[];
    return ids.length ? ids.map((id) => ev.prerequisites.find((p) => p.id === id)?.name ?? id).join('; ') : 'None';
  }
  if (spec.kind === 'multi') {
    const ids = value as string[];
    return ids.length ? ids.map((id) => spec.options?.find((o) => o.value === id)?.label ?? id).join('; ') : 'None';
  }
  if (spec.kind === 'choice') return spec.options?.find((o) => o.value === String(value))?.label ?? String(value);
  if (spec.kind === 'mech') {
    const m = value as Record<string, unknown>;
    const parts = MECH_FIELDS.filter((x) => m[x.key] !== undefined && m[x.key] !== false).map((x) => `${x.label}: ${Array.isArray(m[x.key]) ? (m[x.key] as number[]).join(', ') : m[x.key] === true ? 'yes' : String(m[x.key])}`);
    return parts.join('; ') || 'None';
  }
  if (spec.kind === 'number' && spec.unit === '$') return money(value as number);
  if (spec.kind === 'number' && spec.unit) return `${String(value)} ${spec.unit}`;
  return String(value);
}

function sumGroup(title: string, step: number, rows: [string, string | undefined | null][]): Html {
  const shown = rows.filter((r) => r[1]);
  return html`<section class="sumgrp"><header><h2>${title}</h2><button type="button" class="btn link" data-action="go" data-step="${step}">Change<span class="sr"> ${title.toLowerCase()}</span></button></header>
    <dl>${shown.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl></section>`;
}

function personLine(p: Person | undefined): string {
  if (!p) return '';
  return [p.name, p.company, p.email, p.phone || p.cell, p.address].filter(Boolean).join(' · ');
}

export function feeSection(ev: Evaluation): Html {
  const payable = { application: 'With the application', issuance: 'At issuance', separatePermit: 'With a separate application' } as const;
  const row = (f: FeeItem) =>
    html`<tr><th scope="row">${f.name}${f.kind === 'deposit' ? ' (refundable deposit)' : ''} ${staffBadge(f, `f-${f.id}-${f.index ?? 0}`, (q) => fieldLabel(ev, q))}${f.id === 'F-BP-2' ? html`<span class="hint fee-why">Credited against the permit fee at issuance? Not confirmed by the District.</span>` : ''}${f.amount === null && f.reason ? html`<span class="hint fee-why">${f.reason}</span>` : ''}</th><td>${payable[f.payable]}</td><td class="num">${f.amount === null ? html`<span class="hint">Not estimated</span>` : money(f.amount)}</td></tr>`;
  const s = ev.feeSummary;
  return html`<section class="block" aria-labelledby="fees-h" id="fees"><h2 id="fees-h">Fee estimate <span class="pill warn">Estimate</span></h2>
    <p class="callout warn" id="fee-label">${FEE_ESTIMATE_LABEL}</p>
    ${ev.fees.length
      ? html`<div class="tablewrap" role="region" aria-label="Fee table (scrolls sideways)" tabindex="0"><table class="fees"><caption class="sr">Estimated fees and deposits</caption>
        <thead><tr><th scope="col">Fee</th><th scope="col">When paid</th><th scope="col" class="num">Estimated amount</th></tr></thead>
        <tbody>${ev.fees.map(row)}</tbody></table></div>
        <dl class="feesum">
          <div><dt>Estimated due with the application</dt><dd class="tabnum">${money(s.application)}</dd></div>
          <div><dt>Estimated due at issuance</dt><dd class="tabnum">${money(s.issuance)}</dd></div>
          <div><dt>Estimated deposits</dt><dd class="tabnum">${money(s.deposits)}</dd></div>
          <div><dt>Estimated fees for separate approvals</dt><dd class="tabnum">${money(s.separatePermits)}</dd></div>
        </dl>
        ${ev.fees.some((f) => f.id === 'F-BP-2') ? html`<p class="hint" id="fee-credit-note">The application fee and the permit fee are shown separately and not added together. The District has not confirmed whether the application fee is credited against the permit fee: if it is, the amount due at issuance will be lower than shown.</p>` : ''}
        ${s.unpriced ? html`<p class="hint">${plural(s.unpriced, 'line')} could not be estimated from your answers.</p>` : ''}`
      : html`<p>No fees to estimate yet.</p>`}
  </section>`;
}

function nextStepsSection(ev: Evaluation): Html {
  if (!ev.nextSteps.length) return raw('');
  const whens = Object.keys(NEXT_STEP_WHEN_LABELS) as (keyof typeof NEXT_STEP_WHEN_LABELS)[];
  return html`<section class="block" aria-labelledby="next-h"><h2 id="next-h">What happens next</h2>
    ${whens.map((w) => {
      const items = ev.nextSteps.filter((n) => n.when === w);
      if (!items.length) return '';
      return html`<h3>${NEXT_STEP_WHEN_LABELS[w]}</h3><ul class="plain">${items.map((n) => html`<li>${n.text} ${staffBadge(n, `n-${n.id}`, (f) => fieldLabel(ev, f))}</li>`)}</ul>`;
    })}
  </section>`;
}

function vReview(vm: ViewModel): Html {
  const d = vm.draft;
  const v = d.values;
  const ev = vm.compiled.evaluation;
  const p = d.parcel;
  const order = Object.keys(FIELD_SPECS) as QuestionField[];
  // Contacts as they go into the package: only those this permit and scope ask for.
  const a = vm.compiled.answers;
  const qs = shownQuestions(ev, a).filter((q) => specFor(q.field).kind !== 'handled').sort((x, y) => order.indexOf(x.field) - order.indexOf(y.field));
  const sugg = suggestions(p, v);
  // m8: where each pre-filled value came from.
  const withSource = (f: QuestionField, text: string): string => {
    const src = a.record_sources?.find((r) => r.field === f);
    if (!src) return text;
    if (src.source === 'records') return `${text} (from District records)`;
    if (src.source === 'confirmed') return `${text} (from District records, confirmed by you)`;
    return `${text} (you changed this; District records say: ${sugg[f]?.label ?? src.record})`;
  };
  // M4: the multi-choice answer is what the applicant has engaged, not what the project needs.
  const reviewLabel = (f: QuestionField) => (f === 'registered_professionals' ? 'Registered Professionals you have engaged' : fieldLabel(ev, f, a));
  const row = (q: QuestionItem): [string, string] => [reviewLabel(q.field), withSource(q.field, fmtAnswer(q.field, a[q.field], ev, a))];
  const needs = contactNeeds(a, ev);
  // M5: every contact sub-field entered on step 4.
  const con = a.contractor;
  const conLine = [
    personLine(con),
    a.contractor_is_applicant ? '(the applicant)' : '',
    con?.business_licence ? `Business licence ${con.business_licence}` : '',
    con?.trade_licence ? `${needs.contractor.tradeLicence ?? 'Trade licence'} ${con.trade_licence}` : '',
  ].filter(Boolean).join(' · ');
  const fsr = [con?.fsr_name, con?.fsr_number ? `registration ${con.fsr_number}` : '', con?.fsr_class].filter(Boolean).join(' · ');
  const requiredPros = needs.professionals.length
    ? needs.professionals.map((pro) => `${pro.title}${pro.staffToConfirm ? ' (staff to confirm)' : ''}`).join('; ')
    : null;
  // m3: what stands on the lot, in words that fit the building.
  const lotLabel = (x: NonNullable<Answers['existing_building']>) =>
    x === 'principal' && a.building_type && a.building_type !== 'sfd' && a.building_type !== 'duplex' && a.building_type !== 'coach_house'
      ? `A building (${BUILDING_TYPE_LABELS[a.building_type].toLowerCase()})`
      : EXISTING_LABELS[x];
  const truthErr = problemFor(vm, 'decl-truthful');
  const sigErr = problemFor(vm, 'decl-signature');
  const ps = vm.packageStatus;
  return html`<p class="lede">Check your answers, then download the application package. This test build does not send anything: the package is a zip file saved to your device.</p>
  <div class="summary">
    ${sumGroup('Property', stepIndex('property'), [
      ['Address', p ? p.address_label : manualAddressText(d.address) || 'Not entered'],
      ['Parcel', p ? `PID ${p.pid ?? '–'}` : 'No parcel matched; staff will confirm'],
      ['Zone', p?.zone ?? null],
      ['Year built', p?.year_built ? String(p.year_built) : null],
      ['Buildings on the lot', a.existing_building ? withSource('existing_building', lotLabel(a.existing_building)) : null],
    ])}
    ${sumGroup('Permit and work', stepIndex('project'), [
      ['Permit', v.permit ? PERMIT_LABELS[v.permit] : 'Not chosen'],
      ...qs.filter((q) => specFor(q.field).step === 'project').map(row),
    ])}
    ${sumGroup('Project details', stepIndex('scope'), [
      ...qs.filter((q) => specFor(q.field).step === 'scope').map(row),
      ['Summary of work', a.description],
      ['Notes for staff', a.notes],
    ])}
    ${sumGroup('Applicant and contacts', stepIndex('people'), [
      ['Applying as', v.applicant_role ? ROLE_LABELS[v.applicant_role] : 'Not chosen'],
      ...qs.filter((q) => specFor(q.field).step === 'people').map(row),
      ['Applicant', personLine(a.applicant)],
      // Owners as they go into the package (owner 1 is the applicant when the owner applies).
      ...(a.owners ?? []).map((o, i): [string, string] => {
        const kind = a.owner_is_applicant && i === 0 ? 'person' : d.owners[i]?.kind;
        return [`Owner ${i + 1}`, `${personLine(o)}${a.owner_is_applicant && i === 0 ? ' (the applicant)' : kind === 'company' ? ' (company)' : kind === 'strata' ? ' (strata corporation)' : ''}`];
      }),
      ['Tenant', a.applicant_role === 'tenant' ? null : personLine(a.tenant)],
      [needs.designer.title, `${personLine(a.designer)}${a.designer_is_applicant ? ' (the applicant)' : ''}`.trim() || null],
      ['Registered Professionals this project needs', requiredPros],
      ...needs.professionals.map((pro): [string, string] => [pro.title, personLine(a.professionals?.[pro.discipline]) || 'Not given']),
      [needs.contractor.title, conLine || null],
      ['Field Safety Representative', fsr || null],
      ['Site contact', personLine(a.site_contact)],
      ['Inspection notices', a.inspection_email],
    ])}
    ${sumGroup('Documents', stepIndex('documents'), ev.documents.filter((x) => x.when !== 'beforeInspection').map((x): [string, string] => {
      const n = vm.uploads.filter((u) => u.requirementId === x.id).length;
      return [x.name, x.when === 'generated' ? 'Written from your answers' : n ? plural(n, 'file') : pendingStaff(x) ? 'Not uploaded: staff may ask for it' : x.when === 'application' ? 'Missing' : 'Later'];
    }))}
  </div>
  ${permitsSection(ev)}
  ${prerequisitesSection(ev)}
  <section class="block" aria-labelledby="dept-h"><h2 id="dept-h">Who will review it</h2>
    <ul class="depts">${ev.departments.map((x) => html`<li class="dept">${x.name}</li>`)}</ul>
    <p class="hint">Based on your answers. A permit clerk will confirm which departments review it when they first check your application.</p>
  </section>
  ${feeSection(ev)}
  ${warningList(ev.warnings, ev, 'Things to know', 'review-warn-h', v)}
  ${nextStepsSection(ev)}
  <fieldset class="sect decl"><legend>Declaration</legend>
    <ul class="plain hint"><li>The permit application fee is non-refundable.</li><li>If the permit is not issued within 6 months of applying, this application expires.</li>
    <li>We collect your personal information only to process this application, as allowed by BC's privacy law (the Freedom of Information and Protection of Privacy Act, FOIPPA). Questions: Legislative Services, 604-921-3497.</li></ul>
    <div class="f${truthErr ? ' invalid' : ''}">${errMsg('decl-truthful', truthErr)}
      <label class="check"><input type="checkbox" id="decl-truthful" data-path="declaration.truthful"${attr('checked', d.declaration.truthful)} aria-required="true"${attr('aria-invalid', truthErr, 'true')}${describedBy(truthErr && 'decl-truthful-err')}><span>Everything in this application is true and complete. All registered owners know about this application and agree to it. ${srcTag('form')}</span></label></div>
    <div class="row">${textInput('decl-signature', 'declaration.signature', 'Type your full name as your signature', d.declaration.signature, { error: sigErr, hint: needs.ownerAuthorization ? 'Owners still sign the authorization letters themselves.' : undefined })}</div>
  </fieldset>
  <section class="block download" aria-labelledby="dl-h"><h2 id="dl-h">Download application package</h2>
    <p>The zip contains a summary you can print, a file listing your answers and what you need to provide (with your signed declaration), and your uploaded PDFs. Nothing is sent to the District.</p>
    <p class="hint" id="mydistrict-note">The District's paper form also asks for a MyDistrict access code (4 to 6 digits, used to check permit status and book inspections online). This test build does not ask for it, because nothing is sent to the District. You will set it when you submit your application to the District.</p>
    <div class="nav-inline"><button type="button" class="btn primary" id="download" data-action="download">Download application package</button>
    <button type="button" class="btn" id="download-draft" data-action="download-incomplete">Download an incomplete package for testing</button></div>
    <div id="package-status" role="status" aria-live="polite" class="${ps ? `callout ${ps.kind === 'ok' ? 'good' : ps.kind === 'error' ? 'bad' : 'info'}` : ''}">${ps?.text ?? ''}</div>
  </section>`;
}

// ------------------------------------------------------------------ frame

export function errorSummary(problems: Problem[]): Html {
  if (!problems.length) return raw('');
  // No role=alert: the summary gets focus when it appears, and it is not re-announced while fixing.
  return html`<div class="errsum" id="errsum" tabindex="-1" aria-labelledby="errsum-h"><h2 id="errsum-h">There ${problems.length > 1 ? `are ${problems.length} problems` : 'is a problem'} on this step</h2>
    <ul>${problems.map((p) => html`<li><a href="#${p.target}" data-action="focus" data-target="${p.target}">${p.message}</a></li>`)}</ul></div>`;
}

export function stepView(step: StepId, vm: ViewModel): Html {
  switch (step) {
    case 'property':
      return vProperty(vm);
    case 'people':
      return vPeople(vm);
    case 'project':
      return vProject(vm);
    case 'scope':
      return vScope(vm);
    case 'documents':
      return vDocuments(vm);
    case 'review':
      return vReview(vm);
  }
}

export function formView(vm: ViewModel): Html {
  const i = vm.draft.step;
  const st = STEPS[i] ?? STEPS[0]!;
  const last = i === STEPS.length - 1;
  const pct = Math.round(((i + 1) / STEPS.length) * 100);
  return html`<form class="card" id="form" novalidate aria-labelledby="step-title" data-step="${st.id}">
    <div class="card-progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
    <p class="eyebrow" id="eyebrow"><span class="step-ico" aria-hidden="true"></span>Step ${i + 1} of ${STEPS.length}: ${st.label}</p>
    ${errorSummary(vm.summary)}
    <h1 id="step-title" tabindex="-1">${st.title}</h1>
    <div id="step-${st.id}" class="step">${stepView(st.id, vm)}</div>
    <div class="nav" id="form-nav">
      <button type="button" class="btn" id="back" data-action="back"${attr('disabled', i === 0)}>Back</button>
      <div class="nav-inline">
        <button type="button" class="btn" id="save-draft" data-action="save">Save draft</button>
        ${last ? '' : html`<button type="submit" class="btn primary" id="continue">Continue</button>`}
      </div>
    </div>
  </form>`;
}

export function railView(vm: ViewModel, stepOk: (i: number) => boolean): Html {
  const cur = vm.draft.step;
  return html`<p class="rail-head" id="rail-h">Your application</p><ol aria-labelledby="rail-h">${STEPS.map((s, i) => {
    const attempted = vm.draft.attempted.includes(i);
    const ok = stepOk(i);
    const cls = i === cur ? 'cur' : attempted && !ok ? 'err' : ok && (i < cur || attempted) ? 'done' : '';
    const status = cls === 'cur' ? 'current step' : cls === 'err' ? 'needs attention' : cls === 'done' ? 'complete' : 'not started';
    return html`<li><button type="button" id="rail-${s.id}" class="${cls}" data-action="go" data-step="${i}"${attr('aria-current', i === cur, 'step')}><span class="n" aria-hidden="true">${cls === 'done' ? '✓' : cls === 'err' ? '!' : i + 1}</span><span>${s.label}${i === cur ? '' : html`<span class="sr">, ${status}</span>`}</span></button></li>`;
  })}</ol>
  <div class="toggles"><label class="check small"><input type="checkbox" id="show-sources" data-action="toggle-sources"${attr('checked', vm.draft.showSources)}><span>Show where each question comes from</span></label>
  <button type="button" class="btn link" data-action="start-over">Start a new application</button></div>`;
}

export function asideView(vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const needed = ev.documents.filter((d) => d.when === 'application' && !d.staffToConfirm);
  const have = needed.filter((d) => vm.uploads.some((u) => u.requirementId === d.id));
  const pct = needed.length ? Math.round((have.length / needed.length) * 100) : 0;
  const stops = ev.warnings.filter((w) => w.severity === 'stop');
  const s = ev.feeSummary;
  return html`
  <section class="panel" aria-labelledby="req-h"><h2 id="req-h">Your document checklist</h2>
    <div class="big tabnum">${have.length}<small> of ${needed.length} needed now uploaded</small></div>
    <div class="meter" role="img" aria-label="${have.length} of ${needed.length} documents uploaded"><i style="width:${pct}%"></i></div>
    ${ev.documents.length
      ? html`<ul class="mini" id="aside-docs">${ev.documents.map((d) => {
          const gen = d.when === 'generated';
          const ok = gen || vm.uploads.some((u) => u.requirementId === d.id);
          const staff = pendingStaff(d);
          const later = d.when !== 'application' || staff;
          const tag = gen ? html`<span class="hint"> · written from your answers</span>` : ok ? html`<span class="sr"> (uploaded)</span>` : staff ? html`<span class="hint"> · staff may ask</span>` : later ? html`<span class="hint"> · ${d.when === 'beforeIssuance' ? 'later, before issuance' : 'later, before inspection'}</span>` : html`<span class="miss-text"> · missing</span>`;
          return html`<li><span class="dot ${ok ? 'ok' : later ? '' : 'miss'}" aria-hidden="true">${ok ? '✓' : ''}</span><span>${d.name}${tag}${d.staffToConfirm && !staff ? html` <span class="hint">· staff to confirm</span>` : ''}</span></li>`;
        })}</ul>`
      : html`<p class="hint">Choose a permit and answer the project questions to see your list.</p>`}
  </section>
  ${ev.prerequisites.length
    ? html`<section class="panel" aria-labelledby="gate-h"><h2 id="gate-h">Approvals first</h2><ul class="mini">${ev.prerequisites.map(
        (p) => html`<li><span class="dot ${p.status === 'obtained' ? 'ok' : 'gate'}" aria-hidden="true">${p.status === 'obtained' ? '✓' : ''}</span><span>${p.name}<span class="hint"> · ${p.status === 'obtained' ? 'you have this' : GATE_LABELS[p.gate].toLowerCase()}</span></span></li>`,
      )}</ul></section>`
    : ''}
  <section class="panel" aria-labelledby="rev-h"><h2 id="rev-h">Reviewed by</h2>${ev.departments.length
    ? html`<ul class="mini">${ev.departments.map((x) => html`<li><span class="dot rev" aria-hidden="true"></span><span>${x.name}</span></li>`)}</ul>`
    : html`<p class="hint">Not known yet.</p>`}</section>
  <section class="panel" aria-labelledby="fee-h"><h2 id="fee-h">Fees <span class="pill warn">Estimate</span></h2>
    ${ev.fees.length
      ? html`<dl class="feesum mini-fees" id="aside-fees">
        <div><dt>Due with the application</dt><dd class="tabnum">${money(s.application)}</dd></div>
        <div><dt>Due at issuance</dt><dd class="tabnum">${money(s.issuance)}</dd></div>
      </dl>
    ${ev.fees.some((f) => f.id === 'F-BP-2') ? html`<p class="hint" id="aside-fee-credit">The District has not confirmed whether the application fee is credited against the permit fee, so these are not added together.</p>` : ''}
    ${s.deposits ? html`<p class="hint">Plus ${money(s.deposits)} in refundable deposits (estimate).</p>` : ''}
    <p class="hint">${FEE_ESTIMATE_LABEL}</p>`
      : html`<p class="hint" id="fee-empty">Choose a permit and answer the project questions to see an estimate.</p>`}</section>
  ${stops.length ? html`<section class="panel stop" aria-labelledby="stop-h"><h2 id="stop-h">Stop</h2>${stops.map((w) => html`<p>${w.message}</p>`)}</section>` : ''}
  <div class="panel legend"${attr('hidden', !vm.draft.showSources)}><span class="src form">DWV form</span> On the District's paper form <span class="src new">New</span> Added for the online form</div>`;
}

export interface RequirementCounts {
  documents: number;
  approvals: number;
  warnings: number;
}

/** Counts the app compares to announce what changed (not the totals). */
export function requirementCounts(ev: Evaluation): RequirementCounts {
  return {
    documents: ev.documents.filter((d) => d.when === 'application').length,
    approvals: ev.prerequisites.length,
    warnings: ev.warnings.filter((w) => w.severity !== 'info').length,
  };
}
