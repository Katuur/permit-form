/**
 * RULES CONTRACT for the District of West Vancouver building and trade permit form.
 *
 * Types and function signatures. The functions delegate to the rule modules in
 * this folder (one module per permit area; see evaluate.ts). The behaviour
 * of every function is specified in docs/RULES-CONTRACT.md, which maps every
 * row of research/requirements-matrix.md to the output it produces. Where this
 * file and the document disagree, the document wins and this file is a bug.
 *
 * Naming: `Parcel` and `Answers` fields use the matrix trigger vocabulary
 * names exactly (`parcel.year_built` → `parcel.year_built`, `ans.work` →
 * `answers.work`), so triggers in the matrix read directly against these types.
 * Fields the matrix does not name are marked "(engineer-added)".
 */

import { evaluateRules } from './evaluate';
import type { ExistingBuilding, TradeWhere } from './derive';
import { buildApplicationPackage } from './package';
import { completeness, pdfSignature, validateUploadFile } from './upload';


// =====================================================================
// Shared scalars
// =====================================================================

/**
 * Tri-state answer. `undefined` (the property is absent) means "not answered
 * yet". How each state counts in a trigger is fixed in RULES-CONTRACT.md §2.2:
 * for an ordinary trigger, 'yes' and 'unknown' fire (unknown adds the field to
 * `unsureAnswers` and sets `staffToConfirm`), 'no' and unanswered do not. For
 * fields marked `@exemption`, only 'yes' grants the exemption.
 */
export type YesNoUnknown = 'yes' | 'no' | 'unknown';

/** The permit this application is for (`ans.permit`). MECH = plumbing, drainage and hot water heating (Building Bylaw Part 14). */
export type PermitType = 'BP' | 'DEMO' | 'EL' | 'MECH' | 'SPR';
export const PERMIT_TYPES: readonly PermitType[] = ['BP', 'DEMO', 'EL', 'MECH', 'SPR'];

/** `ans.building_type`. For DEMO-only applications use `demolition_structure` instead. */
export type BuildingType =
  | 'sfd'
  | 'duplex'
  | 'coach_house'
  | 'multi_family'
  | 'commercial'
  | 'institutional'
  | 'industrial'
  | 'accessory';
export const BUILDING_TYPES: readonly BuildingType[] = [
  'sfd', 'duplex', 'coach_house', 'multi_family', 'commercial', 'institutional', 'industrial', 'accessory',
];

/**
 * `ans.work`: the primary scope. Further scopes of the same building permit go in
 * `ans.additional_works` (S01 A31 lets the applicant tick several; applicant review C2).
 */
export type WorkType =
  | 'new'
  | 'addition'
  | 'alteration_interior'
  | 'alteration_exterior'
  | 'alteration_both'
  | 'repair'
  | 'tenant_improvement'
  | 'demolition_only'
  | 'pool_new'
  | 'pool_decommission'
  | 'pool_repair'
  | 'secondary_suite'
  | 'garage_carport'
  | 'accessory_structure'
  | 'retaining_wall'
  | 'solar'
  | 'power_pole'
  | 'deck'
  | 'building_move'
  | 'temporary_building';
export const WORK_TYPES: readonly WorkType[] = [
  'new', 'addition', 'alteration_interior', 'alteration_exterior', 'alteration_both', 'repair', 'tenant_improvement',
  'demolition_only', 'pool_new', 'pool_decommission', 'pool_repair', 'secondary_suite', 'garage_carport',
  'accessory_structure', 'retaining_wall', 'solar', 'power_pole', 'deck', 'building_move', 'temporary_building',
];

/** `ans.applicant_role`. `tenant` is offered only on the MF/commercial form (S32). */
export type ApplicantRole = 'owner' | 'architect_designer' | 'contractor' | 'agent' | 'tenant' | 'demolition_contractor';
export const APPLICANT_ROLES: readonly ApplicantRole[] = [
  'owner', 'architect_designer', 'contractor', 'agent', 'tenant', 'demolition_contractor',
];

/** `ans.code_part`: BC Building Code Part, declared by the applicant or designer. */
export type CodePart = 3 | 9 | 'unknown';

/** BCBC major occupancy classes on S32 p.1 (`ans.occupancy_classes`). */
export type OccupancyClass = 'A1' | 'A2' | 'A3' | 'A4' | 'B1' | 'B2' | 'B3' | 'C' | 'D' | 'E' | 'F1' | 'F2' | 'F3';
export const OCCUPANCY_CLASSES: readonly OccupancyClass[] = [
  'A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'C', 'D', 'E', 'F1', 'F2', 'F3',
];

/** `ans.variance`. */
export type Variance = 'none' | 'bov' | 'dvp';
/** `ans.rock_removal` (PRE-ROCK). */
export type RockRemoval = 'none' | 'blasting' | 'rock_breaking';
/** `ans.geothermal` (MECH-011). */
export type Geothermal = 'none' | 'ground' | 'ocean';
/** `ans.storm_outlet` (MECH-013, S54 §5). */
export type StormOutlet = 'sewer' | 'ditch' | 'stream' | 'ocean' | 'dry_well';
/** Existing structure being demolished (S02 structure type) (engineer-added name for the S02 field). */
export type DemolitionStructure =
  | 'sfd'
  | 'duplex'
  | 'multi_family'
  | 'commercial'
  | 'garage_carport'
  | 'accessory'
  | 'retaining_wall'
  | 'other';
/**
 * What the electrical work includes (S46 J7, "service / scope"; workflow audit
 * M10). One multi-select replaces the separate heat pump / EV / service
 * questions; the yes/no answers the rules read are derived from it (§2.2).
 */
export type ElScope =
  | 'main_service'
  | 'service_relocation'
  | 'temporary_service'
  | 'heat_pump'
  | 'air_conditioner'
  | 'generator'
  | 'ev_charger'
  | 'low_voltage'
  | 'wiring';
export const EL_SCOPES: readonly ElScope[] = [
  'main_service', 'service_relocation', 'temporary_service', 'heat_pump', 'air_conditioner', 'generator', 'ev_charger', 'low_voltage', 'wiring',
];
/**
 * What the plumbing, drainage and hot water heating work includes (S51
 * sections; workflow audit M8). The yes/no answers the rules read are derived
 * from it (§2.2).
 */
