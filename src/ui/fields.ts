/**
 * How each follow-up question from evaluate() is asked: which step and
 * section it sits in, the input kind, options, hints and whether it is on a
 * District paper form ("DWV form") or new in the online form ("New").
 * The question text defaults to the prompt evaluate() returns.
 */
import type { Answers, Evaluation, MechScope, QuestionField, QuestionItem } from '../rules/contract';
import { TRADE_WHERE } from '../rules/derive';
import { BUILDING_TYPES, DISCIPLINES, EL_SCOPES, MECH_SCOPES, OCCUPANCY_CLASSES, TRADE_WORKS, WORK_TYPES } from '../rules/contract';
import {
  BUILDING_TYPE_LABELS,
  DEMOLITION_STRUCTURE_LABELS,
  DISCIPLINE_LABELS,
  EL_SCOPE_LABELS,
  ENERGY_PATH_LABELS,
  GEOTHERMAL_LABELS,
  HOME_WARRANTY_LABELS,
  MECH_SCOPE_LABELS,
  OCCUPANCY_LABELS,
  POOL_TYPE_LABELS,
  ROCK_LABELS,
  SOLAR_LABELS,
  STORM_OUTLET_LABELS,
  TRADE_WHERE_LABELS,
  TRADE_WORK_LABELS,
  VARIANCE_LABELS,
  WORK_LABELS,
} from './labels';

export type StepId = 'property' | 'people' | 'project' | 'scope' | 'documents' | 'review';

/**
 * Step order. The project and scope come before the contacts, because the
 * permit and the work decide which contacts are needed (src/ui/contacts.ts).
 * Drafts store the step as an index: when this order changes, bump
 * DRAFT_VERSION in state.ts and map the old indexes there.
 */
export const STEPS: { id: StepId; label: string; title: string }[] = [
  { id: 'property', label: 'Property', title: 'Where is the work?' },
  { id: 'project', label: 'Permit and work', title: 'What are you applying for?' },
  { id: 'scope', label: 'Project details', title: 'Tell us about the work' },
  { id: 'people', label: 'Applicant and contacts', title: 'Who is involved?' },
  { id: 'documents', label: 'Documents', title: 'Permits and documents' },
  { id: 'review', label: 'Review and download', title: 'Check and download' },
];

/** Index of a step in STEPS. */
export function stepIndex(id: StepId): number {
  return STEPS.findIndex((s) => s.id === id);
}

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
  /**
   * Follow-up to this yes/no question. When the parent is answered "Not sure",
   * the follow-up becomes optional, so nobody has to invent a number.
   */
  parent?: QuestionField;
}

const opts = <T extends string>(labels: Record<T, string>, order?: readonly T[]): Option[] =>
  (order ?? (Object.keys(labels) as T[])).map((v) => ({ value: v, label: labels[v] }));

