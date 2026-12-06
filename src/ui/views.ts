/**
 * Step views. Each returns markup (escaped via `html`); app.ts morphs it into
 * the page and handles events through data-* attributes:
 *   data-path="values.applicant.name"  text bound to a draft path
 *   data-field / data-kind             follow-up question inputs
 *   data-action="..."                  buttons
 */
import type {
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
import { FEE_ESTIMATE_LABEL, PERMIT_TYPES } from '../rules/contract';
import type { AddressMatch, ParcelCandidate } from '../data/parcels';
import { attr, html, raw, type Html } from './html';
import { FIELD_SPECS, MECH_FIELDS, SECTIONS, STEPS, specFor, type FieldSpec, type StepId } from './fields';
import {
  DEPARTMENT_LABELS,
  GATE_LABELS,
  NEXT_STEP_WHEN_LABELS,
  PERMIT_HINTS,
  PERMIT_LABELS,
  ROLE_LABELS,
  WHEN_LABELS,
  money,
  plural,
} from './labels';
import type { Compiled, Draft, OwnerKind } from './state';
import { manualAddressText } from './state';
import { domId, fileTarget, type Problem } from './validate';

export interface ViewModel {
  draft: Draft;
  compiled: Compiled;
  uploads: UploadedFile[];
  uploadErrors: Record<string, string[]>;
  problems: Problem[];
  /** Address search UI state. */
  search: { matches: AddressMatch[]; active: number; open: boolean; status: string; loading: boolean; indexFailed: boolean };
  candidates: ParcelCandidate[] | null;
  dataAsOf: string | null;
  packageStatus: { kind: 'ok' | 'error' | 'busy'; text: string } | null;
}

// ------------------------------------------------------------------ small parts

const srcTag = (src: 'form' | 'new') =>
  src === 'form'
    ? html`<span class="src form" title="On the District's current paper application form">DWV form</span>`
    : html`<span class="src new" title="New in the online form">New</span>`;

function errMsg(id: string, msg: string | undefined): Html {
  return msg ? html`<p class="errmsg" id="${id}-err"><span class="sr">Error: </span>${msg}</p>` : raw('');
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
    <label for="${id}">${label}${o.optional ? html` <span class="opt-tag">(optional)</span>` : ''} ${srcTag(o.src ?? 'form')}</label>
    ${o.hint ? html`<div class="hint" id="${hintId}">${o.hint}</div>` : ''}
    ${errMsg(id, o.error)}
    <input type="${o.type ?? 'text'}" id="${id}" data-path="${path}" value="${value ?? ''}" autocomplete="${o.autocomplete ?? 'off'}"${attr('inputmode', o.inputmode, o.inputmode)}${attr('maxlength', o.maxlength, o.maxlength)}${attr('aria-required', !o.optional, 'true')}${attr('aria-invalid', o.error, 'true')}${describedBy(hintId, errId)}>
  </div>`;
}

function personFields(prefix: string, path: string, p: Person | undefined, vm: ViewModel, o: { required?: boolean; address?: boolean; company?: boolean } = {}): Html {
  const val = (k: keyof Person) => (p?.[k] as string | undefined) ?? '';
  const opt = !o.required;
  return html`<div class="row">
      ${textInput(`${prefix}-name`, `${path}.name`, 'Full name', val('name'), { optional: opt, autocomplete: 'off', error: problemFor(vm, `${prefix}-name`) })}
      ${o.company !== false ? textInput(`${prefix}-company`, `${path}.company`, 'Company', val('company'), { optional: true }) : ''}
    </div>
    <div class="row">
      ${textInput(`${prefix}-email`, `${path}.email`, 'Email', val('email'), { type: 'email', optional: opt, error: problemFor(vm, `${prefix}-email`) })}
      ${textInput(`${prefix}-phone`, `${path}.phone`, 'Phone', val('phone'), { type: 'tel', optional: true, error: problemFor(vm, `${prefix}-phone`) })}
      ${textInput(`${prefix}-cell`, `${path}.cell`, 'Cell', val('cell'), { type: 'tel', optional: true })}
    </div>
    ${o.address !== false
      ? html`<div class="row">
          ${textInput(`${prefix}-address`, `${path}.address`, 'Mailing address', val('address'), { optional: true, error: problemFor(vm, `${prefix}-address`) })}
          ${textInput(`${prefix}-postal`, `${path}.postal_code`, 'Postal code', val('postal_code'), { optional: true })}
        </div>`
      : ''}`;
}

function staffBadge(item: Traceable, key: string, labelFor: (f: QuestionField) => string): Html {
  if (!item.staffToConfirm) return raw('');
  const id = `tip-${domId(key)}`;
  const qs = item.questionIds.length ? item.questionIds.join(', ') : 'none listed';
  const unsure = item.unsureAnswers.map(labelFor);
  return html`<span class="tt"><button type="button" class="badge staff" data-action="tip" aria-describedby="${id}"><span aria-hidden="true">?</span> Staff to confirm</button><span role="tooltip" class="tip" id="${id}">District staff need to confirm whether this applies. Open staff questions: ${qs}.${
    unsure.length ? html` Answers you were not sure about: ${unsure.join('; ')}.` : ''
  } Rows: ${item.rowIds.join(', ')}.</span></span>`;
}

function fieldLabel(ev: Evaluation, f: QuestionField): string {
  return specFor(f).label ?? ev.questions.find((q) => q.field === f)?.prompt ?? String(f);
}

// ------------------------------------------------------------------ question controls

function questionControl(q: QuestionItem, vm: ViewModel): Html {
  const { field } = q;
  const spec = specFor(field);
  const label = spec.label ?? q.prompt;
  const value = vm.draft.values[field];
  const error = problemFor(vm, field);
  const hintId = spec.hint ? `q-${field}-hint` : null;
  const errId = error ? `q-${field}-err` : null;
  const src = srcTag(spec.src);
  const hint = spec.hint ? html`<div class="hint" id="${hintId}">${spec.hint}</div>` : '';
  const optTag = spec.optional ? html` <span class="opt-tag">(optional)</span>` : '';

  if (spec.kind === 'yn' || spec.kind === 'choice') {
    const options: { value: string; label: string }[] =
      spec.kind === 'yn'
        ? [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, ...(spec.unsure === false ? [] : [{ value: 'unknown', label: 'Not sure' }])]
        : field === 'approvals_in_hand'
          ? []
          : (spec.options ?? []);
    const cur = value === undefined ? '' : String(value);
    return html`<fieldset class="${spec.kind === 'yn' ? 'yn' : 'qset'}${error ? ' invalid' : ''}" id="qf-${field}"${describedBy(hintId, errId)}>
      <legend class="q">${label}${optTag} ${src}</legend>
      ${hint}${errMsg(`q-${field}`, error)}
      <div class="opts">${options.map(
        (o, i) => html`<label class="opt"><input type="radio" name="q-${field}" id="q-${field}-${i}" data-field="${field}" data-kind="${spec.kind}" value="${o.value}"${attr('checked', cur === o.value)}${attr('aria-invalid', error, 'true')}>${o.label}</label>`,
      )}</div>
    </fieldset>`;
  }
  if (spec.kind === 'multi') {
    const options =
      field === 'approvals_in_hand'
        ? vm.compiled.evaluation.prerequisites.filter((p) => p.gate !== 'beforeWork').map((p) => ({ value: p.id, label: p.name }))
        : (spec.options ?? []);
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
    return html`<div class="f${error ? ' invalid' : ''}" id="qf-${field}">
      <label for="q-${field}">${label}${optTag} ${src}</label>
      ${hint}${errMsg(`q-${field}`, error)}
      <input type="text" id="q-${field}" data-field="${field}" data-kind="${spec.kind}" value="${shown}" autocomplete="off"${attr('inputmode', spec.kind === 'number', spec.integer ? 'numeric' : 'decimal')}${attr('aria-required', !spec.optional, 'true')}${attr('aria-invalid', error, 'true')}${describedBy(hintId, errId)}>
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
    return html`<fieldset class="qset" id="qf-${field}"${describedBy(hintId)}>
      <legend class="q">${label}${optTag} ${src}</legend>${hint}
      <div class="row">${MECH_FIELDS.map((mf) =>
        mf.kind === 'check'
          ? html`<label class="check"><input type="checkbox" id="mech-${mf.key}" data-mech="${mf.key}" data-kind="check"${attr('checked', m[mf.key] === true)}><span>${mf.label}</span></label>`
          : html`<div class="f"><label for="mech-${mf.key}">${mf.label}</label><input type="text" id="mech-${mf.key}" data-mech="${mf.key}" data-kind="${mf.kind}" inputmode="decimal" autocomplete="off" value="${
              Array.isArray(m[mf.key]) ? (m[mf.key] as number[]).join(', ') : m[mf.key] === undefined ? '' : String(m[mf.key])
            }"></div>`,
      )}</div>
    </fieldset>`;
  }
  return raw('');
}

function questionSections(step: 'project' | 'scope', vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const order = Object.keys(FIELD_SPECS) as QuestionField[];
  const qs = ev.questions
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

export function propertyCard(p: Parcel, dataAsOf: string | null): Html {
  const flags: Html[] = [];
  if (p.wildfire_dpa) flags.push(flag('warn', '▲', 'Wildfire hazard development permit area'));
  if (p.foreshore_dpa) flags.push(flag('warn', '▲', 'Foreshore development permit area'));
  if (p.heritage_status === 'register') flags.push(flag('info', '◆', `Heritage: ${p.heritage_status_raw ?? 'on the register'}`));
  else if (p.heritage_status_raw) flags.push(flag('info', '◇', `Heritage inventory: ${p.heritage_status_raw} (not on the register)`));
  if (p.is_strata_unit) flags.push(flag('info', '■', 'Strata lot'));
  if (p.year_built !== null && p.year_built < 1990) flags.push(flag('warn', '▲', `Built ${p.year_built}: a hazardous materials survey is needed for demolition or renovation`));
  if (!flags.length) flags.push(flag('good', '✓', 'No development permit area or heritage listing in the map data'));
  const lot = p.lot_area_m2 === null ? 'Not recorded' : `${Math.round(p.lot_area_m2).toLocaleString('en-CA')} m²${p.is_strata_unit ? ' (whole strata lot)' : ''}`;
  return html`<section class="propcard" aria-labelledby="propcard-h" id="propcard">
    <h2 id="propcard-h">${p.address_label}</h2>
    <dl class="prop">
      <div><dt>Zone</dt><dd>${p.zone_bylaw_url ? html`<a href="${p.zone_bylaw_url}" target="_blank" rel="noopener">${p.zone ?? 'Bylaw'}<span class="sr"> zoning bylaw (opens in a new tab)</span></a>` : (p.zone ?? 'Not recorded')}${p.zoning_class ? html` · ${p.zoning_class}` : ''}</dd></div>
      <div><dt>Lot area</dt><dd class="tabnum">${lot}</dd></div>
      <div><dt>Year built</dt><dd class="tabnum">${p.year_built ?? 'Not in the District record'}</dd></div>
      <div><dt>PID</dt><dd class="tabnum">${p.pid ?? '–'}</dd></div>
      <div><dt>Postal code</dt><dd>${p.postal_code ?? '–'}</dd></div>
      <div><dt>OCP designation</dt><dd>${p.ocp_designation ?? '–'}</dd></div>
      <div><dt>Current use</dt><dd>${p.actual_use ?? '–'}</dd></div>
      <div><dt>Strata</dt><dd>${p.is_strata_unit ? 'Yes, strata lot' : 'No'}</dd></div>
    </dl>
    <p class="hint legal">Legal description: ${p.legal_description ?? '–'}</p>
    <div class="flags">${flags}</div>
    <p class="hint">Property data: District of West Vancouver open map data, as of ${dataAsOf ?? p.data_as_of}. Watercourses, nesting sites and some development permit areas are not in the map data yet, so the form asks about them.</p>
  </section>`;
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
      <div class="hint" id="address-search-hint">Start typing the street number and name, for example 4230 Rockridge Cres. For a unit, type it first: 203-215 14th Street.</div>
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
      <div class="callout info">We could not match this address to a District parcel. You can still apply: staff will confirm the zoning and legal description at pre-screen, and we will ask a few questions the map data would normally answer.</div>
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
      <p><button type="button" class="btn link" id="manual-on" data-action="manual-on">I can't find the address</button></p>`;
  }
  return html`<p class="lede">Start with the property address. We look up the zoning and anything about the lot that changes what you need to submit.</p>
    <fieldset class="sect"><legend>Property</legend>${a.manual ? '' : combobox}${body}</fieldset>`;
}