export type MechScope =
  | 'fixtures'
  | 'repipe'
  | 'drainage'
  | 'water_service'
  | 'hydronic'
  | 'geothermal'
  | 'lawn_sprinkler'
  | 'grease_interceptor'
  /** Pool, spa or hot tub supply and drainage (S51; F-PL-4). Sets `mech.pool_hot_tub` (applicant walkthrough 2, n14). */
  | 'pool_hot_tub';
export const MECH_SCOPES: readonly MechScope[] = [
  'fixtures', 'repipe', 'drainage', 'water_service', 'hydronic', 'geothermal', 'lawn_sprinkler', 'grease_interceptor', 'pool_hot_tub',
];
/** Trade work inside a building-permit project (`ans.trade_work`; applicant review M7). */
export type TradeWork = 'electrical' | 'plumbing' | 'sprinklers';
export const TRADE_WORKS: readonly TradeWork[] = ['electrical', 'plumbing', 'sprinklers'];
/** Who builds a new home (`ans.home_warranty_route`; BP-ALL-016). */
export type HomeWarrantyRoute = 'licensed_builder' | 'owner_builder' | 'exempt' | 'unknown';
/** Pool type (`ans.pool_type`). */
export type PoolType = 'in_ground' | 'above_ground' | 'hot_tub';
/** Where a value shown as "From District records" ended up (workflow audit m8). */
export interface RecordSource {
  field: QuestionField;
  /** The value the District records suggest. */
  record: string;
  /** The value in the application. */
  value: string;
  /** records = taken from the records; confirmed = applicant ticked "Yes, that's right"; changed = applicant chose another value. */
  source: 'records' | 'confirmed' | 'changed';
}

/** Energy compliance route for new Part 9 buildings (BP-SFD-014 / BP-SFD-015) (engineer-added). */
export type EnergyPath = 'step_code' | 'passive_house';
/** Solar installation type (BP-SOL-002/003) (engineer-added). */
export type SolarType = 'pv' | 'hot_water' | 'both';

/**
 * Registered Professional disciplines. The eight on S32 p.2 §2(c) plus the two
 * Part 9 disciplines S01 names (building envelope, civil/stormwater).
 */
export type Discipline =
  | 'architectural'
  | 'structural'
  | 'mechanical'
  | 'plumbing'
  | 'fire_suppression'
  | 'electrical'
  | 'geotechnical'
  | 'landscaping'
  | 'building_envelope'
  | 'civil_stormwater';
export const DISCIPLINES: readonly Discipline[] = [
  'architectural', 'structural', 'mechanical', 'plumbing', 'fire_suppression', 'electrical', 'geotechnical',
  'landscaping', 'building_envelope', 'civil_stormwater',
];

/** `parcel.heritage_status`. GIS yields only 'register' or 'none' today (Q-HER-1). */
export type HeritageStatus = 'register' | 'lower_caulfeild_hca' | 'none';

// =====================================================================
// Parcel (decoded GIS data; see src/data/parcels.ts toRulesParcel)
// =====================================================================

export interface Parcel {
  /** Row in data/parcels.json. */
  row: number;
  /** Civic address without unit, e.g. "22 Glenmore Drive". */
  civic_address: string;
  unit: string | null;
  /** "101-2167 Bellevue Avenue". */
  address_label: string;
  pid: string | null;
  folio: string | null;
  legal_description: string | null;
  postal_code: string | null;
  /** `parcel.zone`, e.g. "RS3"; split-zoned lots join codes with "/". */
  zone: string | null;
  /** `parcel.zoning_class`, e.g. "Single Family Residential". */
  zoning_class: string | null;
  zone_bylaw_url: string | null;
  /** `parcel.lot_area_m2`; for strata units this is the whole strata lot. */
  lot_area_m2: number | null;
  /** `parcel.year_built`; null for about 36% of rows. */
  year_built: number | null;
  ocp_designation: string | null;
  /** `parcel.actual_use` (BC Assessment actual use). */
  actual_use: string | null;
  neighbourhood: string | null;
  is_strata_unit: boolean;
  wildfire_dpa: boolean;
  foreshore_dpa: boolean;
  heritage_status: HeritageStatus;
  /** Raw heritage layer label (Registered, Designated, Designated & HRA, Nominated, Support) or null. */
  heritage_status_raw: string | null;
  /** `parcel.nesting_buffer`; null = unknown (always null in the 2026-12-06 snapshot). */
  nesting_buffer: boolean | null;
  /** Always null today: no watercourse layer is published. */
  watercourse: boolean | null;
  /**
   * `parcel.dpa_codes` (batch 2, proposed): OCP DPA/HCA codes covering the
   * parcel, e.g. ["NE13", "BF-B11"]. null = not known (always null today, Q-DP-8).
   * Wildfire (NE1) and foreshore (NE2) are carried by the booleans above.
   */
  dpa_codes: string[] | null;
  /** `parcel.elevation_m`; always null today. */
  elevation_m: number | null;
  /** Snapshot date of the parcel data. */
  data_as_of: string;
}

// =====================================================================
// Answers
// =====================================================================

export interface Person {
  name: string;
  company?: string;
  address?: string;
  postal_code?: string;
  phone?: string;
  cell?: string;
  email?: string;
}

/** One registered owner (S33 needs every one; the list is repeatable). */
export interface Owner extends Person {
  /** Owner signs S33/S34 as a signing officer of a company. */
  signing_officer?: boolean;
}

export interface Contractor extends Person {
  /** WV or North Shore inter-municipal business licence number (BP-ALL-031, EL-002, MECH-005). */
  business_licence?: string;
  /** Issuer of an inter-municipal licence (S46). */
  inter_municipal_issuer?: 'cnv' | 'dnv';
  /** Electrical contractor licence # (S46) or plumbing/sprinkler TQ# (S51). */
  trade_licence?: string;
  /** Field Safety Representative name, registration number and class (S46 J6; EL-001). */
  fsr_name?: string;
  fsr_number?: string;
  fsr_class?: string;
}