// Sections, in display order within each step.
export const SECTIONS: Record<'project' | 'scope', string[]> = {
  project: ['The building', 'Existing building', 'Size and value', 'Special scopes'],
  scope: [
    'Trade work',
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
  work: { step: P, section: 'The building', kind: 'choice', src: 'form', label: 'What type of work is it?', hint: 'Choose the main work. You can add other work on the same permit next.', options: opts(WORK_LABELS, WORK_TYPES) },
  // Applicant review C2: several types of work on one permit (S01 A31); options filtered by combinableWork().
  additional_works: {
    step: P, section: 'The building', kind: 'multi', src: 'form', optional: true,
    label: 'Is any other work part of this project?',
    hint: 'Choose any other work on the same permit, for example a deck with a pool, or a suite with an addition. Leave all unticked if there is none.',
    options: opts(WORK_LABELS, WORK_TYPES),
  },
  // M13: a trade permit in a building being built under a building permit.
  related_bp_number: { step: P, section: 'The building', kind: 'text', src: 'new', optional: true, label: 'Building permit number of the new building', hint: 'If the building permit has been issued. Leave blank if not yet.' },
  // Trade permits: "Where is the work?" (workflow audit Table D), mapped onto `work` by compile().
  trade_where: { step: P, section: 'The building', kind: 'choice', src: 'new', label: 'Where is the work?', options: opts(TRADE_WHERE_LABELS, TRADE_WHERE) },
  code_part: {
    step: P, section: 'The building', kind: 'choice', src: 'form',
    hint: 'Part 9 is for houses and smaller, simpler buildings. Part 3 is for larger buildings and for uses like assembly halls, care homes or high-hazard industry. Not sure? Your architect or designer can tell you.',
    options: [
      { value: '3', label: 'Part 3' },
      { value: '9', label: 'Part 9' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },
  occupancy_classes: { step: P, section: 'The building', kind: 'multi', src: 'form', label: 'What will the space be used for?', hint: 'Choose all that apply. The letters in brackets are the BC Building Code use groups (“major occupancy classes”); your designer can confirm them.', options: opts(OCCUPANCY_LABELS, OCCUPANCY_CLASSES) },
  unit_number: { step: P, section: 'The building', kind: 'text', src: 'form', optional: true, label: 'Unit or suite number', hint: 'If the building has several units or suites, which one the work is in.' },
  business_name: { step: P, section: 'The building', kind: 'text', src: 'form', optional: true, label: 'Name of the business on the premises' },
  operation_type: { step: P, section: 'The building', kind: 'text', src: 'form', optional: true, label: 'Type of operation on the premises', hint: 'For example: restaurant, hair salon, dental office.' },
  change_of_use: { step: P, section: 'The building', kind: 'yn', src: 'new', hint: 'For example, a shop becoming a restaurant, or offices becoming a daycare.' },
  interior_only: {
    step: P, section: 'The building', kind: 'yn', src: 'new',
    label: 'Is all of the work inside the building, with no change to the outside, the lot or the floor area?',
    hint: 'If yes, we will not ask about creeks, trees, excavation, driveways or variances. Staff will confirm. Not sure? Choose “Not sure” and we will ask.',
  },
  // Asked on the contacts step, next to the contractor (workflow audit M16).
  homeowner_doing_own_work: { step: 'people', section: 'Who is applying', kind: 'yn', src: 'form', label: 'Are you a homeowner doing the work yourself?', hint: 'Homeowner permits are for your own single-family home. Otherwise a licensed contractor takes out the permit.', unsure: false },

  // ---- Project: existing building
  built_pre_1990: { step: P, section: 'Existing building', kind: 'yn', src: 'form', label: 'Was the existing building built before 1990?', hint: 'The District record does not have the year built for this property. Older buildings may contain asbestos or lead.' },
  hazmat_acknowledged: {
    step: P, section: 'Existing building', kind: 'check', src: 'form',
    label: 'This building is older than 1990, so it may contain asbestos or lead. I will send a hazardous materials survey before the permit is issued.',
  },
  demolish_existing: { step: P, section: 'Existing building', kind: 'yn', src: 'form', label: 'Will the building now on the lot be demolished for this project?' },
  // M6: trade work in a building from before 1990 (EL-011 "renovation work").
  trade_opens_building: {
    step: P, section: 'Existing building', kind: 'yn', src: 'new',
    label: 'Will the work open up walls, ceilings or floors, or remove building materials such as drywall, plaster, flooring or insulation?',
    hint: 'Buildings from before 1990 may contain asbestos or lead. Renovation work needs a hazardous materials survey; equipment fastened to a wall or fixtures swapped in place usually do not. If yes or not sure, the survey is listed and staff will confirm.',
  },
  demolition_structure: { step: P, section: 'Existing building', kind: 'choice', src: 'form', label: 'What is being demolished?', options: opts(DEMOLITION_STRUCTURE_LABELS) },
  demolition_units: { step: P, section: 'Existing building', kind: 'number', src: 'form', integer: true, min: 1, label: 'How many dwelling units are being demolished?' },

  // ---- Project: size and value
  construction_value: { step: P, section: 'Size and value', kind: 'number', src: 'form', unit: '$', label: 'Construction value ($)', hint: 'Your best estimate of the total cost, including labour and materials. Staff may correct it after plan review.' },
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
  retaining_wall_steep_or_tiered: { step: P, section: 'Special scopes', kind: 'yn', src: 'new', label: 'Is the ground above the wall steep (rising more than 1 m for every 2 m across), or is there another wall stacked above it?', hint: 'Engineers call this a slope steeper than 2 horizontal to 1 vertical, or tiered walls.' },
  solar_type: { step: P, section: 'Special scopes', kind: 'choice', src: 'form', options: opts(SOLAR_LABELS) },
  solar_plumbing_altered: { step: P, section: 'Special scopes', kind: 'yn', src: 'form', label: 'Will the solar hot water system change the plumbing?' },
  water_penetration_repair: { step: P, section: 'Special scopes', kind: 'yn', src: 'new', label: 'Is this a repair for water getting into the building?' },
  // M9: what the deck or pool is.
  deck_height_m: { step: P, section: 'Special scopes', kind: 'number', src: 'new', unit: 'm', label: 'Height of the deck floor above the ground (m)', hint: 'At the highest point. Decks more than 0.6 m up need guards.' },
  deck_area_m2: { step: P, section: 'Special scopes', kind: 'number', src: 'new', unit: 'm²', label: 'Area of the deck (m²)' },
  pool_type: { step: P, section: 'Special scopes', kind: 'choice', src: 'form', label: 'What type of pool is it?', options: opts(POOL_TYPE_LABELS) },

  // ---- Scope: trade work (applicant review M7)
  trade_work: {
    step: S, section: 'Trade work', kind: 'multi', src: 'new', optional: true,
    label: 'Does the work include any of these?',
    hint: 'Each needs its own District permit, applied for by the trade contractor. Leave all unticked if none.',
    options: opts(TRADE_WORK_LABELS, TRADE_WORKS),
  },

  // ---- Scope: planning and heritage
  variance: { step: S, section: 'Planning and heritage', kind: 'choice', src: 'form', label: 'Does the project need a zoning variance?', hint: 'For example, a reduced setback or extra height.', options: opts(VARIANCE_LABELS) },
  wildfire_dpa: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'form', hint: 'We could not look this up because the address was not matched.' },
  foreshore_dpa: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'form', hint: 'We could not look this up because the address was not matched.' },
  wildfire_covenant: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new', label: 'Does your land title show a wildfire covenant?', hint: 'Look under “Charges” on your land title search for “Wildland Fire Management” or “Section 219”. With a covenant, a wildfire development permit may not be needed.' },
  within_15m_natural_boundary_ocean: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new' },
  in_lower_caulfeild_hca: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new', hint: 'The District map data does not show this area yet.' },
  form_character_dpa: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'new', hint: 'Most multi-family and commercial sites are. Planning staff will confirm.' },
  dp_issued: { step: S, section: 'Planning and heritage', kind: 'yn', src: 'form' },

  // ---- Scope: watercourses and trees
  creek_on_site: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'form' },
  within_15m_top_of_bank: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'form', label: 'Is any of the work within 15 m of the top edge of a creek or stream bank?' },
  protected_trees_to_cut: {
    step: S, section: 'Watercourses and trees', kind: 'yn', src: 'new',
    // Tree Bylaw 4892 "protected tree" (matrix BP-ALL-024, BP-MFC-018). Trunk width = diameter at breast height (1.4 m).
    hint: 'A tree is protected if its trunk is 75 cm or more across, measured 1.4 m above the ground. When a new house or building is going up on the lot, every tree 20 cm or more across is protected. Trees near creeks or the shore, heritage trees, trees with nests and all trees on District land are protected too.',
  },
  protected_trees_count: { step: S, section: 'Watercourses and trees', kind: 'number', src: 'new', integer: true, min: 1, label: 'How many protected trees will be cut?', parent: 'protected_trees_to_cut' },
  trees_near_work: { step: S, section: 'Watercourses and trees', kind: 'yn', src: 'new', label: "Are protected trees, a neighbour's tree roots, boulevard trees or District land within 3 m of the work?" },

  // ---- Scope: site work
  excavation: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Will there be excavation or re-grading?' },
  excavation_exceeds_1to1_to_property_line: { step: S, section: 'Site work and access', kind: 'yn', src: 'new', label: 'Will you dig deeper than the distance from the property line?', hint: 'For example, digging 3 m deep closer than 3 m to the line. Engineers call this going below a 1:1 line from the property line.' },
  underpinning: { step: S, section: 'Site work and access', kind: 'yn', src: 'form' },
  tower_crane: { step: S, section: 'Site work and access', kind: 'yn', src: 'form' },
  flood_hazard: { step: S, section: 'Site work and access', kind: 'yn', src: 'form' },
  soil_removal_or_deposit: { step: S, section: 'Site work and access', kind: 'yn', src: 'form', label: 'Will soil be removed from or brought onto the site?' },
  soil_shown_on_bp_drawings: { step: S, section: 'Site work and access', kind: 'yn', src: 'form', label: 'Is all of the soil work shown accurately on the building permit drawings?' },
  soil_max_depth_m: { step: S, section: 'Site work and access', kind: 'number', src: 'form', unit: 'm', label: 'Maximum depth of soil removed or deposited (m)', parent: 'soil_removal_or_deposit' },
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
    label: 'Does the building meet all of these: all wood frame; no metal cladding; no Low-E glass; no floor below ground; under 5,000 m²; under 12 m tall?',
    hint: 'Asked because the building is over 3 storeys or over 400 m² (or the size is not entered yet). Buildings of 3 storeys or less and 400 m² or less are exempt from the Radio Amplification Bylaw. A larger building is exempt only if it meets all of these; if not, Fire & Rescue may need equipment that lets firefighters’ radios work inside it.',
  },
  no_roof_overhangs: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Is the building designed without roof overhangs?', hint: 'Without overhangs, rain runs straight down the walls, so a building envelope professional must design the walls.' },
  envelope_nonprescriptive: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Is the outside of the building (walls, roof, windows) designed by an engineer instead of following the standard Building Code details?' },
  energy_path: { step: S, section: 'Design and professionals', kind: 'choice', src: 'form', label: 'Which energy compliance path will you use?', options: opts(ENERGY_PATH_LABELS) },
  energy_lces: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Will the building’s heat and hot water come mainly from a low-carbon source (such as heat pumps)?', hint: 'The District’s form calls this a Low Carbon Energy System (LCES).' },
  residential_hpa_applies: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Is this a new home covered by the Homeowner Protection Act (home warranty)?' },
  // M8: replaces the yes/no question, which led owner-builders to answer "No".
  home_warranty_route: {
    step: S, section: 'Design and professionals', kind: 'choice', src: 'new', label: 'Who will build the new home?',
    hint: 'BC Housing needs one of these before the permit is issued: home-warranty registration by a licensed builder, an Owner Builder Authorization, or confirmation that the home is exempt.',
    options: opts(HOME_WARRANTY_LABELS),
  },
  cp_program: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Will a Certified Professional review the Building Code for this project instead of District staff?', hint: 'This is the Certified Professional (CP) program.' },
  registered_professionals: {
    step: S, section: 'Design and professionals', kind: 'multi', src: 'new', optional: true,
    label: 'Which Registered Professionals (architects or engineers) are on the project?',
    hint: 'Choose every discipline you have engaged. Leave all unticked if none yet.',
    options: opts(DISCIPLINE_LABELS, DISCIPLINES),
  },
  unit_affects_fire_separations: {
    step: S, section: 'Design and professionals', kind: 'yn', src: 'new',
    label: 'Does the work change the exits, the walls to the corridor, or the fire separations between your unit and the rest of the building?',
    hint: 'For example moving the entry door, opening a wall to the hallway, or changing sprinklers or fire alarms. A kitchen or bathroom renovation inside the unit usually does not. If it does, a registered architect must seal the drawings.',
  },
  common_egress_firewalls: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Do units share exits (such as shared hallways or stairs), and are there fire walls between parts of the building?' },
  alternative_solution: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Does any part of the design meet the Building Code in a different way than the Code describes (an “alternative solution”)?' },
  vch_regulated_use: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Is the use regulated by Vancouver Coastal Health (food, pool, personal services, daycare)?' },
  grease_interceptor: { step: S, section: 'Design and professionals', kind: 'yn', src: 'form', label: 'Will a grease interceptor be installed?' },
  awning_over_public_property: { step: S, section: 'Design and professionals', kind: 'yn', src: 'new', label: 'Will an awning or canopy project over public property?' },

  // ---- Scope: electrical
  el_scope: { step: S, section: 'Electrical', kind: 'multi', src: 'form', label: 'What does the electrical work include?', hint: 'Choose all that apply.', options: opts(EL_SCOPE_LABELS, EL_SCOPES) },
  equipment_outdoors: {
    step: S, section: 'Electrical', kind: 'yn', src: 'new',
    label: 'Will any of the heat pump, air conditioner, generator or EV charger equipment be outdoors?',
    hint: 'For example a heat pump unit beside the house or a charger in the driveway. Answer No if it is all inside, such as a charger on a garage wall. Outdoor equipment needs a site plan showing where it goes.',
  },
  el_service_type: { step: S, section: 'Electrical', kind: 'choice', src: 'form', label: 'Is the service overhead or underground?', options: [{ value: 'overhead', label: 'Overhead' }, { value: 'underground', label: 'Underground' }] },
  // m1: the value is asked with the scope it prices.
  electrical_value: { step: S, section: 'Electrical', kind: 'number', src: 'form', unit: '$', label: 'Value of the electrical work ($)', hint: 'Materials, fixtures and labour. Used for the permit fee.' },
  electrical_value_estimate: { step: S, section: 'Electrical', kind: 'yn', src: 'form', unsure: false, label: 'Is this value an estimate only?' },
  heat_pump_generator_ac_ev: { step: S, section: 'Electrical', kind: 'yn', src: 'form' },
  is_heat_pump_only: { step: S, section: 'Electrical', kind: 'yn', src: 'new', label: 'Is the work only a heat pump installation?' },
  ev_charger: { step: S, section: 'Electrical', kind: 'yn', src: 'form' },
  el_new_or_relocated_service: { step: S, section: 'Electrical', kind: 'yn', src: 'form', label: 'Is the electrical service new or being relocated?' },
  el_temporary_service: { step: S, section: 'Electrical', kind: 'yn', src: 'form', label: 'Do you need a temporary construction power service?' },

  // ---- Scope: plumbing, gas, sprinklers
  mech_scope: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'multi', src: 'form', label: 'What does the work include?', hint: 'Choose all that apply. We ask only about the parts you choose.', options: opts(MECH_SCOPE_LABELS, MECH_SCOPES) },
  hydronic_heating: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'form', label: 'Is there radiant hot water (hydronic) heating?' },
  geothermal: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'choice', src: 'form', label: 'Is there a geothermal system?', options: opts(GEOTHERMAL_LABELS) },
  mech: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'mech', src: 'form', optional: true, label: 'Plumbing, drainage and hot water quantities', hint: 'Used for the fee estimate. Leave blank anything that does not apply.' },
  new_sprinkler_system: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'new' },
  sprinkler_heads_new_or_relocated: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'number', src: 'form', integer: true, label: 'Number of new or relocated sprinkler heads' },
  gas_work: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'new', label: 'Is there any gas piping or gas appliance work?', hint: 'Gas permits are issued by Technical Safety BC, not the District.' },
  fuel_fired_or_chimney: { step: S, section: 'Plumbing, gas and sprinklers', kind: 'yn', src: 'new', label: 'Are you installing or changing a fuel-fired appliance, masonry fireplace, wood stove or chimney?' },

  // ---- Scope: approvals
  approvals_in_hand: { step: S, section: 'Approvals you already have', kind: 'multi', src: 'new', optional: true, label: 'Which of these approvals do you already have?', hint: 'Tick only approvals that have been issued. Staff will check them.' },

  // ---- Asked on the contacts step (owner types and contractor block)
  owner_is_corporation: { step: 'people', section: 'Owners', kind: 'handled', src: 'form' },
  owner_is_strata_corporation: { step: 'people', section: 'Owners', kind: 'handled', src: 'form' },
  contractor: { step: 'people', section: 'Contractor', kind: 'handled', src: 'form' },
  contractor_business_licence: { step: 'people', section: 'Contractor', kind: 'handled', src: 'form' },
};

