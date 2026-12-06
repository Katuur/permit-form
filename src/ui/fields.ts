/**
 * How each follow-up question from evaluate() is asked: which step and
 * section it sits in, the input kind, options, hints and whether it is on a
 * District paper form ("DWV form") or new in the online form ("New").
 * The question text defaults to the prompt evaluate() returns.
 */
import type { QuestionField } from '../rules/contract';
import { BUILDING_TYPES, DISCIPLINES, OCCUPANCY_CLASSES, WORK_TYPES } from '../rules/contract';
import {
  BUILDING_TYPE_LABELS,
  DEMOLITION_STRUCTURE_LABELS,
  DISCIPLINE_LABELS,
  ENERGY_PATH_LABELS,
  GEOTHERMAL_LABELS,
  OCCUPANCY_LABELS,
  ROCK_LABELS,
  SOLAR_LABELS,
  STORM_OUTLET_LABELS,
  VARIANCE_LABELS,
  WORK_LABELS,
} from './labels';

export type StepId = 'property' | 'people' | 'project' | 'scope' | 'documents' | 'review';

export const STEPS: { id: StepId; label: string; title: string }[] = [
  { id: 'property', label: 'Property', title: 'Where is the work?' },
  { id: 'people', label: 'Applicant and contacts', title: 'Who is applying?' },
  { id: 'project', label: 'Project', title: 'What are you applying for?' },
  { id: 'scope', label: 'Scope of work', title: 'Tell us about the scope' },
  { id: 'documents', label: 'Documents', title: 'Permits and documents' },
  { id: 'review', label: 'Review and submit', title: 'Check and download' },
];

export type FieldKind = 'yn' | 'number' | 'choice' | 'multi' | 'text' | 'check' | 'mech' | 'handled';

export interface Option {
  value: string;
  label: string;
}

export interface FieldSpec {
  step: StepId;
  section: string;
  kind: FieldKind;
  /** Overrides the evaluate() prompt. */
  label?: string;
  hint?: string;
  options?: Option[];
  optional?: boolean;
  /** 'form' = on a District paper form; 'new' = added for the online form. */
  src: 'form' | 'new';
  unit?: string;
  integer?: boolean;
  /** Smallest allowed number (default 0). */
  min?: number;
  /** For yes/no questions: offer "Not sure" (default true). */
  unsure?: boolean;
}

const opts = <T extends string>(labels: Record<T, string>, order?: readonly T[]): Option[] =>
  (order ?? (Object.keys(labels) as T[])).map((v) => ({ value: v, label: labels[v] }));

// Sections, in display order within each step.
export const SECTIONS: Record<'project' | 'scope', string[]> = {
  project: ['The building', 'Existing building', 'Size and value', 'Special scopes'],
  scope: [
    'Planning and heritage',
    'Watercourses and trees',
    'Site work and access',
    'Water, sewer and drainage',
    'Design and professionals',
    'Electrical',
    'Plumbing, gas and sprinklers',
    'Approvals you already have',
  ],
};

const P = 'project' as const;
const S = 'scope' as const;

