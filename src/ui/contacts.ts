/**
 * Which contacts the "Applicant and contacts" step asks for, and why. Pure:
 * derived from the answers and from evaluate(), so the step changes with the
 * permit and the scope of work.
 *
 * Every rule here cites the form field (research/form-fields.md) or matrix row
 * (research/requirements-matrix.md) it comes from. A contact is required only
 * where those say so; everything else is optional.
 *
 *  - Applicant and registered owners: always (BP-ALL-001, BP-ALL-003, DEMO-001;
 *    form fields A12, A23). Not in this list: the step always shows them.
 *  - Contractor: required for electrical, plumbing and sprinkler permits unless
 *    the homeowner does the work (EL-001, J4; MECH-001, MECH-005, K2), with the
 *    trade licence (EC licence # or TQ#) and an optional business licence
 *    (EL-002, MECH-005: needed before issuance). Demolition contractor required
 *    for a separate demolition permit, because they sign the Scope of Work form
 *    (DEMO-007, H3). Optional for a building permit (A17), with the business
 *    licence (BP-ALL-031).
 *  - Architect or designer: building permits only (A15, S01/S32). Required when
 *    evaluate() needs a registered architect (`rp:architectural`: BP-MFC-006,
 *    BP-MFC-024, BP-TI-008); otherwise optional.
 *  - Registered Professionals: one optional block per other `rp:<discipline>`
 *    document evaluate() lists (Schedules B, BP-SFD-011, BP-MFC-024 …). The
 *    Schedule B itself is the requirement; the contact details are optional.
 *  - Tenant: optional block for a tenant improvement when the applicant is not
 *    the tenant (A12 "add a separate optional tenant block"; BP-TI-005).
 *  - Site contact: building and demolition permits (A19, on S01/S32; the
 *    trade forms S46/S51 have none). Optional: A19 is only "inferred" required.
 *  - Inspection email: every permit, optional (S32, S46 J4, S51 K2).
 */
import type { Answers, Discipline, Evaluation, RowId } from '../rules/contract';
import { DISCIPLINES } from '../rules/contract';
import { DISCIPLINE_LABELS } from './labels';

export interface ContactNeed {
  /** Shown on the contacts step. Hidden contacts are left out of the application. */
  shown: boolean;
  required: boolean;
  /**
   * The contact is needed only if staff confirm the requirement behind it (applicant review M1): shown
   * with "Staff to confirm" instead of "Required", and optional, so step 4 and step 5 agree.
   */
  staffToConfirm?: boolean;
  /** Section heading. */
  title: string;
  /** One plain sentence: why it is asked (and whether it is required). */
  why: string;
  /** Matrix rows or form fields behind it (kept out of the visible text). */
  source: string[];
}

export interface ContractorNeed extends ContactNeed {
  /** Label of the trade licence field, when the permit has one. */
  tradeLicence: string | null;
  /** The trade licence is required (trade permits, not a homeowner). */
  tradeLicenceRequired: boolean;
  /** The homeowner said they are doing the work themselves. */
  homeowner: boolean;
}

export interface ProfessionalNeed {
  discipline: Discipline;
  title: string;
  why: string;
  source: RowId[];
  /** The Registered Professional document is "staff to confirm" on the Documents step. */
  staffToConfirm: boolean;
}

export interface ContactNeeds {
  designer: ContactNeed;
  contractor: ContractorNeed;
  tenant: ContactNeed;
  siteContact: ContactNeed;
  inspectionEmail: ContactNeed;
  professionals: ProfessionalNeed[];
  /** Schedule A is needed: the owner names a coordinating Registered Professional. */
  coordinatingProfessional: boolean;
  /** A strata approval letter is needed (shown as a note with the owners). */
  strataApproval: boolean;
  /** The owners' authorization letter is listed (M2: the notice is shown only then); 'staff' when it is "staff to confirm". */
  ownerAuthorization: false | 'required' | 'staff';
}

const TRADE_NAME = { EL: 'electrical', MECH: 'plumbing, drainage and hot water heating', SPR: 'fire sprinkler' } as const;

