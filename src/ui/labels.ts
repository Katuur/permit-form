// Plain-language labels for the enum values in src/rules/contract.ts.
import type {
  ApplicantRole,
  BuildingType,
  DemolitionStructure,
  DepartmentId,
  Discipline,
  DocumentWhen,
  ElScope,
  EnergyPath,
  Geothermal,
  MechScope,
  NextStepItem,
  OccupancyClass,
  PermitType,
  PrerequisiteItem,
  RockRemoval,
  SolarType,
  StormOutlet,
  Variance,
  WorkType,
} from '../rules/contract';
import type { ExistingBuilding, TradeWhere } from '../rules/derive';

export const PERMIT_LABELS: Record<PermitType, string> = {
  BP: 'Building permit',
  DEMO: 'Demolition permit',
  EL: 'Electrical permit',
  MECH: 'Plumbing, drainage and hot water heating permit',
  SPR: 'Fire sprinkler permit',
};

export const PERMIT_HINTS: Record<PermitType, string> = {
  BP: 'New buildings, additions, alterations, tenant improvements, pools, decks, retaining walls, solar and more.',
  DEMO: 'Taking down a building on its own, without a building permit for a new one.',
  EL: 'Electrical work, including heat pumps, generators and EV chargers.',
  MECH: 'Plumbing fixtures, drainage, hot water heating and geothermal systems.',
  SPR: 'New or changed fire sprinkler systems.',
};

export const BUILDING_TYPE_LABELS: Record<BuildingType, string> = {
  sfd: 'Single family house',
  duplex: 'Duplex',
  coach_house: 'Coach house (detached secondary suite)',
  multi_family: 'Multi-family',
  commercial: 'Commercial',
  institutional: 'Institutional',
  industrial: 'Industrial',
  accessory: 'Accessory building (garage, shed)',
};

export const WORK_LABELS: Record<WorkType, string> = {
  new: 'New construction',
  addition: 'Addition',
  alteration_interior: 'Alteration: interior only',
  alteration_exterior: 'Alteration: exterior only',
  alteration_both: 'Alteration: interior and exterior',
  repair: 'Repair',
  tenant_improvement: 'Tenant improvement',
  demolition_only: 'Demolition only',
  pool_new: 'New pool or hot tub',
  pool_decommission: 'Decommission a pool',
  pool_repair: 'Repair a pool',
  secondary_suite: 'Secondary suite',
  garage_carport: 'Garage or carport',
  accessory_structure: 'Accessory building or structure',
  retaining_wall: 'Retaining wall',
  solar: 'Solar panels',
  power_pole: 'Power pole',
  deck: 'Deck',
  building_move: 'Move a building',
  temporary_building: 'Temporary building',
};

export const ROLE_LABELS: Record<ApplicantRole, string> = {
  owner: 'Owner',
  architect_designer: 'Architect or designer',
  contractor: 'Contractor',
  agent: 'Agent',
  tenant: 'Tenant',
  demolition_contractor: 'Demolition contractor',
};

export const DISCIPLINE_LABELS: Record<Discipline, string> = {
  architectural: 'Architectural',
  structural: 'Structural',
  mechanical: 'Mechanical',
  plumbing: 'Plumbing',
  fire_suppression: 'Fire suppression',
  electrical: 'Electrical',
  geotechnical: 'Geotechnical',
  landscaping: 'Landscaping',
  building_envelope: 'Building envelope',
  civil_stormwater: 'Civil / stormwater',
};

export const DEPARTMENT_LABELS: Record<DepartmentId, string> = {
  permits_inspections: 'Permits and Inspections',
  planning: 'Planning',
  land_development: 'Land Development (Engineering)',
  environment: 'Environment',
  fire: 'Fire & Rescue',
};

export const WHEN_LABELS: Record<DocumentWhen, string> = {
  application: 'Upload with this application',
  beforeIssuance: 'Needed before the permit is issued',
  beforeInspection: 'Needed before an inspection',
  generated: 'Written from your answers',
};

export const GATE_LABELS: Record<PrerequisiteItem['gate'], string> = {
  beforeApplication: 'Must be approved before you apply',
  beforeIssuance: 'Must be approved before the permit is issued',
  beforeWork: 'Must be in place before work starts',
};

