/**
 * `evaluate` (RULES-CONTRACT.md §1–§10): runs the per-area rule modules in
 * phase order and turns the collected contributions into output items.
 */
import type {
  Answers,
  DepartmentId,
  DepartmentItem,
  DocumentId,
  DocumentItem,
  Evaluation,
  NextStepItem,
  Parcel,
  PermitItem,
  PermitType,
  PrerequisiteItem,
  RowId,
  WarningItem,
} from './contract';
import { DISCLAIMER, FEE_SCHEDULE } from './constants';
import { additionalWorks } from './derive';
import { mergeEvaluations } from './merge';
import { DEPARTMENT_NAMES, NEXT_INFO, PERMIT_NAMES, PRE_NAMES, WARN_TEXT, docInfo } from './catalogue';
import { common } from './common';
import { demolition } from './demolition';
import { expandScopes, homeWarrantyRoute, makeCtx, Out, trace, type Ctx } from './engine';
import { computeFees, summarize } from './fees';
import { mfcTi } from './mfc-ti';
import type { RuleModule } from './module';
import { prerequisites } from './prerequisites';
import { computeQuestions } from './questions';
import { records } from './records';
import { registeredProfessionals } from './rp';
import { sanitizeAnswers } from './sanitize';
import { sfd } from './sfd';
import { smallWorks } from './small-works';
import { trades } from './trades';

const MODULES: RuleModule[] = [prerequisites, common, sfd, smallWorks, demolition, mfcTi, trades, registeredProfessionals, records];

const PRIMARY_ROWS: Record<PermitType, RowId[]> = {
  BP: ['BP-ALL-001'],
  DEMO: ['DEMO-001'],
  EL: ['EL-001'],
  MECH: ['MECH-001'],
  SPR: ['MECH-001', 'SPR-001', 'SPR-003'],
};

/** Which permit application a document belongs to (§4 "Permit" column). */
function documentPermit(id: DocumentId, c: Ctx, out: Out): PermitType {
  const primary: PermitType = c.permit ?? 'BP';
  if (id.startsWith('rp:')) return c.isSPR ? 'SPR' : 'BP';
  switch (id) {
    case 'arborist-report':
      return c.isDEMO ? 'DEMO' : 'BP';
    case 'title-search':
    case 'construction-fire-safety-plan':
    case 'site-survey':
    case 'esc-plan':
      return c.separateDemo ? 'DEMO' : 'BP';
    case 'owner-authorization':
    case 'corporate-search':
    case 'strata-agm-minutes':
    case 'hazmat-survey':
    case 'hazmat-clearance-letter':
      return primary;
    case 'infiltration-design':
    case 'dry-well-design':
      return c.isMECH ? 'MECH' : 'BP';
    case 'geothermal-schedules':
    case 'ocean-geothermal-approval':
      // CONTRACT-ISSUES #6: MECH when a MECH permit (primary or related) is in the project, else BP.
      return c.isMECH || out.permits.has('MECH') ? 'MECH' : 'BP';
    case 'demolition-application-form':
    case 'housing-form-demolition':
    case 'housing-form-mf-demolition':
    case 'demolition-scope-of-work':
      return 'DEMO';
    case 'electrical-application-form':
    case 'electrical-declaration':
    case 'electrical-site-plan':
    case 'load-calculation':
      return 'EL';
    case 'mechanical-application-form':
    case 'mechanical-schematics':
    case 'mechanical-letter-of-assurance':
      return c.isSPR ? 'SPR' : 'MECH';
    case 'hydronic-design':
    case 'homeowner-competency':
      return 'MECH';
    case 'sprinkler-drawings':
      return 'SPR';
    default:
      return 'BP';
  }
}

const PLANNING_PREREQS = ['PRE-WF', 'PRE-FS', 'PRE-ENV', 'PRE-CH', 'PRE-DUP', 'PRE-FC', 'PRE-HER-LC', 'PRE-UL', 'PRE-DVP'] as const;

/**
 * §2.5 (applicant review C2): a building permit with several types of work is evaluated once per work
 * and the results are merged (the union of the requirements; see merge.ts).
 */
export function evaluateRules(P: Parcel | null, input: Answers): Evaluation {
  // Never trust the shape of stored answers (§2.2): bad lists, objects and negative numbers are dropped.
  const A = sanitizeAnswers(input);
  const extra = additionalWorks(A.permit, A.work, A.additional_works);
  if (!extra.length) return evaluateOne(P, A);
  const works = [A.work!, ...extra];
  return mergeEvaluations(works.map((work) => ({ work, ev: evaluateOne(P, { ...A, work }) })));
}