// ------------------------------------------------------------------ people step

function vPeople(vm: ViewModel): Html {
  const v = vm.draft.values;
  const roleErr = problemFor(vm, 'applicant_role');
  const notOwner = v.applicant_role && v.applicant_role !== 'owner';
  const ev = vm.compiled.evaluation;
  const needsContractor = ev.questions.some((q) => q.field === 'contractor');
  const kinds: [OwnerKind, string][] = [['person', 'A person'], ['company', 'A company'], ['strata', 'A strata corporation']];
  return html`<p class="lede">Tell us who is applying and who owns the property. The District sends updates and inspection notices to the applicant.</p>
  <fieldset class="sect"><legend>Applicant</legend>
    <fieldset class="qset${roleErr ? ' invalid' : ''}" id="applicant_role"${describedBy(roleErr && 'applicant_role-err')}>
      <legend class="q">I am applying as the ${srcTag('form')}</legend>
      ${errMsg('applicant_role', roleErr)}
      <div class="opts">${(Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).map(
        (r, i) => html`<label class="opt"><input type="radio" name="applicant_role" id="applicant_role-${i}" data-path="values.applicant_role" value="${r}"${attr('checked', v.applicant_role === r)}>${ROLE_LABELS[r]}</label>`,
      )}</div>
      <div class="hint">Tenants can apply for commercial and multi-family buildings only.</div>
    </fieldset>
    ${personFields('applicant', 'values.applicant', v.applicant, vm, { required: true })}
    ${notOwner ? html`<div class="callout info">Because you are not the registered owner, every owner must sign a Registered Owner's Authorization letter. You will upload it on the Documents step.</div>` : ''}
  </fieldset>
  <fieldset class="sect" id="owners"><legend>Registered owners</legend>
    <p class="hint">List every owner shown on the land title. All registered owners must sign the owner's authorization.</p>
    ${vm.draft.owners.map(
      (o, i) => html`<fieldset class="owner" id="owner-${i}"><legend>Owner ${i + 1}</legend>
        <fieldset class="qset"><legend class="q">This owner is</legend><div class="opts">${kinds.map(
          ([k, l], j) => html`<label class="opt"><input type="radio" name="owner-${i}-kind" id="owner-${i}-kind-${j}" data-path="owners.${i}.kind" value="${k}"${attr('checked', o.kind === k)}>${l}</label>`,
        )}</div></fieldset>
        ${o.kind === 'company' ? html`<div class="callout info">For a company owner, upload a corporate search showing who has signing authority. The owner's authorization must be signed by a signing officer.</div>` : ''}
        ${o.kind === 'strata' ? html`<div class="callout info">For a strata corporation, upload the AGM minutes naming the strata council members who sign.</div>` : ''}
        ${personFields(`owner-${i}`, `owners.${i}`, o, vm, { required: i === 0 })}
        ${vm.draft.owners.length > 1 ? html`<button type="button" class="btn link" data-action="remove-owner" data-index="${i}">Remove owner ${i + 1}<span class="sr"> ${o.name}</span></button>` : ''}
      </fieldset>`,
    )}
    <p><button type="button" class="btn" data-action="add-owner">Add another owner</button></p>
  </fieldset>
  <fieldset class="sect"><legend>Architect or designer</legend>
    <p class="hint">If one is engaged. Practically always for multi-family and commercial projects.</p>
    ${personFields('designer', 'values.designer', v.designer, vm)}
  </fieldset>
  <fieldset class="sect" id="contractor-block"><legend>Contractor</legend>
    <p class="hint">${needsContractor ? 'Required for this permit: the licensed contractor doing the work.' : 'If known. You can add the contractor before the permit is issued.'}</p>
    ${personFields('contractor', 'values.contractor', v.contractor, vm, { required: needsContractor })}
    <div class="row">
      ${textInput('contractor-licence', 'values.contractor.business_licence', 'West Vancouver or North Shore business licence number', v.contractor?.business_licence, { optional: true })}
      ${textInput('contractor-trade', 'values.contractor.trade_licence', 'Trade licence number (electrical contractor licence or TQ)', v.contractor?.trade_licence, { optional: true })}
    </div>
  </fieldset>
  <fieldset class="sect"><legend>Site contact and notices</legend>
    ${personFields('site_contact', 'values.site_contact', v.site_contact, vm, { address: false, company: false })}
    <div class="row">
      ${textInput('inspection_email', 'values.inspection_email', 'Email for inspection notices', v.inspection_email, { type: 'email', optional: true, hint: 'If different from the applicant.', error: problemFor(vm, 'inspection_email') })}
      ${textInput('mydistrict_access_code', 'values.mydistrict_access_code', 'MyDistrict access code', v.mydistrict_access_code, {
        optional: true,
        inputmode: 'numeric',
        maxlength: 6,
        type: 'password',
        hint: '4 to 6 digits, used to view permit status and book inspections online. Treated like a PIN: it is never saved in your draft or shown again.',
        error: problemFor(vm, 'mydistrict_access_code'),
      })}
    </div>
  </fieldset>`;
}

// ------------------------------------------------------------------ project & scope

function warningList(ws: WarningItem[], ev: Evaluation, title: string, id: string): Html {
  if (!ws.length) return raw('');
  const sev = { stop: 'Stop', warning: 'Important', info: 'Good to know' } as const;
  const cls = { stop: 'bad', warning: 'warn', info: 'info' } as const;
  const order = { stop: 0, warning: 1, info: 2 } as const;
  return html`<section class="warnings" aria-labelledby="${id}"><h2 id="${id}">${title}</h2><ul class="wlist">${[...ws]
    .sort((a, b) => order[a.severity] - order[b.severity])
    .map(
      (w) => html`<li class="callout ${cls[w.severity]}" id="warn-${w.id}" tabindex="-1"><b>${sev[w.severity]}:</b> ${w.message} ${staffBadge(w, `w-${w.id}`, (f) => fieldLabel(ev, f))}</li>`,
    )}</ul></section>`;
}

function vProject(vm: ViewModel): Html {
  const v = vm.draft.values;
  const permitErr = problemFor(vm, 'permit');
  const descErr = problemFor(vm, 'description');
  const ev = vm.compiled.evaluation;
  return html`<p class="lede">This decides which permits, documents and reviews you need. Questions appear only when they matter for your project.</p>
  <fieldset class="sect"><legend>Permit</legend>
    <fieldset class="qset${permitErr ? ' invalid' : ''}" id="permit"${describedBy(permitErr && 'permit-err')}>
      <legend class="q">Which permit are you applying for? ${srcTag('form')}</legend>
      ${errMsg('permit', permitErr)}
      <div class="picklist">${PERMIT_TYPES.map(
        (p, i) => html`<label class="opt block"><input type="radio" name="permit" id="permit-${i}" data-path="values.permit" value="${p}"${attr('checked', v.permit === p)}><span><b>${PERMIT_LABELS[p]}</b><br><span class="hint">${PERMIT_HINTS[p]}</span></span></label>`,
      )}</div>
    </fieldset>
    <div class="f${descErr ? ' invalid' : ''}">
      <label for="description">Description of work ${srcTag('form')}</label>
      <div class="hint" id="description-hint">One or two sentences, for example: New two-storey house with a secondary suite and attached garage.</div>
      ${errMsg('description', descErr)}
      <textarea id="description" data-path="values.description" aria-required="true"${attr('aria-invalid', descErr, 'true')}${describedBy('description-hint', descErr && 'description-err')}>${v.description ?? ''}</textarea>
    </div>
  </fieldset>
  ${questionSections('project', vm)}
  <div id="project-warnings" aria-live="polite">${warningList(ev.warnings.filter((w) => w.severity !== 'info'), ev, 'Check before you continue', 'project-warn-h')}</div>`;
}

function vScope(vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const qs = questionSections('scope', vm);
  return html`<p class="lede">Each answer can add or remove a requirement; the panel ${raw('<span class="wide-only">on the right</span><span class="narrow-only">below</span>')} updates as you go. Choose “Not sure” if you don't know: District staff will confirm.</p>
  ${qs.value.trim() ? qs : html`<p class="callout info">No further questions for this permit. Continue to see the documents you need.</p>`}
  <div id="scope-warnings" aria-live="polite">${warningList(ev.warnings, ev, 'Things to know about your project', 'scope-warn-h')}</div>`;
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
    <p class="hint">These are separate approvals. The building review waits for the ones marked “before you apply”; the permit cannot be issued without the others.</p>
    <ul class="cards" id="prereq-list">${ev.prerequisites.map(
      (p) => html`<li class="item gate" id="pre-${p.id}"><div><b>${p.name}</b> <span class="pill ${p.status === 'obtained' ? 'good' : 'warn'}">${p.status === 'obtained' ? '✓ You have this' : 'Required'}</span> ${staffBadge(p, `pre-${p.id}`, (f) => fieldLabel(ev, f))}</div>
        <div class="why">${p.why}</div>
        <div class="hint"><b>${GATE_LABELS[p.gate]}</b>${p.blocks.length ? ` (blocks: ${p.blocks.map((b) => PERMIT_LABELS[b]).join(', ')})` : ''} · ${DEPARTMENT_LABELS[p.department]}</div></li>`,
    )}</ul>
  </section>`;
}

function fmtSize(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function documentItem(doc: DocumentItem, vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const files = vm.uploads.filter((u) => u.requirementId === doc.id);
  const errs = vm.uploadErrors[doc.id] ?? [];
  const missingErr = problemFor(vm, `doc-${doc.id}`);
  const did = domId(doc.id);
  const inputId = fileTarget(doc.id);
  const canUpload = doc.when !== 'beforeInspection';
  const state = files.length
    ? html`<span class="state ok"><span aria-hidden="true">✓</span> ${plural(files.length, 'file')} added</span>`
    : doc.when === 'application'
      ? html`<span class="state miss">${missingErr ? html`<span class="sr">Error: </span>` : ''}Missing</span>`
      : html`<span class="state later">${doc.when === 'beforeIssuance' ? 'Later: before issuance' : 'Later: before inspection'}</span>`;
  const primary = vm.draft.values.permit;
  return html`<li class="doc${missingErr ? ' missing' : ''}" id="doc-${did}">
    <div class="doc-main">
      <b id="doc-${did}-name">${doc.name}</b> ${staffBadge(doc, `d-${doc.id}`, (f) => fieldLabel(ev, f))}
      <div class="why" id="doc-${did}-why">${doc.why}</div>
      <div class="hint">${WHEN_LABELS[doc.when]} · ${DEPARTMENT_LABELS[doc.department]}${doc.permit !== primary ? ` · for the ${PERMIT_LABELS[doc.permit].toLowerCase()}` : ''}</div>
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
  const groups: [DocumentItem['when'], string, string][] = [
    ['application', 'Upload with your application', 'These must be uploaded before you can download the application package.'],
    ['beforeIssuance', 'Needed before the permit is issued', 'You can upload these now or send them later.'],
    ['beforeInspection', 'Needed before inspections', 'Listed so you know what is coming. Nothing to upload now.'],
  ];
  return html`<p class="lede">This list is built from your answers. Each item says why it is needed. Upload PDF files only, up to 25 MB each.</p>
  ${permitsSection(ev)}
  ${prerequisitesSection(ev)}
  <section class="block" aria-labelledby="docs-h" id="documents-list" tabindex="-1"><h2 id="docs-h">Documents</h2>
    <p class="hint">Files stay in this browser and go only into the package you download. They are not saved in your draft: if you reload the page, add them again.</p>
    ${groups.map(([when, title, hint]) => {
      const docs = ev.documents.filter((d) => d.when === when);
      if (!docs.length) return '';
      return html`<h3>${title}</h3><p class="hint">${hint}</p><ul class="docs">${docs.map((d) => documentItem(d, vm))}</ul>`;
    })}
  </section>`;
}

// ------------------------------------------------------------------ review

function fmtAnswer(f: QuestionField, value: unknown, ev: Evaluation): string {
  if (value === undefined) return 'Not answered';
  const spec: FieldSpec = specFor(f);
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
    html`<tr><th scope="row">${f.name}${f.kind === 'deposit' ? ' (refundable deposit)' : ''} ${staffBadge(f, `f-${f.id}-${f.index ?? 0}`, (q) => fieldLabel(ev, q))}${f.amount === null && f.reason ? html`<span class="hint fee-why">${f.reason}</span>` : ''}</th><td>${payable[f.payable]}</td><td class="num">${f.amount === null ? html`<span class="hint">Not estimated</span>` : money(f.amount)}</td></tr>`;
  const s = ev.feeSummary;
  return html`<section class="block" aria-labelledby="fees-h" id="fees"><h2 id="fees-h">Fee estimate <span class="pill warn">Estimate</span></h2>
    <p class="callout warn" id="fee-label">${FEE_ESTIMATE_LABEL}</p>
    ${ev.fees.length
      ? html`<div class="tablewrap" role="region" aria-labelledby="fees-h" tabindex="0"><table class="fees"><caption class="sr">Estimated fees and deposits</caption>
        <thead><tr><th scope="col">Fee</th><th scope="col">When paid</th><th scope="col" class="num">Estimated amount</th></tr></thead>
        <tbody>${ev.fees.map(row)}</tbody></table></div>
        <dl class="feesum">
          <div><dt>Estimated due with the application</dt><dd class="tabnum">${money(s.application)}</dd></div>
          <div><dt>Estimated due at issuance</dt><dd class="tabnum">${money(s.issuance)}</dd></div>
          <div><dt>Estimated deposits</dt><dd class="tabnum">${money(s.deposits)}</dd></div>
          <div><dt>Estimated fees for separate approvals</dt><dd class="tabnum">${money(s.separatePermits)}</dd></div>
        </dl>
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
  const qs = ev.questions.filter((q) => specFor(q.field).kind !== 'handled').sort((a, b) => order.indexOf(a.field) - order.indexOf(b.field));
  const truthErr = problemFor(vm, 'decl-truthful');
  const sigErr = problemFor(vm, 'decl-signature');
  const ps = vm.packageStatus;
  return html`<p class="lede">Check your answers, then download the application package. This test build does not send anything: the package is a zip file saved to your device.</p>
  <div class="summary">
    ${sumGroup('Property', 0, [
      ['Address', p ? p.address_label : manualAddressText(d.address) || 'Not entered'],
      ['Parcel', p ? `PID ${p.pid ?? '–'}` : 'No parcel matched; staff will confirm'],
      ['Zone', p?.zone ?? null],
      ['Year built', p?.year_built ? String(p.year_built) : null],
    ])}
    ${sumGroup('Applicant and contacts', 1, [
      ['Applying as', v.applicant_role ? ROLE_LABELS[v.applicant_role] : 'Not chosen'],
      ['Applicant', personLine(v.applicant)],
      ...d.owners.filter((o) => o.name.trim()).map((o, i): [string, string] => [`Owner ${i + 1}`, `${personLine(o)}${o.kind === 'company' ? ' (company)' : o.kind === 'strata' ? ' (strata corporation)' : ''}`]),
      ['Designer', personLine(v.designer)],
      ['Contractor', personLine(v.contractor)],
      ['Site contact', personLine(v.site_contact)],
      ['Inspection notices', v.inspection_email],
      ['MyDistrict access code', v.mydistrict_access_code ? 'Entered (not shown)' : null],
    ])}
    ${sumGroup('Project', 2, [
      ['Permit', v.permit ? PERMIT_LABELS[v.permit] : 'Not chosen'],
      ['Description', v.description],
      ...qs.filter((q) => specFor(q.field).step === 'project').map((q): [string, string] => [fieldLabel(ev, q.field), fmtAnswer(q.field, vm.compiled.answers[q.field], ev)]),
    ])}
    ${sumGroup('Scope of work', 3, qs.filter((q) => specFor(q.field).step === 'scope').map((q): [string, string] => [fieldLabel(ev, q.field), fmtAnswer(q.field, vm.compiled.answers[q.field], ev)]))}
    ${sumGroup('Documents', 4, ev.documents.filter((x) => x.when !== 'beforeInspection').map((x): [string, string] => {
      const n = vm.uploads.filter((u) => u.requirementId === x.id).length;
      return [x.name, n ? plural(n, 'file') : x.when === 'application' ? 'Missing' : 'Later'];
    }))}
  </div>
  ${permitsSection(ev)}
  ${prerequisitesSection(ev)}
  <section class="block" aria-labelledby="dept-h"><h2 id="dept-h">Who will review it</h2>
    <ul class="depts">${ev.departments.map((x) => html`<li class="dept">${x.name}</li>`)}</ul>
    <p class="hint">Suggested from your answers; the permit clerk confirms the routing at pre-screen.</p>
  </section>
  ${feeSection(ev)}
  ${warningList(ev.warnings, ev, 'Things to know', 'review-warn-h')}
  ${nextStepsSection(ev)}
  <fieldset class="sect decl"><legend>Declaration</legend>
    <ul class="plain hint"><li>The permit application fee is non-refundable.</li><li>This application is void if a permit is not obtained within 6 months of the date of application.</li>
    <li>Personal information is collected under the Freedom of Information and Protection of Privacy Act to process this application. Questions: Legislative Services, 604-921-3497.</li></ul>
    <div class="f${truthErr ? ' invalid' : ''}">${errMsg('decl-truthful', truthErr)}
      <label class="check"><input type="checkbox" id="decl-truthful" data-path="declaration.truthful"${attr('checked', d.declaration.truthful)} aria-required="true"${attr('aria-invalid', truthErr, 'true')}${describedBy(truthErr && 'decl-truthful-err')}><span>The information in this application is true and complete, and it is made with the knowledge and consent of all registered owners. ${srcTag('form')}</span></label></div>
    <div class="row">${textInput('decl-signature', 'declaration.signature', 'Type your full name as your signature', d.declaration.signature, { error: sigErr, hint: 'Owners still sign the authorization letters themselves.' })}</div>
  </fieldset>
  <section class="block download" aria-labelledby="dl-h"><h2 id="dl-h">Download application package</h2>
    <p>The zip contains a summary you can print, a manifest of your answers and the requirements, and your uploaded PDFs. Nothing is sent to the District.</p>
    <div class="nav-inline"><button type="button" class="btn primary" id="download" data-action="download">Download application package</button>
    <button type="button" class="btn" id="download-draft" data-action="download-incomplete">Download an incomplete package for testing</button></div>
    <div id="package-status" role="status" aria-live="polite" class="${ps ? `callout ${ps.kind === 'ok' ? 'good' : ps.kind === 'error' ? 'bad' : 'info'}` : ''}">${ps?.text ?? ''}</div>
  </section>`;
}

// ------------------------------------------------------------------ frame

export function errorSummary(problems: Problem[]): Html {
  if (!problems.length) return raw('');
  return html`<div class="errsum" id="errsum" role="alert" tabindex="-1" aria-labelledby="errsum-h"><h2 id="errsum-h">There ${problems.length > 1 ? `are ${problems.length} problems` : 'is a problem'} on this step</h2>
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
  return html`<form class="card" id="form" novalidate aria-labelledby="step-title">
    <p class="eyebrow" id="eyebrow">Step ${i + 1} of ${STEPS.length}: ${st.label}</p>
    ${errorSummary(vm.problems)}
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
  return html`<h2 class="rail-head" id="rail-h">Your application</h2><ol aria-labelledby="rail-h">${STEPS.map((s, i) => {
    const attempted = vm.draft.attempted.includes(i);
    const ok = stepOk(i);
    const cls = i === cur ? 'cur' : attempted && !ok ? 'err' : ok && (i < cur || attempted) ? 'done' : '';
    const status = cls === 'cur' ? 'current step' : cls === 'err' ? 'needs attention' : cls === 'done' ? 'complete' : 'not started';
    return html`<li><button type="button" id="rail-${s.id}" class="${cls}" data-action="go" data-step="${i}"${attr('aria-current', i === cur, 'step')}><span class="n" aria-hidden="true">${cls === 'done' ? '✓' : cls === 'err' ? '!' : i + 1}</span><span>${s.label}<span class="sr">, ${status}</span></span></button></li>`;
  })}</ol>
  <div class="toggles"><label class="check small"><input type="checkbox" id="show-sources" data-action="toggle-sources"${attr('checked', vm.draft.showSources)}><span>Show where each question comes from</span></label>
  <button type="button" class="btn link" data-action="start-over">Start a new application</button></div>`;
}

export function asideView(vm: ViewModel): Html {
  const ev = vm.compiled.evaluation;
  const needed = ev.documents.filter((d) => d.when === 'application');
  const have = needed.filter((d) => vm.uploads.some((u) => u.requirementId === d.id));
  const pct = needed.length ? Math.round((have.length / needed.length) * 100) : 0;
  const stops = ev.warnings.filter((w) => w.severity === 'stop');
  const s = ev.feeSummary;
  return html`
  <section class="panel" aria-labelledby="req-h"><h2 id="req-h">Documents</h2>
    <div class="big tabnum">${have.length}<small> of ${needed.length} needed now uploaded</small></div>
    <div class="meter" role="img" aria-label="${have.length} of ${needed.length} documents uploaded"><i style="width:${pct}%"></i></div>
    ${ev.documents.length
      ? html`<ul class="mini" id="aside-docs">${ev.documents.map((d) => {
          const ok = vm.uploads.some((u) => u.requirementId === d.id);
          const later = d.when !== 'application';
          return html`<li><span class="dot ${ok ? 'ok' : later ? '' : 'miss'}" aria-hidden="true">${ok ? '✓' : ''}</span><span>${d.name}<span class="${later ? 'hint' : 'sr'}">${ok ? ' (uploaded)' : later ? (d.when === 'beforeIssuance' ? ' · before issuance' : ' · before inspection') : ' (missing)'}</span>${d.staffToConfirm ? html` <span class="hint">· staff to confirm</span>` : ''}</span></li>`;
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
    <p class="big tabnum">${money(s.application + s.issuance)}<small> estimated permit fees</small></p>
    ${s.deposits ? html`<p class="hint">Plus ${money(s.deposits)} in refundable deposits (estimate).</p>` : ''}
    <p class="hint">${FEE_ESTIMATE_LABEL}</p></section>
  ${stops.length ? html`<section class="panel stop" aria-labelledby="stop-h"><h2 id="stop-h">Stop</h2>${stops.map((w) => html`<p>${w.message}</p>`)}</section>` : ''}
  <div class="panel legend"${attr('hidden', !vm.draft.showSources)}><span class="src form">DWV form</span> On the District's paper form <span class="src new">New</span> Added for the online form</div>`;
}

export function requirementsSummary(ev: Evaluation): string {
  const now = ev.documents.filter((d) => d.when === 'application').length;
  return `${plural(now, 'document')} needed with the application, ${plural(ev.prerequisites.length, 'approval')} needed first, reviewed by ${plural(ev.departments.length, 'department')}.`;
}