/** Mechanical quantity inputs (S51), all optional. */
export const MECH_FIELDS: { key: string; label: string; kind: 'number' | 'check' | 'list'; hint?: string }[] = [
  { key: 'fixtures', label: 'Plumbing fixtures (total, including floor drains)', kind: 'number' },
  { key: 'repipe_units', label: 'Multi-family re-pipe: number of units', kind: 'number' },
  { key: 'pool_hot_tub', label: 'Pool, spa or hot tub supply and drainage', kind: 'check' },
  { key: 'drain_tile', label: 'Drain tile (house or duplex)', kind: 'check' },
  { key: 'roof_drainage', label: 'Roof drainage and rainwater leaders (house or duplex)', kind: 'check' },
  { key: 'drain_tile_m', label: 'Drain tile, metres (other buildings)', kind: 'number' },
  { key: 'rainwater_leaders', label: 'Rainwater leaders (other buildings)', kind: 'number' },
  { key: 'utility_services_m', label: 'Utility service lines: length of each in metres', kind: 'list', hint: 'One number per line, separated by semicolons or spaces, for example: 12; 45' },
  { key: 'hot_water_input_kbtu', label: 'Hot water heating input (thousands of BTU/h)', kind: 'number' },
  { key: 'sprinkler_devices', label: 'Standpipes, fire department connections and alarm or flow devices', kind: 'number' },
];