/** Plumbing, drainage, hot water and sprinkler quantities from S51 (fee inputs). All optional. */
export interface MechanicalQuantities {
  /** Total plumbing fixtures (S51 fixture list incl. floor drains). F-PL-1/F-PL-2. */
  fixtures?: number;
  /** Multi-family re-pipe: number of units. F-PL-3. */
  repipe_units?: number;
  /** Pool / spa / hot tub supply and drainage. F-PL-4. */
  pool_hot_tub?: boolean;
  /** SFD/duplex drain tile (tick). F-DR-1. */
  drain_tile?: boolean;
  /** SFD/duplex roof drainage incl. rainwater leaders (tick). F-DR-2. */
  roof_drainage?: boolean;
  /** Other buildings: metres of drain tile. F-DR-3. */
  drain_tile_m?: number;
  /** Other buildings: number of rainwater leaders. F-DR-4. */
  rainwater_leaders?: number;
  /** Utility service lines (water, sanitary, storm): length of each in metres. F-DR-5 (one line per entry). */
  utility_services_m?: number[];
  /** Hot water heating appliance input in thousands of BTU/h. F-HW-1. */
  hot_water_input_kbtu?: number;
  /** Standpipes, FD connections, Siamese, alarm valves, dry valves, flow switches (count). F-SP-2. */
  sprinkler_devices?: number;
}

/**
 * Everything the applicant answers. Every property is optional: absent means
 * "not answered yet". `evaluate` must accept any partial object.
 */
export interface Answers {
  // ---- core (always asked) ----
  permit?: PermitType;
  building_type?: BuildingType;
  work?: WorkType;
  /**
   * Other types of work in the same building permit (S01 A31 multi-select; applicant review C2), e.g. a
   * pool with a deck, or a suite with an addition. Only combinations `combinableWork` allows are read;
   * requirements are the union of each work's requirements (RULES-CONTRACT.md §2.5). Building permits only.
   */
  additional_works?: WorkType[];
  description?: string;
  /**
   * The generated summary the applicant's edited `description` was based on (applicant review M11). When
   * the summary written from the current answers differs, the form warns that the description may be out
   * of date. Not used by any rule. (engineer-added, UI)
   */
  description_basis?: string;
  applicant_role?: ApplicantRole;
  applicant?: Person;
  owners?: Owner[];
  tenant?: Person;
  designer?: Person;
  contractor?: Contractor;
  site_contact?: Person;
  inspection_email?: string;
  /**
   * Contact details of the Registered Professionals, by discipline. Not used
   * by any rule: the Schedule B is the requirement. Recorded so the package
   * names them. (engineer-added, UI)
   */
  professionals?: Partial<Record<Discipline, Person>>;
  /**
   * Address typed by the applicant when no parcel matched (parcel is null), e.g.
   * "1234 Example Road, Unit 5, V7S 1A1". Not used by any rule; recorded so the
   * package says where the work is. (engineer-added, UI)
   */
  site_address?: string;
  /** MyDistrict access code: 4–6 digits (S32 A21). Treated as a PIN. */
  mydistrict_access_code?: string;
  /** `ans.construction_value` in dollars. */
  construction_value?: number;
  /**
   * Applicant's notes for staff ("Anything else staff should know?"), shown
   * after the generated summary of work. Not used by any rule. (engineer-added, UI)
   */
  notes?: string;
  /**
   * Trade permits: "Where is the work?" (workflow audit Table D). The form maps
   * it onto `work` (existing building → alteration_interior, new building →
   * new, service only → no work), so RENO and EL-011 read it. Not read by any
   * rule directly. (engineer-added, UI)
   */
  trade_where?: TradeWhere;
  /** The contractor is the applicant (contractor details copied from the applicant). Not used by any rule. (engineer-added, UI) */
  contractor_is_applicant?: boolean;
  /** Owner 1 is the applicant (an owner applying; applicant review M3). Not used by any rule. (engineer-added, UI) */
  owner_is_applicant?: boolean;
  /** The architect or designer is the applicant (applicant review M3). Not used by any rule. (engineer-added, UI) */
  designer_is_applicant?: boolean;
  /**
   * Trade permit in a new building under construction: the building permit number, if issued
   * (applicant review M13; S46/S51 ask for the construction address and description). Not used by any
   * rule. (engineer-added)
   */
  related_bp_number?: string;
  /**
   * Trade permit in an existing building: will the work open walls, ceilings or floors or remove
   * building materials? This is what makes trade work "renovation work" for the hazmat survey (EL-011,
   * applicant review M6). 'no' = no survey; 'yes' / 'unknown' = survey, flagged Q-HAZ-2. (engineer-added)
   */
  trade_opens_building?: YesNoUnknown;
  /**
   * Building permit for work on an existing building: the trade work it includes, each of which needs its
   * own District permit (BP-TI-004, MECH-001, EL-001, SPR-001; applicant review M7). An empty list = none.
   * (engineer-added)
   */
  trade_work?: TradeWork[];
  /**
   * Who builds the new home (Homeowner Protection Act; BP-ALL-016; applicant review M8). Replaces the
   * yes/no `residential_hpa_applies` (still read when this is absent). (engineer-added)
   */
  home_warranty_route?: HomeWarrantyRoute;
  /** Deck: height of the deck floor above the ground (m) and area (m²) (applicant review M9). Not used by any rule. (engineer-added) */
  deck_height_m?: number;
  deck_area_m2?: number;
  /** Pool: type (applicant review M9). Not used by any rule. (engineer-added) */
  pool_type?: PoolType;
  /** Values pre-filled from District records and what became of them (workflow audit m8). Not used by any rule. (engineer-added, UI) */
  record_sources?: RecordSource[];

  // ---- ownership (BP-ALL-003) ----
  owner_is_corporation?: YesNoUnknown;
  owner_is_strata_corporation?: YesNoUnknown;