/** Requirements for one type of work. */
function evaluateOne(P: Parcel | null, input: Answers): Evaluation {
  const A = expandScopes(input);
  const c = makeCtx(P, A);
  const out = new Out();

  // Primary permit (§3).
  if (c.permit) {
    for (const row of PRIMARY_ROWS[c.permit]) {
      out.permit(c.permit, row, [], { role: 'primary', department: c.permit === 'SPR' ? 'fire' : 'permits_inspections' });
    }
  }

  for (const m of MODULES) m.permits?.(c, out);
  for (const m of MODULES) m.prerequisites?.(c, out);
  for (const m of MODULES) m.documents?.(c, out);
  for (const m of MODULES) m.guidance?.(c, out);

  // ---- permits
  const permits: PermitItem[] = [...out.permits.map.entries()].map(([id, b]) => {
    const external = b.meta.role === 'external';
    const item: PermitItem = {
      id,
      ...PERMIT_NAMES[id],
      role: b.meta.role,
      issuer: external ? 'technical_safety_bc' : 'district',
      department: b.meta.department,
      ...trace(b.contribs, b.context),
    };
    if (id === 'TSBC_GAS') item.url = 'https://www.technicalsafetybc.ca/';
    return item;
  });

  // ---- prerequisites
  const inHand = A.approvals_in_hand ?? [];
  const prerequisitesOut: PrerequisiteItem[] = [...out.pres.map.entries()].map(([id, b]) => ({
    id,
    ...PRE_NAMES[id],
    status: inHand.includes(id) ? 'obtained' : 'required',
    gate: b.meta.gate,
    blocks: b.meta.blocks,
    department: id === 'PRE-ENV' || id === 'PRE-TREE' ? 'environment' : id === 'PRE-CREEK' ? 'land_development' : 'planning',
    ...trace(b.contribs, b.context),
  }));

  // ---- documents
  const planningAll = PLANNING_PREREQS.filter((p) => out.pres.has(p)).every((p) => inHand.includes(p));
  const documents: DocumentItem[] = [...out.docs.map.entries()].map(([id, b]) => {
    const info = docInfo(id, { mfcForm: c.MFC_FORM, homeWarranty: homeWarrantyRoute(A) });
    return {
      id,
      name: info.name,
      why: info.why,
      when: id === 'planning-approvals' ? (planningAll ? 'application' : 'beforeIssuance') : info.when,
      permit: documentPermit(id, c, out),
      department: info.department,
      ...trace(b.contribs, b.context),
    };
  });

  // ---- fees
  const fees = computeFees(c, out);

  // ---- warnings and next steps
  const warnings: WarningItem[] = [...out.warns.map.entries()].map(([id, b]) => ({
    id,
    severity: b.meta.severity,
    message: WARN_TEXT[id],
    ...trace(b.contribs, b.context),
  }));
  const nextSteps: NextStepItem[] = [...out.nexts.map.entries()].map(([id, b]) => ({
    id,
    when: NEXT_INFO[id].when,
    text: NEXT_INFO[id].text,
    ...trace(b.contribs, b.context),
  }));

  return {
    permits,
    documents,
    prerequisites: prerequisitesOut,
    departments: departmentsFor(permits, prerequisitesOut, documents),
    questions: computeQuestions(c, out),
    fees,
    feeSummary: summarize(fees),
    warnings,
    nextSteps,
    meta: { dataAsOf: P?.data_as_of ?? null, feeSchedule: FEE_SCHEDULE, disclaimer: DISCLAIMER },
  };
}


/** §7: the departments that review the permits, prerequisites and documents. */
export function departmentsFor(permits: PermitItem[], prerequisites: PrerequisiteItem[], documents: DocumentItem[]): DepartmentItem[] {
  const deps = new Map<DepartmentId, RowId[]>();
  const route = (d: DepartmentId | null, rows: RowId[]) => {
    if (!d) return;
    const r = deps.get(d) ?? [];
    for (const x of rows) if (!r.includes(x)) r.push(x);
    deps.set(d, r);
  };
  for (const p of permits) route(p.department, p.rowIds);
  for (const p of prerequisites) route(p.department, p.rowIds);
  for (const d of documents) route(d.department, d.rowIds);
  if (permits.some((p) => p.issuer === 'district')) route('permits_inspections', []);
  return [...deps.entries()].map(([id, rowIds]) => ({ id, name: DEPARTMENT_NAMES[id], rowIds }));
}