/** The mechanical quantity inputs that apply (workflow audit M8, M9): by permit, scope and building type. */
export function mechFieldsFor(v: Answers): typeof MECH_FIELDS {
  if (v.permit === 'SPR') return MECH_FIELDS.filter((f) => f.key === 'sprinkler_devices');
  const scope = v.mech_scope;
  // m9: only the parts of the plumbing work that were chosen.
  if (!scope?.length) return [];
  const house = v.building_type === 'sfd' || v.building_type === 'duplex' || v.building_type === 'coach_house';
  const want = (key: string): boolean => {
    switch (key) {
      case 'sprinkler_devices':
        return false;
      case 'fixtures':
        return !scope || scope.includes('fixtures');
      case 'repipe_units':
        return v.building_type === 'multi_family' && (!scope || scope.includes('repipe'));
      case 'pool_hot_tub':
        // n14: ticked in the scope list (it sets the fee line), not shown under the fixture count.
        return false;
      case 'drain_tile':
      case 'roof_drainage':
        return house && (!scope || scope.includes('drainage'));
      case 'drain_tile_m':
      case 'rainwater_leaders':
        return !house && (!scope || scope.includes('drainage'));
      case 'utility_services_m':
        return !scope || scope.includes('drainage') || scope.includes('water_service');
      case 'hot_water_input_kbtu':
        return !scope || scope.includes('hydronic');
      default:
        return true;
    }
  };
  return MECH_FIELDS.filter((f) => want(f.key));
}