  // ---- building and scope ----
  code_part?: CodePart;
  occupancy_classes?: OccupancyClass[];
  business_name?: string;
  operation_type?: string;
  /**
   * Unit or suite the work is in, when the building has several (S32 address; S46/S51 construction
   * address). Pre-filled from `parcel.unit`. Not read by any rule (applicant walkthrough 2, P4-1, n14). (engineer-added)
   */
  unit_number?: string;
  demolish_existing?: YesNoUnknown;
  /** (engineer-added name for the S02 structure-type field.) */
  demolition_structure?: DemolitionStructure;
  /** Units being demolished for a multi-family demolition (S02). */
  demolition_units?: number;
  new_dwelling_units?: number;
  addition_area_m2?: number;
  /** Floor area altered by an alteration (engineer-added; BP-SFD-012 / BP-ALT-006 "alteration area"). */
  alteration_area_m2?: number;
  /** Total floor area of the building after the work (engineer-added; BP-MFC-009, BP-MFC-005). */
  building_floor_area_m2?: number;
  /** Floor area of an accessory building (engineer-added; BP-ACC-001 `floor_area_m2`). */
  accessory_floor_area_m2?: number;
  storeys?: number;
  has_basement?: YesNoUnknown;
  /** Number of buildings in the project (engineer-added; BP-MFC-005). */
  building_count?: number;
  /** A new SFD/duplex will include a secondary suite (engineer-added; BP-SS-004, BP-SS-005, S36 §A). */
  includes_secondary_suite?: YesNoUnknown;
  /** Change of use or occupancy (`ans.change_of_use`, BP-TI-006). */
  change_of_use?: YesNoUnknown;
  /** Part 9 building with common egress systems and firewalls (engineer-added; BP-MFC-006, BP-TI-008). */
  common_egress_firewalls?: YesNoUnknown;
  /**
   * Work inside one strata unit: does it change exits, corridor walls or the fire separations between the
   * unit and the rest of the building? Gates BP-MFC-006 / BP-TI-008 for one unit (applicant walkthrough 2,
   * P2-1). (engineer-added)
   */
  unit_affects_fire_separations?: YesNoUnknown;
  /** Water-penetration repair to a multi-family residential building (engineer-added; F-BP-R2). */
  water_penetration_repair?: YesNoUnknown;
  /** Awning or canopy over public property (engineer-added; BP-MFC-020). */
  awning_over_public_property?: YesNoUnknown;
  /**
   * @exemption Building meets every BP-MFC-009 wood-frame exemption condition (all-wood frame,
   * no metal cladding, no Low-E glass, no below-grade floor, < 5,000 m², < 12 m) (engineer-added).
   */
  radio_exempt_wood_frame?: YesNoUnknown;
  /**
   * What stands on the lot (engineer-added; workflow audit C6). Pre-filled from
   * the parcel record (src/rules/derive.ts), changeable by the applicant. When
   * absent the rules derive it from the parcel. 'none' hides the existing-
   * building questions (`built_pre_1990`, `demolish_existing`, `hazmat_acknowledged`).
   */
  existing_building?: ExistingBuilding;
  /**
   * The work is all inside the building: no change to the outside, the lot or
   * the floor area (engineer-added; workflow audit M12). Asked for interior-type
   * building-permit work; 'yes' skips the site, tree, creek and variance
   * questions (flagged for staff, warning `interior-only-work`); 'no' or
   * 'unknown' asks them.
   */
  interior_only?: YesNoUnknown;
  /** Built before 1990, asked only when `parcel.year_built` is null (S01 p.1). (engineer-added name) */
  built_pre_1990?: YesNoUnknown;
  /** S32 p.1 hazmat acknowledgement checkbox. */
  hazmat_acknowledged?: boolean;

  // ---- planning ----
  variance?: Variance;
  /** A Development Permit applies to the project (BP-MFC-037). */
  dp_issued?: YesNoUnknown;
  /** Prerequisite approvals the applicant already holds (status 'obtained'). (engineer-added) */
  approvals_in_hand?: PrerequisiteId[];
  form_character_dpa?: YesNoUnknown;
  /** Fallback for `parcel.wildfire_dpa` when no parcel was found (S01 asks it). (engineer-added) */
  wildfire_dpa?: YesNoUnknown;
  /** Fallback for `parcel.foreshore_dpa` when no parcel was found (S01 asks it). (engineer-added) */
  foreshore_dpa?: YesNoUnknown;
  /** Property is in the Lower Caulfeild HCA (no GIS flag, Q-HER-1). (engineer-added) */
  in_lower_caulfeild_hca?: YesNoUnknown;
  /** @exemption s.219 Wildland Fire Management covenant on title (PRE-WF exemption). */
  wildfire_covenant?: YesNoUnknown;
  creek_on_site?: YesNoUnknown;
  within_15m_top_of_bank?: YesNoUnknown;
  within_15m_natural_boundary_ocean?: YesNoUnknown;

  // ---- site and land development ----
  grinder_pump?: YesNoUnknown;
  driveway_change?: YesNoUnknown;
  work_on_district_land?: YesNoUnknown;
  /** Construction will occupy a District highway, e.g. storage or a site office (BP-ALL-018). (engineer-added) */
  street_occupancy?: YesNoUnknown;
  excavation?: YesNoUnknown;
  excavation_exceeds_1to1_to_property_line?: YesNoUnknown;
  underpinning?: YesNoUnknown;
  tower_crane?: YesNoUnknown;
  flood_hazard?: YesNoUnknown;
  stormwater_pumped?: YesNoUnknown;
  infiltration_system?: YesNoUnknown;
  storm_outlet?: StormOutlet;
  private_sewage?: YesNoUnknown;
  private_water?: YesNoUnknown;
  private_storm?: YesNoUnknown;
  /** Provincial highway access permit or health authority approval needed (BP-ALL-011). (engineer-added) */
  other_authority_approval?: YesNoUnknown;
  protected_trees_to_cut?: YesNoUnknown;
  /** Number of protected trees to cut (engineer-added; PRE-TREE fee, F-DEP-7). */
  protected_trees_count?: number;
  /** Protected trees, a neighbour's root zone, boulevard trees or District land within 3 m of the work (engineer-added; BP-ALL-023). */
  trees_near_work?: YesNoUnknown;
  soil_removal_or_deposit?: YesNoUnknown;
  /** @exemption Soil work is shown accurately on the BP drawings (PRE-SOIL s.5.1.2). */
  soil_shown_on_bp_drawings?: YesNoUnknown;
  soil_max_depth_m?: number;
  rock_removal?: RockRemoval;
  rock_volume_m3?: number;
  contaminated_soils?: YesNoUnknown;
  retaining_wall_exposed_height_m?: number;
  /** Slope steeper than 2H:1V, or parallel walls closer than 2H:1V (engineer-added; BP-RW-002). */
  retaining_wall_steep_or_tiered?: YesNoUnknown;

  // ---- design and professionals ----
  structural_change?: YesNoUnknown;
  no_roof_overhangs?: YesNoUnknown;
  envelope_nonprescriptive?: YesNoUnknown;
  energy_path?: EnergyPath;
  energy_lces?: YesNoUnknown;
  alternative_solution?: YesNoUnknown;
  residential_hpa_applies?: YesNoUnknown;
  cp_program?: YesNoUnknown;
  /** Registered Professionals already engaged (engineer-added; BP-SFD-011, BP-MFC-007, BP-TI-010). */
  registered_professionals?: Discipline[];
  vch_regulated_use?: YesNoUnknown;
  grease_interceptor?: YesNoUnknown;