export const FIELD_SPECS: Partial<Record<QuestionField, FieldSpec>> = {
  // ---- Project: the building
  building_type: { step: P, section: 'The building', kind: 'choice', src: 'form', options: opts(BUILDING_TYPE_LABELS, BUILDING_TYPES) },
  work: { step: P, section: 'The building', kind: 'choice', src: 'form', label: 'What type of work is it?', options: opts(WORK_LABELS, WORK_TYPES) },
  code_part: {
    step: P, section: 'The building', kind: 'choice', src: 'form',
    hint: 'Your architect or designer can confirm. Part 3 covers larger and complex buildings; Part 9 covers houses and small buildings.',
    options: [
      { value: '3', label: 'Part 3' },
      { value: '9', label: 'Part 9' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },
  occupancy_classes: { step: P, section: 'The building', kind: 'multi', src: 'form', label: 'BC Building Code major occupancy classes', hint: 'Choose every class that applies.', options: opts(OCCUPANCY_LABELS, OCCUPANCY_CLASSES) },
  business_name: { step: P, section: 'The building', kind: 'text', src: 'form', optional: true, label: 'Name of the business on the premises' },
  operation_type: { step: P, section: 'The building', kind: 'text', src: 'form', optional: true, label: 'Type of operation on the premises', hint: 'For example: restaurant, hair salon, dental office.' },
  change_of_use: { step: P, section: 'The building', kind: 'yn', src: 'new', hint: 'For example, a shop becoming a restaurant, or offices becoming a daycare.' },
  homeowner_doing_own_work: { step: P, section: 'The building', kind: 'yn', src: 'form', label: 'Are you a homeowner doing the work yourself?', unsure: false },

  // ---- Project: existing building
  built_pre_1990: { step: P, section: 'Existing building', kind: 'yn', src: 'form', label: 'Was the existing building built before 1990?', hint: 'The District record does not have the year built for this property. Older buildings may contain asbestos or lead.' },
  hazmat_acknowledged: {
    step: P, section: 'Existing building', kind: 'check', src: 'form',
    label: 'I understand a hazardous materials survey is required for renovations in pre-1990 buildings, and I will submit it before the permit is issued.',
  },
  demolish_existing: { step: P, section: 'Existing building', kind: 'yn', src: 'form', label: 'Will an existing building be demolished first?' },
  demolition_structure: { step: P, section: 'Existing building', kind: 'choice', src: 'form', label: 'What is being demolished?', options: opts(DEMOLITION_STRUCTURE_LABELS) },
  demolition_units: { step: P, section: 'Existing building', kind: 'number', src: 'form', integer: true, min: 1, label: 'How many dwelling units are being demolished?' },

  // ---- Project: size and value
  construction_value: { step: P, section: 'Size and value', kind: 'number', src: 'form', unit: '$', label: 'Construction value ($)', hint: 'Your best estimate of the total cost, including labour and materials. Staff may correct it after plan review.' },
  electrical_value: { step: P, section: 'Size and value', kind: 'number', src: 'form', unit: '$', optional: true, label: 'Value of the electrical work ($)', hint: 'Materials, fixtures and labour. Leave blank to estimate it as 4% of the construction value.' },
  storeys: { step: P, section: 'Size and value', kind: 'number', src: 'new', integer: true, min: 1, label: 'Number of storeys', hint: 'Not counting a basement.' },
  has_basement: { step: P, section: 'Size and value', kind: 'yn', src: 'new' },
  building_floor_area_m2: { step: P, section: 'Size and value', kind: 'number', src: 'new', unit: 'm²', label: 'Total floor area of the building after the work (m²)' },
  new_dwelling_units: { step: P, section: 'Size and value', kind: 'number', src: 'new', integer: true, label: 'Number of new dwelling units' },
  building_count: { step: P, section: 'Size and value', kind: 'number', src: 'new', integer: true, min: 1, label: 'Number of buildings in the project' },
  addition_area_m2: { step: P, section: 'Size and value', kind: 'number', src: 'new', unit: 'm²', label: 'Floor area of the addition (m²)' },
  alteration_area_m2: { step: P, section: 'Size and value', kind: 'number', src: 'new', unit: 'm²', label: 'Floor area being altered (m²)' },
  accessory_floor_area_m2: { step: P, section: 'Size and value', kind: 'number', src: 'new', unit: 'm²', label: 'Floor area of the accessory building (m²)', hint: 'Accessory buildings under 10 m² usually do not need a permit.' },
  includes_secondary_suite: { step: P, section: 'Size and value', kind: 'yn', src: 'form', label: 'Will the new home include a secondary suite?' },
  suite_rented: { step: P, section: 'Size and value', kind: 'yn', src: 'new', label: 'Will the suite or coach house be rented out?' },

  // ---- Project: special scopes
  retaining_wall_exposed_height_m: { step: P, section: 'Special scopes', kind: 'number', src: 'new', unit: 'm', label: 'Exposed height of the retaining wall (m)' },
  retaining_wall_steep_or_tiered: { step: P, section: 'Special scopes', kind: 'yn', src: 'new', label: 'Is the slope above steeper than 2 horizontal to 1 vertical, or are there tiered walls closer than that?' },
  solar_type: { step: P, section: 'Special scopes', kind: 'choice', src: 'form', options: opts(SOLAR_LABELS) },
  solar_plumbing_altered: { step: P, section: 'Special scopes', kind: 'yn', src: 'form', label: 'Will the solar hot water system change the plumbing?' },
  water_penetration_repair: { step: P, section: 'Special scopes', kind: 'yn', src: 'new', label: 'Is this a repair for water getting into the building?' },

  // ---- Scope: planning and heritage
  variance: { step: S, section: 'Planning and heritage', kind: 'choice', src: 'form', label: 'Does the project need a zoning variance?', hint: 'For example, a reduced setback or extra height.', options: opts(VARIANCE_LABELS) },
  wildfire_dpa: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'form', hint: 'We could not look this up because the address was not matched.' },
  foreshore_dpa: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'form', hint: 'We could not look this up because the address was not matched.' },
  wildfire_covenant: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new', label: 'Is there a Wildland Fire Management covenant (section 219) registered on title?', hint: 'Check the charges on your land title search. With a covenant, a wildfire development permit may not be needed.' },
  within_15m_natural_boundary_ocean: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new' },
  in_lower_caulfeild_hca: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new', hint: 'The District map data does not show this area yet.' },
  form_character_dpa: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new', hint: 'Most multi-family and commercial sites are. Planning staff will confirm.' },
  dp_issued: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'form' },

  // ---- Scope: watercourses and trees
  creek_on_site: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'form' },
  within_15m_top_of_bank: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'form' },
  protected_trees_to_cut: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'new', hint: 'Protected trees are generally 75 cm or more in diameter, or any tree in an environmentally sensitive area.' },
  protected_trees_count: { step: S, section: 'Watercourses and trees', kind: 'number', src: 'new', integer: true, min: 1, label: 'How many protected trees will be cut?' },
  trees_near_work: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'new', label: "Are protected trees, a neighbour's tree roots, boulevard trees or District land within 3 m of the work?" },

  // ---- Scope: site work
  excavation: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Will there be excavation or re-grading?' },
  excavation_exceeds_1to1_to_property_line: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Will the excavation go below a 1:1 line drawn down from the property line?' },
  underpinning: { step: S, section: 'Site work and access', kind: 'yn', src: 'form' },
  tower_crane: { step: S, section: 'Site work and access', kind: 'yn', src: 'form' },
  flood_hazard: { step: S, section: 'Site work and access', kind: 'yn', src: 'form' },
  soil_removal_or_deposit: { step: S, section: 'Site work and access', kind: 'yn', src: 'form', label: 'Will soil be removed from or brought onto the site?' },
  soil_shown_on_bp_drawings: { step: S, section: 'Site work and access', kind: 'yn', src: 'form', label: 'Is all of the soil work shown accurately on the building permit drawings?' },
  soil_max_depth_m: { step: S, section: 'Site work and access', kind: 'number', src: 'form', unit: 'm', label: 'Maximum depth of soil removed or deposited (m)' },
  rock_removal: { step: S, section: 'Site work and access', kind: 'choice', src: 'form', options: opts(ROCK_LABELS) },
  rock_volume_m3: { step: S, section: 'Site work and access', kind: 'number', src: 'form', unit: 'm³', label: 'Estimated volume of rock to remove (m³)' },
  contaminated_soils: { step: S, section: 'Site work and access', kind: 'yn', src: 'form', label: 'Are you aware of any contaminated soils on the property?' },
  driveway_change: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Are you adding or changing a driveway?' },
  work_on_district_land: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Will any work be done on District land, such as the boulevard?' },
  street_occupancy: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Will construction use the street, for example for storage, a bin or a site office?' },

  // ---- Scope: water, sewer and drainage
  grinder_pump: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Is there a sewage grinder pump on the property?' },
  private_sewage: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Is there a private sewage system (septic)?' },
  private_water: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Is there a private water system (well)?' },
  private_storm: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Is there a private storm drainage system?' },
  other_authority_approval: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Does the project need a provincial highway access permit or health authority approval?' },
  storm_outlet: { step: S, section: 'Water, sewer and drainage', kind: 'choice', src: 'form', label: 'Where will stormwater from the site go?', options: opts(STORM_OUTLET_LABELS) },
  stormwater_pumped: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Will stormwater need to be pumped?' },
  infiltration_system: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Will there be an infiltration system (rain garden, soakaway)?' },
  drainage_work: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Is there new or replaced drainage (drain tile, rainwater leaders, sewer lines)?' },
  lawn_sprinkler_backflow: { step: S, section: 'Water, sewer and drainage', kind: 'yn', src: 'form', label: 'Will a lawn sprinkler system with a backflow preventer be installed?' },

  // ---- Scope: design and professionals
  structural_change: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', hint: 'Foundations, beams, load-bearing walls, new floors or roof framing.' },
  radio_exempt_wood_frame: {
    step: S, section: 'Design and professionals', kind: 'yn', src: 'new',
    label: 'Does the building meet every wood-frame exemption condition for radio amplification?',
    hint: 'All wood frame, no metal cladding, no Low-E glass, no floor below grade, under 5,000 m² and under 12 m high.',
  },
  no_roof_overhangs: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Is the building designed without roof overhangs?' },
  envelope_nonprescriptive: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Does the building envelope use a non-prescriptive (engineered) design?' },
  energy_path: { step: S, section: 'Design and professionals', kind: 'choice', src: 'form', label: 'Which energy compliance path will you use?', options: opts(ENERGY_PATH_LABELS) },
  energy_lces: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Will the building use a Low Carbon Energy System?' },
  residential_hpa_applies: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Is this a new home covered by the Homeowner Protection Act (home warranty)?' },
  cp_program: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Will the project use the Certified Professional (CP) program?' },
  registered_professionals: {
    step: S, section: 'Design and professionals', kind: 'multi', src: 'new', optional: true,
    label: 'Which Registered Professionals (architects or engineers) are on the project?',
    hint: 'Choose every discipline you have engaged. Leave all unticked if none yet.',
    options: opts(DISCIPLINE_LABELS, DISCIPLINES),
  },
  common_egress_firewalls: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new' },
  alternative_solution: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Does the design use an alternative solution to the Building Code?' },
  vch_regulated_use: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Is the use regulated by Vancouver Coastal Health (food, pool, personal services, daycare)?' },
  grease_interceptor: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Will a grease interceptor be installed?' },
  awning_over_public_property: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Will an awning or canopy project over public property?' },

  // ---- Scope: electrical
  heat_pump_generator_ac_ev: { step: S, section: 'Electrical', kind: 'yn', src: 'form' },
  is_heat_pump_only: { step: S, section: 'Electrical', kind: 'yn', src: 'new', label: 'Is the work only a heat pump installation?' },
  ev_charger: { step: S, section: 'Electrical', kind: 'yn', src: 'form' },
  el_new_or_relocated_service: { step: S, section: 'Electrical', kind: 'yn', src: 'form', label: 'Is the electrical service new or being relocated?' },
  el_temporary_service: { step: S, section: 'Electrical', kind: 'yn', src: 'form', label: 'Do you need a temporary construction power service?' },

  // ---- Scope: plumbing, gas, sprinklers
  hydronic_heating: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'form', label: 'Is there radiant hot water (hydronic) heating?' },
  geothermal: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'choice', src: 'form', label: 'Is there a geothermal system?', options: opts(GEOTHERMAL_LABELS) },
  mech: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'mech', src: 'form', optional: true, label: 'Plumbing, drainage and hot water quantities', hint: 'Used for the fee estimate. Leave blank anything that does not apply.' },
  new_sprinkler_system: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'new' },
  sprinkler_heads_new_or_relocated: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'number', src: 'form', integer: true, label: 'Number of new or relocated sprinkler heads' },
  gas_work: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'new', label: 'Is there any gas piping or gas appliance work?', hint: 'Gas permits are issued by Technical Safety BC, not the District.' },
  fuel_fired_or_chimney: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'new', label: 'Are you installing or changing a fuel-fired appliance, masonry fireplace, wood stove or chimney?' },

  // ---- Scope: approvals
  approvals_in_hand: { step: S, section: 'Approvals you already have', kind: 'multi', src: 'new', optional: true, label: 'Which of these approvals do you already have?', hint: 'Tick only approvals that have been issued. Staff will check them.' },

  // ---- Asked on the people step (owner types and contractor block)
  owner_is_corporation: { step: 'people', section: 'Owners', kind: 'handled', src: 'form' },
  owner_is_strata_corporation: { step: 'people', section: 'Owners', kind: 'handled', src: 'form' },
  contractor: { step: 'people', section: 'Contractor', kind: 'handled', src: 'form' },
  contractor_business_licence: { step: 'people', section: 'Contractor', kind: 'handled', src: 'form' },
};