/**
 * The plumbing quantities that must be entered (they set the fee for the parts of the work ticked):
 * fixtures, hot water heating input, re-pipe units. Walkthrough 2, P6-1: the step labels them the
 * same way validation treats them.
 */
export const MECH_REQUIRED: Record<string, { scope: MechScope; message: string }> = {
  fixtures: { scope: 'fixtures', message: 'Enter the number of plumbing fixtures.' },
  hot_water_input_kbtu: { scope: 'hydronic', message: 'Enter the hot water heating input in thousands of BTU/h.' },
  repipe_units: { scope: 'repipe', message: 'Enter the number of units being re-piped.' },
};

/** Keys of the shown plumbing quantity inputs that are required for these answers. */
export function mechRequiredKeys(v: Answers): string[] {
  if (v.permit !== 'MECH' || !v.mech_scope) return [];
  const scope = v.mech_scope;
  return mechFieldsFor(v).map((f) => f.key).filter((k) => MECH_REQUIRED[k] !== undefined && scope.includes(MECH_REQUIRED[k].scope));
}

export function specFor(field: QuestionField): FieldSpec {
  return FIELD_SPECS[field] ?? { step: 'scope', section: 'Design and professionals', kind: 'yn', src: 'new' };
}

/**
 * The spec as shown for these answers. Only the label and hint can change:
 * for a demolition permit the construction value is the cost of the
 * demolition work (plain-language review P5).
 */