  // ---- solar ----
  solar_type?: SolarType;
  /** Solar hot water alters the plumbing system (S43). (engineer-added) */
  solar_plumbing_altered?: YesNoUnknown;
  /** `ans.solar_hot_water`; derived from `solar_type` when absent (hot_water/both → 'yes'). */
  solar_hot_water?: YesNoUnknown;

  // ---- electrical (EL) ----
  /** What the electrical work includes (S46 J7). When present, the five EL yes/no answers below are derived from it (§2.2). (engineer-added) */
  el_scope?: ElScope[];
  /** Main or temporary service: overhead or underground (S46 J7). (engineer-added) */
  el_service_type?: 'overhead' | 'underground';
  /** "Is this an estimate only?" for the electrical value (S46 J8). (engineer-added) */
  electrical_value_estimate?: YesNoUnknown;
  heat_pump_generator_ac_ev?: YesNoUnknown;
  ev_charger?: YesNoUnknown;
  /**
   * Will any heat pump, air conditioner, generator or EV charger equipment be outdoors? EL-004 site plan:
   * 'yes' or unanswered = firm; 'no' (all indoors) = flagged; 'unknown' = flagged (applicant walkthrough 2, P1-1). (engineer-added)
   */
  equipment_outdoors?: YesNoUnknown;
  is_heat_pump_only?: YesNoUnknown;
  /** New or relocated electrical service (EL-008). (engineer-added) */
  el_new_or_relocated_service?: YesNoUnknown;
  /** Temporary construction service (F-EL-3). (engineer-added) */
  el_temporary_service?: YesNoUnknown;
  /** Value of electrical work in dollars (EL-006). Defaults to 4% of construction_value for the fee. (engineer-added) */
  electrical_value?: number;
  homeowner_doing_own_work?: YesNoUnknown;
  /** `ans.contractor_business_licence` — mirrored from contractor.business_licence when absent. */
  contractor_business_licence?: string;

  // ---- mechanical / sprinkler ----
  /** What the plumbing work includes (S51). When present, the MECH yes/no answers are derived from it (§2.2). (engineer-added) */
  mech_scope?: MechScope[];
  /** Radiant hot water (hydronic) heating (MECH-004). (engineer-added) */
  hydronic_heating?: YesNoUnknown;
  geothermal?: Geothermal;
  /** Lawn sprinkler backflow preventer (MECH-010). (engineer-added) */
  lawn_sprinkler_backflow?: YesNoUnknown;
  /** New or replaced drainage (MECH-007). (engineer-added) */
  drainage_work?: YesNoUnknown;
  /** New sprinkler system (SPR-002). (engineer-added) */
  new_sprinkler_system?: YesNoUnknown;
  sprinkler_heads_new_or_relocated?: number;
  mech?: MechanicalQuantities;

  // ---- gas and fuel-fired appliances ----
  /** Any gas piping or gas appliance work (GAS-001 → Technical Safety BC). (engineer-added) */
  gas_work?: YesNoUnknown;
  /** Install or alter a fuel-fired appliance, masonry fireplace, wood-burning appliance or chimney (BP-OTH-003, GAS-002). (engineer-added) */
  fuel_fired_or_chimney?: YesNoUnknown;

  // ---- what happens next ----
  /** The coach house or suite will be rented (BP-CH-005, BP-SS-006). (engineer-added) */
  suite_rented?: YesNoUnknown;
}

/** Keys of Answers that can appear as follow-up questions. */
export type QuestionField = keyof Answers;

// =====================================================================
// Evaluation output
// =====================================================================

/** Matrix row id, e.g. "BP-ALL-019", "PRE-WF", "F-BP-1". */
export type RowId = string;
/** Open staff question id from the matrix, e.g. "Q-HAZ-3". */
export type StaffQuestionId = `Q-${string}`;

/** Fields shared by every output item. Semantics: RULES-CONTRACT.md §2.3. */
export interface Traceable {
  /** Matrix rows that produced this item (at least one). Merged items list every contributing row. */
  rowIds: RowId[];
  /**
   * True when staff must confirm this item: every contributing row/branch is
   * flagged in the contract table (open Q-*, medium/low confidence, NEEDS-STAFF,
   * stricter reading) or relied on an 'unknown'/unanswered answer.
   */
  staffToConfirm: boolean;
  /** Open staff questions behind the flag. Empty when staffToConfirm is false. */
  questionIds: StaffQuestionId[];
  /** Answer fields answered 'unknown' (or unanswered exemption inputs) that caused the item. Empty when staffToConfirm is false. */
  unsureAnswers: QuestionField[];
  /** Source citations, e.g. ["S01 p.2 §3(a)", "S05 s.11.4(d)"]. Non-empty for documents, prerequisites and fees. */
  sourceRefs: string[];
  /**
   * Plain-language reasons staff must confirm the item (applicant review M1, M6), e.g. "The work is
   * inside one unit". Present only when `staffToConfirm` is true and a flagged branch gave a reason.
   */
  staffNotes?: string[];
}

/**
 * When a document is due. `generated`: the online form writes this document from the answers and puts
 * it in the package (the District application forms, applicant review C1); nothing to upload.
 */
export type DocumentWhen = 'application' | 'beforeIssuance' | 'beforeInspection' | 'generated';

export type DepartmentId = 'permits_inspections' | 'planning' | 'land_development' | 'environment' | 'fire';