export const NEXT_STEP_WHEN_LABELS: Record<NextStepItem['when'], string> = {
  beforeIssuance: 'Before the permit is issued',
  afterIssuance: 'After the permit is issued',
  duringConstruction: 'During construction',
  beforeInspection: 'Before inspections',
  beforeOccupancy: 'Before you move in or open',
  afterFinal: 'After the final inspection',
};

export const VARIANCE_LABELS: Record<Variance, string> = {
  none: 'No variance',
  bov: 'Board of Variance',
  dvp: 'Development Variance Permit',
};

export const ROCK_LABELS: Record<RockRemoval, string> = { none: 'No', blasting: 'Blasting', rock_breaking: 'Rock breaking' };
export const GEOTHERMAL_LABELS: Record<Geothermal, string> = { none: 'None', ground: 'Ground-source', ocean: 'Ocean-source' };
export const STORM_OUTLET_LABELS: Record<StormOutlet, string> = {
  sewer: 'Municipal storm sewer',
  ditch: 'Ditch',
  stream: 'Stream',
  ocean: 'Ocean (indirect)',
  dry_well: 'Dry well',
};
export const DEMOLITION_STRUCTURE_LABELS: Record<DemolitionStructure, string> = {
  sfd: 'Single family house',
  duplex: 'Duplex',
  multi_family: 'Multi-family building',
  commercial: 'Commercial, institutional or industrial building',
  garage_carport: 'Garage or carport',
  accessory: 'Accessory building',
  retaining_wall: 'Retaining wall',
  other: 'Other',
};
export const ENERGY_PATH_LABELS: Record<EnergyPath, string> = { step_code: 'BC Energy Step Code', passive_house: 'Passive House' };
export const SOLAR_LABELS: Record<SolarType, string> = { pv: 'Solar electric (PV)', hot_water: 'Solar hot water', both: 'Both' };

export const OCCUPANCY_LABELS: Record<OccupancyClass, string> = {
  A1: 'A1 Assembly: performing arts',
  A2: 'A2 Assembly: other',
  A3: 'A3 Assembly: arenas',
  A4: 'A4 Assembly: open air',
  B1: 'B1 Detention',
  B2: 'B2 Treatment',
  B3: 'B3 Care',
  C: 'C Residential',
  D: 'D Business and personal services',
  E: 'E Mercantile',
  F1: 'F1 High-hazard industrial',
  F2: 'F2 Medium-hazard industrial',
  F3: 'F3 Low-hazard industrial',
};

export function money(n: number | null): string {
  if (n === null) return 'Not estimated';
  return n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "Where is the work?" on trade permits (workflow audit Table D). */
export const TRADE_WHERE_LABELS: Record<TradeWhere, string> = {
  existing_building: 'In the existing building (renovation, upgrade, repair or new equipment)',
  new_building: 'In a new building or addition being built under a building permit',
  service_only: 'Service or temporary power only, no building work',
};

export const EXISTING_LABELS: Record<ExistingBuilding, string> = {
  none: 'No buildings (vacant land)',
  principal: 'A house or other main building',
  outbuilding_only: 'Only an outbuilding (garage, shed)',
};

/** S46 J7 service and scope. */
export const EL_SCOPE_LABELS: Record<ElScope, string> = {
  main_service: 'New or upgraded main service',
  service_relocation: 'Relocated service',
  temporary_service: 'Temporary construction service',
  heat_pump: 'Heat pump',
  air_conditioner: 'Air conditioner',
  generator: 'Generator',
  ev_charger: 'EV charger',
  low_voltage: 'Low voltage only (alarm, data, controls)',
  wiring: 'Wiring, lighting or outlets in the building',
};

/** S51 sections. */
export const MECH_SCOPE_LABELS: Record<MechScope, string> = {
  fixtures: 'Plumbing fixtures (toilets, sinks, showers, hot water tanks)',
  repipe: 'Re-piping',
  drainage: 'Drainage (drain tile, rainwater leaders, sewer or storm lines)',
  water_service: 'Water service line',
  hydronic: 'Hot water (hydronic) heating',
  geothermal: 'Geothermal system',
  lawn_sprinkler: 'Lawn sprinkler backflow preventer',
  grease_interceptor: 'Grease interceptor',
};