/** Mechanical quantity inputs (S51), all optional. */
export const MECH_FIELDS: { key: string; label: string; kind: 'number' | 'check' | 'list' }[] = [
  { key: 'fixtures', label: 'Plumbing fixtures (total, including floor drains)', kind: 'number' },
  { key: 'repipe_units', label: 'Multi-family re-pipe: number of units', kind: 'number' },
  { key: 'pool_hot_tub', label: 'Pool, spa or hot tub supply and drainage', kind: 'check' },
  { key: 'drain_tile', label: 'Drain tile (house or duplex)', kind: 'check' },
  { key: 'roof_drainage', label: 'Roof drainage and rainwater leaders (house or duplex)', kind: 'check' },
  { key: 'drain_tile_m', label: 'Drain tile, metres (other buildings)', kind: 'number' },
  { key: 'rainwater_leaders', label: 'Rainwater leaders (other buildings)', kind: 'number' },
  { key: 'utility_services_m', label: 'Utility service lines: length of each in metres, separated by commas', kind: 'list' },
  { key: 'hot_water_input_kbtu', label: 'Hot water heating input (thousands of BTU/h)', kind: 'number' },
  { key: 'sprinkler_devices', label: 'Standpipes, fire department connections and alarm or flow devices', kind: 'number' },
];

export function specFor(field: QuestionField): FieldSpec {
  return FIELD_SPECS[field] ?? { step: 'scope', section: 'Design and professionals', kind: 'yn', src: 'new' };
}