/** Every document id the evaluator may emit (RULES-CONTRACT.md §4). `rp:<discipline>` is one per Registered Professional discipline. */
export const DOCUMENT_IDS = [
  'application-form',
  'title-search',
  'owner-authorization',
  'corporate-search',
  'strata-agm-minutes',
  'owner-acknowledgement-part3',
  'planning-approvals',
  'zoning-variance-summary',
  'code-compliance-summary',
  'other-authority-approvals',
  'private-system-approval',
  'alternative-solution',
  'alternative-solution-completion',
  'home-warranty',
  'hazmat-survey',
  'hazmat-clearance-letter',
  'hazmat-commitment-letter',
  'construction-fire-safety-plan',
  'housing-form-new',
  'site-survey',
  'site-plan',
  'floor-roof-plans',
  'elevations',
  'cross-sections',
  'structural-drawings',
  'site-class-letter',
  'step-code',
  'passive-house',
  'swmp',
  'stormwater-pump-covenant',
  'infiltration-design',
  'stormwater-as-built',
  'esc-plan',
  'tmp',
  'driveway-plan',
  'boulevard-plans',
  'site-servicing-plan',
  'landscape-plan',
  'landscape-estimate',
  'schedules-c',
  'schedule-a',
  'pool-rp-opinion',
  'solar-drawings',
  'solar-electrical-drawings',
  'solar-plumbing-drawings',
  'demolition-application-form',
  'housing-form-demolition',
  'housing-form-mf-demolition',
  'demolition-scope-of-work',
  'housing-form-mf',
  'site-disclosure-statement',
  'cp-application',
  'cp-checklist-items',
  'radio-amplification-loi',
  'fire-department-site-plan',
  'strata-approval-letter',
  'awning-encroachment',
  'mfc-drawing-sets',
  'landscape-grading-plan',
  'civil-offsite-drawings',
  'excavation-shoring-drawings',
  'underpinning-crane-legal-documents',
  'flood-hazard-report',
  'code-zoning-summary-sheet',
  'code-report',
  'part3-energy-forms',
  'lces-verification',
  'geotechnical-report',
  'dp-compliance-letter',
  'vch-approval',
  'grease-interceptor-letter',
  'dcc-form',
  'wall-assemblies-stc',
  'traffic-control-signage-plan',
  'works-services-agreement',
  'tree-management-plan',
  'arborist-report',
  'bc-building-code-checklist',
  'part9-step-code-dvr',
  'ti-drawings',
  'ti-code-summary-sheet',
  'building-move-package',
  'temporary-building-package',
  'electrical-application-form',
  'electrical-declaration',
  'electrical-site-plan',
  'load-calculation',
  'mechanical-application-form',
  'mechanical-schematics',
  'mechanical-letter-of-assurance',
  'hydronic-design',
  'homeowner-competency',
  'geothermal-schedules',
  'ocean-geothermal-approval',
  'dry-well-design',
  'sprinkler-drawings',
] as const;
export type DocumentId = (typeof DOCUMENT_IDS)[number] | `rp:${Discipline}`;

export interface DocumentItem extends Traceable {
  id: DocumentId;
  /** Plain-language name, e.g. "Hazardous materials (hazmat) survey". */
  name: string;
  /** Plain-language reason, one or two sentences, written for the applicant. */
  why: string;
  when: DocumentWhen;
  /** The permit application this document belongs to. */
  permit: PermitType;
  department: DepartmentId;
}

/** District permits, plus external pointers. */
export const PERMIT_IDS = ['BP', 'DEMO', 'EL', 'MECH', 'SPR', 'STREET_OCC', 'TSBC_GAS'] as const;
export type PermitId = (typeof PERMIT_IDS)[number];

export interface PermitItem extends Traceable {
  id: PermitId;
  name: string;
  why: string;
  /** primary = the permit this application is for; related = another District permit this project needs; external = not a District permit (pointer only). */
  role: 'primary' | 'related' | 'external';
  issuer: 'district' | 'technical_safety_bc';
  department: DepartmentId | null;
  /** For external permits: where to apply. */
  url?: string;
}

export const PREREQUISITE_IDS = [
  'PRE-WF',
  'PRE-FS',
  'PRE-ENV',
  'PRE-CREEK',
  'PRE-CH',
  'PRE-DUP',
  'PRE-FC',
  'PRE-HER-REG',
  'PRE-HER-LC',
  'PRE-DVP',
  'PRE-BOV',
  'PRE-TREE',
  'PRE-SOIL',
  'PRE-UL',
] as const;
export type PrerequisiteId = (typeof PREREQUISITE_IDS)[number];

export interface PrerequisiteItem extends Traceable {
  id: PrerequisiteId;
  name: string;
  why: string;
  /** 'obtained' when `answers.approvals_in_hand` includes the id, otherwise 'required'. */
  status: 'required' | 'obtained';
  /** The latest point the approval must be in place. */
  gate: 'beforeApplication' | 'beforeIssuance' | 'beforeWork';
  /** Permits whose issuance (or application, for beforeApplication) this blocks. */
  blocks: PermitType[];
  department: DepartmentId;
}

export interface DepartmentItem {
  id: DepartmentId;
  name: string;
  /** Row ids of the items routed to this department. */
  rowIds: RowId[];
}

export interface QuestionItem {
  field: QuestionField;
  /** Plain-language question text. */
  prompt: string;
  /** Rows whose triggers need this answer. */
  rowIds: RowId[];
  /** True when the field has a value in `answers` (any value, including 'unknown'). */
  answered: boolean;
}

/** Fee line ids. Matrix F-* ids; `F-LD-1:*` split one matrix row; `F-PRE-*` are prerequisite fees (engineer-assigned ids). */
export const FEE_IDS = [
  'F-BP-1',
  'F-BP-2',
  'F-BP-R1',
  'F-BP-R2',
  'F-BP-R3',
  'F-BP-R4',
  'F-LD-1:TMP',
  'F-LD-1:ESC',
  'F-LD-1:SWMP',
  'F-LD-1:WS',
  'F-MISC-1',
  'F-MISC-5',
  'F-FIRE',
  'F-DEP-1',
  'F-DEP-2',
  'F-DEP-3',
  'F-DEP-4',
  'F-DEP-5',
  'F-DEP-6',
  'F-DEP-7',
  'F-DEP-8',
  'F-DEP-9',
  'F-DEP-10',
  'F-DEMO-1',
  'F-DEMO-2',
  'F-EL-1',
  'F-EL-3',
  'F-PL-1',
  'F-PL-2',
  'F-PL-3',
  'F-PL-4',
  'F-DR-1',
  'F-DR-2',
  'F-DR-3',
  'F-DR-4',
  'F-DR-5',
  'F-HW-1',
  'F-SP-1',
  'F-SP-2',
  'F-PRE-WF',
  'F-PRE-FS',
  'F-PRE-ENV',
  'F-PRE-CREEK',
  'F-PRE-CH',
  'F-PRE-DUP',
  'F-PRE-FC',
  'F-PRE-HER-LC',
  'F-PRE-DVP',
  'F-PRE-BOV',
  'F-PRE-TREE',
  'F-PRE-SOIL',
  'F-PRE-ROCK',
] as const;
export type FeeId = (typeof FEE_IDS)[number];