export function specIn(field: QuestionField, v: Answers): FieldSpec {
  const spec = specFor(field);
  // m15: on a separate demolition of a garage or outbuilding, the record year is the main building's.
  if (field === 'built_pre_1990' && v.permit === 'DEMO' && ['garage_carport', 'accessory', 'retaining_wall', 'other'].includes(v.demolition_structure ?? '')) {
    return { ...spec, label: 'Was the structure being demolished built before 1990?', hint: 'The year built in the District record is for the main building, not this structure. Older structures may contain asbestos or lead.' };
  }
  if (field === 'construction_value' && v.permit === 'DEMO') {
    return { ...spec, label: 'Cost of the demolition work ($)', hint: 'Your best estimate, including labour, disposal and equipment.' };
  }
  // M6: on an electrical permit the suite question is about the existing house too.
  if (field === 'includes_secondary_suite' && v.permit === 'EL') {
    return { ...spec, label: 'Does the house have, or will this work create, a secondary suite?', hint: undefined };
  }
  if (field === 'unit_number' && v.building_type === 'duplex') {
    return { ...spec, label: 'Which unit of the duplex is the work in?', hint: 'For example: upper, lower, or the unit number.' };
  }
  if (field === 'mech' && v.permit === 'SPR') {
    return { ...spec, label: 'Standpipes, fire department connections and alarm or flow devices', hint: 'Used for the fee estimate. Leave blank if there are none.' };
  }
  if (field === 'mech' && v.permit === 'MECH') {
    const required = mechRequiredKeys(v).length > 0;
    return required
      ? { ...spec, optional: false, label: 'Quantities for the permit fee', hint: 'The fee is set from these, so the ones not marked (optional) must be filled in. Only the parts of the work you chose above are listed.' }
      : { ...spec, label: 'Quantities for the fee estimate', hint: 'Only the parts of the work you chose above.' };
  }
  // With the scope multi-select, geothermal is ticked there: the question is only which kind.
  if (field === 'geothermal' && v.permit === 'MECH' && v.mech_scope) {
    return { ...spec, label: 'Which kind of geothermal system?', options: spec.options?.filter((o) => o.value !== 'none') };
  }
  return spec;
}

/** The question is a follow-up whose parent was answered "Not sure" (it is then optional). */
export function isUnsureFollowUp(field: QuestionField, v: Answers): boolean {
  const parent = specFor(field).parent;
  return parent !== undefined && (v as Record<string, unknown>)[parent] === 'unknown';
}

const TRADE = ['EL', 'MECH', 'SPR'];

/**
 * The questions the form shows: evaluate()'s questions, except that a trade
 * permit shows "Where is the work?" (`trade_where`) instead of the
 * building-permit `work` list (workflow audit C2, M1). Always asked on a trade
 * permit, whatever the year built.
 */
export function shownQuestions(ev: Evaluation, v: Answers): QuestionItem[] {
  if (!TRADE.includes(v.permit ?? '')) return ev.questions;
  const qs = ev.questions.filter((q) => q.field !== 'work');
  const at = Math.max(0, qs.findIndex((q) => q.field === 'building_type') + 1);
  qs.splice(at, 0, { field: 'trade_where', prompt: 'Where is the work?', rowIds: ['EL-011'], answered: v.trade_where !== undefined });
  return qs;
}