export function contactNeeds(a: Answers, ev: Evaluation): ContactNeeds {
  const permit = a.permit;
  const isBP = permit === 'BP';
  const isDEMO = permit === 'DEMO';
  const isTrade = permit === 'EL' || permit === 'MECH' || permit === 'SPR';
  const docs = new Map(ev.documents.map((d) => [d.id, d]));
  const homeowner = isTrade && a.homeowner_doing_own_work === 'yes';
  const contractorAsked = ev.questions.some((q) => q.field === 'contractor');

  let contractor: ContractorNeed;
  if (isTrade) {
    const trade = TRADE_NAME[permit];
    contractor = {
      shown: !homeowner,
      required: !homeowner && contractorAsked,
      title: permit === 'EL' ? 'Electrical contractor' : 'Contractor',
      why: `Required for ${trade} permits: the licensed contractor doing the work takes out the permit. Their business licence is needed before the permit is issued.`,
      source: permit === 'EL' ? ['EL-001', 'EL-002', 'J4', 'J5'] : ['MECH-001', 'MECH-005', 'K2'],
      tradeLicence: permit === 'EL' ? 'Electrical contractor licence number' : 'Trade qualification (TQ) number',
      tradeLicenceRequired: !homeowner,
      homeowner,
    };
  } else if (isDEMO) {
    contractor = {
      shown: true,
      required: true,
      title: 'Demolition contractor',
      why: 'Required for demolition permits: the demolition contractor signs the Scope of Work form with the owners, and the recycling and disposal report after demolition.',
      source: ['DEMO-007', 'DEMO-012', 'H3', 'H10'],
      tradeLicence: null,
      tradeLicenceRequired: false,
      homeowner: false,
    };
  } else {
    const demo = isBP && a.demolish_existing === 'yes';
    contractor = {
      shown: isBP,
      required: false,
      title: 'Contractor',
      why: demo
        ? 'Optional now: add the contractor if you know them, or before the permit is issued. For the demolition, the contractor signs the recycling and disposal report afterwards. A contractor needs a West Vancouver or North Shore business licence.'
        : 'Optional now: add the contractor if you know them, or before the permit is issued. A contractor needs a West Vancouver or North Shore business licence.',
      source: demo ? ['A17', 'BP-ALL-031', 'DEMO-012'] : ['A17', 'BP-ALL-031'],
      tradeLicence: null,
      tradeLicenceRequired: false,
      homeowner: false,
    };
  }

  const architect = docs.get('rp:architectural');
  const mfc = ['multi_family', 'commercial', 'institutional', 'industrial'].includes(a.building_type ?? '') || a.work === 'tenant_improvement';
  const designer: ContactNeed = architect
    ? architect.staffToConfirm
      ? {
          shown: isBP,
          required: false,
          staffToConfirm: true,
          title: 'Architect',
          why: `${architect.staffNotes?.join(' ') ?? 'Staff will confirm whether a registered architect is needed.'} Add the architect if you have one.`,
          source: architect.rowIds,
        }
      : {
          shown: isBP,
          required: isBP,
          title: 'Architect',
          why: 'Required for this project: a registered architect must seal the drawings and give a letter of assurance.',
          source: architect.rowIds,
        }
    : {
        shown: isBP,
        required: false,
        title: 'Architect or designer',
        // m6: the multi-family and commercial remark only where it applies.
        why: mfc ? 'If one is engaged. Practically always for multi-family and commercial projects.' : 'If you have one: the person who drew the plans.',
        source: ['A15'],
      };

  const tenantShown = isBP && a.work === 'tenant_improvement' && a.applicant_role !== 'tenant';
  const tenant: ContactNeed = {
    shown: tenantShown,
    required: false,
    title: 'Tenant',
    why: 'Optional: the tenant the space is being improved for. The tenant needs a business licence once the work is complete.',
    source: ['A12', 'BP-TI-005'],
  };

  const siteContact: ContactNeed = {
    shown: isBP || isDEMO,
    required: false,
    title: 'Site contact',
    why: 'Optional: the person inspectors can reach on site, if not the applicant.',
    source: ['A19'],
  };

  const inspectionEmail: ContactNeed = {
    shown: permit !== undefined,
    required: false,
    title: 'Inspection notices',
    why: isTrade ? 'Optional: if inspection notices should go somewhere other than the applicant and contractor.' : 'Optional: if inspection notices should go somewhere other than the applicant.',
    source: isTrade ? ['J4', 'K2'] : ['BP-MFC-001'],
  };

  const professionals: ProfessionalNeed[] = isBP || permit === 'SPR'
    ? DISCIPLINES.filter((d) => d !== 'architectural' && docs.has(`rp:${d}`)).map((d) => {
        const doc = docs.get(`rp:${d}`)!;
        const sched = d === 'landscaping' ? 'Schedule L' : 'Schedule B';
        return {
          discipline: d,
          title: `${DISCIPLINE_LABELS[d]} Registered Professional`,
          why: doc.staffToConfirm
            ? `${doc.staffNotes?.join(' ') ?? 'Staff will confirm whether this professional is needed.'} Their contact details here are optional.`
            : `${doc.why} Their ${sched} is required; their contact details here are optional.`,
          source: doc.rowIds,
          staffToConfirm: doc.staffToConfirm,
        };
      })
    : [];

  return {
    designer,
    contractor,
    tenant,
    siteContact,
    inspectionEmail,
    professionals,
    coordinatingProfessional: docs.has('schedule-a'),
    strataApproval: docs.has('strata-approval-letter'),
    ownerAuthorization: docs.has('owner-authorization') ? (docs.get('owner-authorization')!.staffToConfirm ? 'staff' : 'required') : false,
  };
}