export interface FeeItem extends Traceable {
  /** Unique per line; F-DR-5 may repeat once per utility service (then `index` tells them apart). */
  id: FeeId;
  index?: number;
  name: string;
  kind: 'fee' | 'deposit' | 'reduction';
  /** When it is paid. separatePermit = paid with another application (prerequisite). */
  payable: 'application' | 'issuance' | 'separatePermit';
  /** Formula inputs used, e.g. { V: 350000 }. Values are null when unknown. */
  inputs: Record<string, number | string | boolean | null>;
  /** Dollars rounded to cents; negative for reductions; null when it cannot be estimated. */
  amount: number | null;
  /** Why amount is null (non-null exactly when amount is null). */
  reason: string | null;
  estimate: true;
}

export interface FeeSummary {
  /** Sum of non-null `amount` where kind != deposit and payable = application. */
  application: number;
  /** Sum of non-null `amount` where kind != deposit and payable = issuance (reductions included). */
  issuance: number;
  /** Sum of non-null `amount` where kind = deposit. */
  deposits: number;
  /** Sum of non-null `amount` where payable = separatePermit. */
  separatePermits: number;
  /** Number of lines with amount null. */
  unpriced: number;
  /** Always the label in RULES-CONTRACT.md §6. */
  label: string;
}

export const WARNING_IDS = [
  'no-parcel',
  'use-demolition-permit',
  'works-and-services-security',
  'nesting-season',
  'grinder-pump',
  'zoning-precheck',
  'climatic-data',
  'energy-target',
  'coach-house-limits',
  'suite-limits',
  'accessory-no-permit',
  'retaining-wall-no-permit',
  'pool-fence',
  'pool-decommission',
  'solar-sequencing',
  'cp-dp-first',
  'site-disclosure-may-apply',
  'multi-building-part9',
  'address-before-application',
  'tree-protection-20cm',
  'change-of-use',
  'fuel-fired-permit',
  'homeowner-electrical',
  'heat-pump-dp-exemption',
  'ventilation-checklist',
  'rock-removal-limits',
  'rock-volume-cap',
  'soil-minor-works',
  'not-zoned-jurisdiction',
  'building-differs-from-records',
  'work-conflicts-with-parcel',
  'zone-mismatch',
  'work-type-mismatch',
  'interior-only-work',
  'homeowner-permit-check',
] as const;
export type WarningId = (typeof WARNING_IDS)[number];

export interface WarningItem extends Traceable {
  /** Stable id, listed in RULES-CONTRACT.md §8. */
  id: WarningId;
  /** info = guidance; warning = something may block or change the application; stop = no permit is needed or the application cannot proceed as entered. */
  severity: 'info' | 'warning' | 'stop';
  message: string;
}

export const NEXT_STEP_IDS = [
  'abatement-after-permit',
  'site-conditions',
  'rp-change-notice',
  'tree-protection-barriers',
  'wildfire-interface-protocol',
  'permit-time-limits',
  'demolition-recycling-report',
  'demolition-capping',
  'demolition-backfill',
  'demolition-validity',
  'no-new-footings-before-permit',
  'occupancy-certificate',
  'contractor-list',
  'suite-business-licence',
  'vch-pool-approval',
  'fire-lock-box',
  'final-package-part3',
  'fire-safety-plan',
  'planning-acceptance-before-final',
  'dcc-payment',
  'trade-permits-sequencing',
  'ti-trade-permits',
  'tenant-business-licence',
  'bc-hydro-service',
  'annual-electrical-permit',
  'standpipes-during-construction',
  'sprinkler-certificates',
  'rock-removal-permit',
] as const;
export type NextStepId = (typeof NEXT_STEP_IDS)[number];

export interface NextStepItem extends Traceable {
  /** Stable id, listed in RULES-CONTRACT.md §9. */
  id: NextStepId;
  when: 'beforeIssuance' | 'afterIssuance' | 'duringConstruction' | 'beforeInspection' | 'beforeOccupancy' | 'afterFinal';
  text: string;
}

export interface Evaluation {
  permits: PermitItem[];
  documents: DocumentItem[];
  prerequisites: PrerequisiteItem[];
  departments: DepartmentItem[];
  questions: QuestionItem[];
  fees: FeeItem[];
  feeSummary: FeeSummary;
  warnings: WarningItem[];
  nextSteps: NextStepItem[];
  meta: {
    /** parcel.data_as_of, or null when no parcel. */
    dataAsOf: string | null;
    /** "Fees and Charges Bylaw 5383 (2026 schedule)". */
    feeSchedule: string;
    /** "Test build – not an official District of West Vancouver service. Nothing has been submitted." */
    disclaimer: string;
  };
}

/** Exact fee-estimate label (matrix §Fees), FEE_SCHEDULE and DISCLAIMER live in ./constants. */
export { FEE_ESTIMATE_LABEL, FEE_SCHEDULE, DISCLAIMER } from './constants';

/**
 * Evaluate which permits, documents, prerequisite approvals, routing,
 * follow-up questions, fees, warnings and next steps apply.
 *
 * Pure and deterministic: same inputs → deeply equal output. Never throws for
 * any `Answers` object (all fields optional). `parcel` is null when no address
 * was matched. Array order is stable but unspecified; consumers and tests must
 * not depend on it. Each `id` appears at most once per array, except FeeItem
 * F-DR-5 (one per utility service, distinguished by `index`).
 */
export function evaluate(parcel: Parcel | null, answers: Answers): Evaluation {
  return evaluateRules(parcel, answers);
}

// =====================================================================
// Upload validation (RULES-CONTRACT.md §10)
// =====================================================================

/** Minimal file description; a browser File satisfies it. */
export interface FileLike {
  name: string;
  type: string;
  size: number;
}

export type UploadErrorCode = 'no-file' | 'empty' | 'not-pdf' | 'too-large' | 'bad-name';

export interface UploadError {
  code: UploadErrorCode;
  message: string;
}

export interface UploadValidation {
  ok: boolean;
  errors: UploadError[];
}

/** Limits: 25 MiB per file, 250 MiB per package, 150-character names, 10 files per requirement (values in ./constants). */
export { MAX_UPLOAD_BYTES, MAX_PACKAGE_BYTES, MAX_FILE_NAME_LENGTH, MAX_FILES_PER_REQUIREMENT } from './constants';

/**
 * Check one file for a document requirement. `file` null/undefined → 'no-file'.
 * Errors are reported in the order: no-file, bad-name, not-pdf, empty, too-large
 * (all that apply, not just the first). ok === (errors.length === 0).
 */
