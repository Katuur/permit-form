/**
 * The generated "Summary of work" (workflow audit C4, Table E). It fills the
 * `description` the District forms ask for (S01, S32, S46 J1, S51 K1) from the
 * structured answers; the applicant can edit it and add notes. Pure.
 */
import type { Answers, Parcel } from '../rules/contract';
import {
  BUILDING_TYPE_LABELS,
  DEMOLITION_STRUCTURE_LABELS,
  EL_SCOPE_LABELS,
  MECH_SCOPE_LABELS,
  POOL_TYPE_LABELS,
  WORK_LABELS,
} from './labels';

/** m15: a garage, shed or wall is not the age the house record gives. */
const MINOR_STRUCTURES = new Set(['garage_carport', 'accessory', 'retaining_wall', 'other']);

const TRADE_WORK_WORDS: Record<NonNullable<Answers['trade_work']>[number], string> = { electrical: 'electrical', plumbing: 'plumbing', sprinklers: 'sprinkler' };

/** Whole dollars, e.g. "$12,000". */
const money = (n: number) => '$' + Math.round(n).toLocaleString('en-CA');

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);
const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const WHERE: Record<NonNullable<Answers['trade_where']>, string> = {
  existing_building: 'work in the existing building',
  new_building: 'work in a new building or addition',
  service_only: 'service only, no building work',
};

/** One or two sentences describing the work, from the answers. Empty when the permit is not chosen. */
export function workSummary(a: Answers, p: Parcel | null): string {
  const address = p?.address_label ?? a.site_address ?? '';
  // Walkthrough 2, P4-1: the unit or suite, unless the address already names it.
  const unit = a.unit_number?.trim() && a.unit_number.trim() !== p?.unit ? `unit ${a.unit_number.trim()}` : '';
  const where = [unit, address].filter(Boolean).join(', ');
  const at = where ? `, ${where}` : '';
  const building = a.building_type ? lower(BUILDING_TYPE_LABELS[a.building_type]) : '';
  // M13: the building permit a trade permit belongs to.
  const bp = a.related_bp_number?.trim() ? ` Building permit ${a.related_bp_number.trim()}.` : '';
  const num = (n: number | undefined, unit: string) => (typeof n === 'number' ? `${n.toLocaleString('en-CA')} ${unit}` : '');
  switch (a.permit) {
    case 'BP': {
      // C2: every type of work on the permit.
      const extra = (a.additional_works ?? []).filter((w) => w !== a.work).map((w) => lower(WORK_LABELS[w]));
      const work = a.work ? `${WORK_LABELS[a.work]}${extra.length ? `, with ${joinList(extra)}` : ''}` : 'Building work';
      const works = [a.work, ...(a.additional_works ?? [])];
      const deck = works.includes('deck')
        ? [num(a.deck_area_m2, 'm²'), typeof a.deck_height_m === 'number' ? `${a.deck_height_m} m above the ground` : ''].filter(Boolean).join(', ')
        : '';
      const pool = works.some((w) => w === 'pool_new' || w === 'pool_repair') && a.pool_type ? lower(POOL_TYPE_LABELS[a.pool_type]) : '';
      // m17: the business and what it does, for a tenant improvement.
      // Walkthrough 2, n12: "For Bean There Café (café)", and the type is left out when the name already says it.
      const bname = a.business_name?.trim() ?? '';
      const op = a.operation_type?.trim() ?? '';
      const business = bname && op && !bname.toLowerCase().includes(op.toLowerCase()) ? `${bname} (${lower(op)})` : bname || op;
      const size = [num(a.storeys, a.storeys === 1 ? 'storey' : 'storeys'), num(a.building_floor_area_m2 ?? a.addition_area_m2 ?? a.alteration_area_m2, 'm²')].filter(Boolean).join(', ');
      const parts = [
        `${work}${building ? ` – ${building}` : ''}${at}.`,
        size ? `${size}.` : '',
        business ? `For ${business}.` : '',
        deck ? `Deck: ${deck}.` : '',
        pool ? `Pool: ${pool}.` : '',
        a.includes_secondary_suite === 'yes' ? 'With a secondary suite.' : '',
        a.demolish_existing === 'yes' ? 'The existing building will be demolished.' : '',
        // Walkthrough 2, n5: the trade work ticked (each on its own permit).
        a.trade_work?.length ? `Includes ${joinList(a.trade_work.map((t) => TRADE_WORK_WORDS[t]))} work (separate permits).` : '',
        typeof a.construction_value === 'number' ? `Construction value ${money(a.construction_value)}.` : '',
      ];
      return parts.filter(Boolean).join(' ');
    }
    case 'DEMO': {
      const what = a.demolition_structure ? lower(DEMOLITION_STRUCTURE_LABELS[a.demolition_structure]) : 'a building';
      const units = typeof a.demolition_units === 'number' ? ` (${a.demolition_units} units)` : '';
      const year = p?.year_built && !(a.demolition_structure && MINOR_STRUCTURES.has(a.demolition_structure)) ? `; built ${p.year_built}` : '';
      const cost = typeof a.construction_value === 'number' ? ` Demolition cost ${money(a.construction_value)}.` : '';
      return `Demolition of ${what}${units}${at}${year}.${cost}`;
    }
    case 'EL': {
      const scope = (a.el_scope ?? []).map((x) => lower(EL_SCOPE_LABELS[x]));
      const parts = [scope.length ? joinList(scope) : 'electrical work', a.trade_where ? WHERE[a.trade_where] : '', building].filter(Boolean);
      const value = typeof a.electrical_value === 'number' ? `; electrical value ${money(a.electrical_value)}` : '';
      return `Electrical: ${parts.join(', ')}${at}${value}.${bp}`;
    }
    case 'MECH': {
      const scope = (a.mech_scope ?? []).map((x) => lower(MECH_SCOPE_LABELS[x]).replace(/ \(.*\)$/, ''));
      const parts = [scope.length ? joinList(scope) : 'plumbing work', a.trade_where ? WHERE[a.trade_where] : '', building].filter(Boolean);
      return `Plumbing, drainage and hot water heating: ${parts.join(', ')}${at}.${bp}`;
    }
    case 'SPR': {
      const kind = a.new_sprinkler_system === 'yes' ? 'new sprinkler system' : a.new_sprinkler_system === 'no' ? 'alteration to an existing system' : 'sprinkler work';
      const heads = typeof a.sprinkler_heads_new_or_relocated === 'number' ? `, ${a.sprinkler_heads_new_or_relocated} new and relocated heads` : '';
      return `Fire sprinklers: ${kind}${heads}${a.trade_where ? `, ${WHERE[a.trade_where]}` : ''}${at}.${bp}`;
    }
    default:
      return '';
  }
}