export function validateUpload(file: FileLike | null | undefined, requirementId: DocumentId): UploadValidation {
  return validateUploadFile(file, requirementId);
}

/** True when the first bytes are the PDF signature "%PDF-" (optionally after a UTF-8 BOM or up to 1024 bytes of junk, as PDF readers allow). */
export function hasPdfSignature(head: Uint8Array): boolean {
  return pdfSignature(head);
}

/** An uploaded file held in memory for packaging. */
export interface UploadedFile extends FileLike {
  requirementId: DocumentId;
  bytes: Uint8Array;
}

export interface CompletenessResult {
  ok: boolean;
  /** Documents with when = 'application', not staffToConfirm, that have no valid upload. These block the package. */
  missing: DocumentItem[];
  /**
   * Documents with when = 'application' and staffToConfirm that have no valid upload (applicant
   * walkthrough 2, P2-1). Staff may ask for them; they never block the package and never make `ok` false.
   */
  pendingStaffConfirmation: DocumentItem[];
  /** Uploads whose requirementId is not in evaluation.documents. */
  unexpected: UploadedFile[];
  /** Validation failures, keyed by file. */
  invalid: { file: UploadedFile; errors: UploadError[] }[];
  /** True when the total of all upload sizes exceeds MAX_PACKAGE_BYTES. */
  tooLarge: boolean;
  /** Requirement ids with more than MAX_FILES_PER_REQUIREMENT files. */
  tooManyFiles: DocumentId[];
}

/** Presence check: every 'application' document not flagged "Staff to confirm" has at least one valid upload. */
export function checkCompleteness(evaluation: Evaluation, uploads: UploadedFile[]): CompletenessResult {
  return completeness(evaluation, uploads);
}

// =====================================================================
// Application package (RULES-CONTRACT.md §11)
// =====================================================================

export interface PackageDeclaration {
  /** The applicant ticked "true and complete". */
  truthful: boolean;
  /** The applicant's typed name. */
  signature: string;
  /** ISO 8601 time of signing. Default: the package's generatedAt. */
  signedAt?: string;
}

export interface PackageState {
  parcel: Parcel | null;
  answers: Answers;
  uploads: UploadedFile[];
  /** The Review-step declaration, recorded in the manifest and the summary (code review C1). */
  declaration?: PackageDeclaration;
}

export interface PackageOptions {
  /** Clock for generatedAt and the file name (tests pass a fixed date). Default: new Date(). */
  now?: Date;
  /** Build even when checkCompleteness fails (the manifest records what is missing). Default false. */
  allowIncomplete?: boolean;
  /** App version string recorded in the manifest. Default: package.json version. */
  appVersion?: string;
}

export interface ManifestUpload {
  requirementId: DocumentId;
  rowIds: RowId[];
  originalName: string;
  /** Path inside the zip, e.g. "uploads/site-survey/01-survey.pdf". */
  path: string;
  size: number;
  /** Lower-case hex SHA-256 of the bytes. */
  sha256: string;
}

export interface PackageManifest {
  format: 'dwv-permit-package/1';
  /** ISO 8601 UTC, from options.now. */
  generatedAt: string;
  appVersion: string;
  disclaimer: string;
  feeEstimateLabel: string;
  parcel: Parcel | null;
  /** Answers with `mydistrict_access_code` removed. */
  answers: Omit<Answers, 'mydistrict_access_code'>;
  evaluation: Evaluation;
  uploads: ManifestUpload[];
  /** Ids of 'application' documents with no valid upload (empty when complete). */
  missingDocuments: DocumentId[];
  /** Ids of 'Staff to confirm' application documents not uploaded: staff may ask for them. They do not affect `complete`. */
  pendingStaffConfirmation: DocumentId[];
  complete: boolean;
  /** The signed declaration, or null when the state had none. */
  declaration: { truthful: boolean; signature: string; signedAt: string } | null;
  /**
   * The District application forms written from the answers (documents with `when: 'generated'`,
   * applicant review C1): one HTML page each, under `forms/` in the zip.
   */
  generatedForms: GeneratedForm[];
}

export interface GeneratedForm {
  /** The document it stands for, e.g. 'application-form'. */
  requirementId: DocumentId;
  /** District form it replaces, e.g. "S01". */
  formCode: string;
  title: string;
  /** Path in the zip, e.g. "forms/S01-building-permit-application.html". */
  path: string;
}

export type PackageResult =
  | {
      ok: true;
      /** e.g. "dwv-permit-application-22-glenmore-drive-2026-12-06.zip" */
      fileName: string;
      /** The zip: manifest.json, summary.html, forms/<form>.html, uploads/<requirementId>/<nn>-<safe name>.pdf */
      zip: Uint8Array;
      manifest: PackageManifest;
      /** Standalone printable HTML (inline CSS, no scripts, no external requests). */
      summaryHtml: string;
    }
  | { ok: false; completeness: CompletenessResult };

/**
 * Build the downloadable application package entirely in the browser. Nothing
 * is sent anywhere. Rejects (ok: false) when checkCompleteness fails, unless
 * options.allowIncomplete; invalid uploads are never included (allowIncomplete
 * skips them and records them as missing).
 */
export async function buildPackage(state: PackageState, options?: PackageOptions): Promise<PackageResult> {
  return buildApplicationPackage(state, options);
}

// =====================================================================
// Helpers for consumers and tests (implemented; not rules)
// =====================================================================

export type OutputKind = 'permit' | 'document' | 'prerequisite' | 'fee' | 'warning' | 'nextStep' | 'question';

export interface RowOutput {
  kind: OutputKind;
  id: string;
}

/** Every output in `ev` that cites `rowId` (questions cite rows through `rowIds` too). */
export function outputsForRow(ev: Evaluation, rowId: RowId): RowOutput[] {
  const out: RowOutput[] = [];
  const add = (kind: OutputKind, items: { rowIds: RowId[]; id?: string; field?: string }[]) => {
    for (const it of items) if (it.rowIds.includes(rowId)) out.push({ kind, id: String(it.id ?? it.field) });
  };
  add('permit', ev.permits);
  add('document', ev.documents);
  add('prerequisite', ev.prerequisites);
  add('fee', ev.fees);
  add('warning', ev.warnings);
  add('nextStep', ev.nextSteps);
  add('question', ev.questions);
  return out;
}

/** Find one document by id. */
export function findDocument(ev: Evaluation, id: DocumentId): DocumentItem | undefined {
  return ev.documents.find((d) => d.id === id);
}
