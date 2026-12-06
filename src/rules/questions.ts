/**
 * Follow-up questions (RULES-CONTRACT.md §10). A question lists the matrix
 * rows whose triggers need the answer. Where one condition names rows for
 * several permits (e.g. `building_type`: BP-ALL-001, EL-001, MECH-002), only
 * the rows of the permit being applied for are cited (CONTRACT-ISSUES #11).
 */
import type { QuestionField, QuestionItem, RowId } from './contract';
import { QUESTION_PROMPTS } from './catalogue';
import type { Ctx, Out } from './engine';

export function computeQuestions(c: Ctx, out: Out): QuestionItem[] {
  const { A, P } = c;
  const asked = new Map<QuestionField, RowId[]>();
  const ask = (fields: QuestionField | QuestionField[], cond: unknown, rows: RowId[]) => {
    if (!cond) return;
    for (const f of Array.isArray(fields) ? fields : [fields]) {
      const r = asked.get(f) ?? [];
      for (const x of rows) if (!r.includes(x)) r.push(x);
      asked.set(f, r);
    }
  };
  const byPermit = (bp: RowId[], el: RowId[], mech: RowId[]): RowId[] => (c.isBP ? bp : c.isEL ? el : c.isMECH || c.isSPR ? mech : []);
  const RENO = c.RENO;
  const anyPre = (gates: string[]) => [...out.pres.map.values()].some((b) => gates.includes(b.meta.gate));
  const workIn = c.work;
  const yesB = (f: QuestionField) => c.yes(f) !== null;

  ask('building_type', c.isBP || c.isTrade, byPermit(['BP-ALL-001'], ['EL-001'], ['MECH-002']));
  ask('work', c.isBP, ['BP-ALL-001']);
  // EL-011: a trade permit needs to know whether it is renovation work in a (possibly) pre-1990 building.
  const yearUnknown = P === null || P.year_built === null;
  ask('work', c.isTrade && (c.pre1990 !== null || (yearUnknown && A.built_pre_1990 === undefined)), ['EL-011']);
  ask('construction_value', c.isBP || c.isDEMO, ['BP-ALL-005', 'F-BP-1']);
  ask('code_part', c.isBP && c.MFC, ['BP-ALL-010']);
  ask('occupancy_classes', c.MFC_FORM, ['BP-MFC-001']);
  ask(['business_name', 'operation_type'], c.isBP && (c.type('commercial', 'institutional', 'industrial') || c.TI), ['BP-MFC-001']);
  if (yearUnknown) {
    ask('built_pre_1990', c.isBP && RENO, ['BP-ALL-019']);
    ask('built_pre_1990', c.demolition, ['DEMO-011']);
    ask('built_pre_1990', c.isTrade && (A.work === undefined || RENO), ['EL-011']);
  }
  ask('hazmat_acknowledged', c.MFC_FORM && c.pre1990 && RENO, ['BP-ALL-019']);
  ask('demolish_existing', c.isBP && workIn('new'), ['DEMO-001']);
  ask('demolition_structure', c.demolition, ['DEMO-001', 'DEMO-003', 'DEMO-016']);
  ask('demolition_units', c.demolition && A.demolition_structure === 'multi_family', ['DEMO-001']);
  ask(['owner_is_corporation', 'owner_is_strata_corporation'], out.hasDoc('owner-authorization'), ['BP-ALL-003']);
  ask('variance', c.isBP, ['BP-ALL-009', 'PRE-DVP', 'PRE-BOV']);
  ask('grinder_pump', c.isBP && c.S01TYPE, ['BP-SFD-028']);
  ask('grinder_pump', c.demolition, ['DEMO-002']);
  ask(['creek_on_site', 'within_15m_top_of_bank'], c.isBP || c.isDEMO, c.isBP ? ['BP-SFD-032', 'PRE-ENV'] : ['DEMO-002', 'PRE-ENV']);
  ask(['wildfire_dpa', 'foreshore_dpa'], P === null && (c.isBP || c.isDEMO), ['BP-SFD-032']);
  ask('wildfire_covenant', c.isBP && c.wildfireDpa && workIn('new'), ['PRE-WF']);
  ask('within_15m_natural_boundary_ocean', c.isBP && c.foreshoreDpa, ['PRE-FS']);
  ask('in_lower_caulfeild_hca',
    c.isBP && (P === null || P.neighbourhood === 'Caulfeild') && P?.heritage_status !== 'lower_caulfeild_hca', ['PRE-HER-LC']);
  ask('form_character_dpa', c.isBP && c.MFC && (P === null || P.dpa_codes === null), ['PRE-FC']);
  ask('dp_issued', c.MFC_NEW_ADD, ['BP-MFC-037']);
  ask('approvals_in_hand', anyPre(['beforeApplication', 'beforeIssuance']), ['BP-ALL-008']);
  ask('storeys', c.CH, ['PRE-CH']);
  ask('storeys', c.isBP && workIn('new'), ['BP-MFC-009']);
  ask('has_basement', c.CH, ['PRE-CH']);
  ask('building_floor_area_m2', c.isBP && workIn('new'), ['BP-MFC-009']);
  const st = c.num('storeys');
  const ar = c.num('building_floor_area_m2');
  ask('radio_exempt_wood_frame', c.isBP && workIn('new') && !(st !== null && st <= 3 && ar !== null && ar <= 400), ['BP-MFC-009']);
  ask('new_dwelling_units', c.isBP && c.type('multi_family', 'commercial') && workIn('new', 'addition'), ['BP-MFC-002', 'BP-SFD-012']);
  ask('building_count', c.isBP && c.type('multi_family') && c.codePart === 9 && workIn('new'), ['BP-MFC-005']);
  ask('includes_secondary_suite', c.SFD_NEW, ['BP-SS-004']);
  ask('includes_secondary_suite', c.isEL && c.type('sfd', 'duplex'), ['BP-SS-005']);
  ask('addition_area_m2', c.isBP && workIn('addition'), ['BP-SFD-008', 'BP-ALT-005', 'BP-ALT-006']);
  ask('alteration_area_m2', c.SFD_ALT && workIn('alteration_interior', 'alteration_exterior', 'alteration_both'), ['BP-ALT-006']);
  ask('structural_change', c.SFD_ALT, ['BP-SFD-007', 'BP-ALT-004']);
  ask('accessory_floor_area_m2', c.isBP && (c.type('accessory') || workIn('accessory_structure', 'garage_carport')), ['BP-ACC-001']);
  ask('excavation', c.isBP && !workIn('demolition_only'), ['BP-SFD-021', 'BP-MFC-030']);
  ask('excavation_exceeds_1to1_to_property_line', c.isBP && yesB('excavation'), ['BP-SFD-009']);
  ask(['underpinning', 'tower_crane', 'flood_hazard'], c.MFC_NEW_ADD, ['BP-MFC-030', 'BP-MFC-031']);
  ask('no_roof_overhangs', c.isBP && c.codePart === 9 && workIn('new', 'addition'), ['BP-SFD-013']);
  ask('envelope_nonprescriptive', c.isBP && c.codePart === 9 && workIn('new', 'addition', 'alteration_exterior', 'alteration_both'), ['BP-SFD-012']);
  ask('energy_path', c.isBP && workIn('new') && c.codePart === 9 && !c.type('accessory'), ['BP-SFD-014', 'BP-SFD-015']);
  ask('energy_lces', c.MFC_NEW_ADD && c.codePart === 3, ['BP-MFC-035']);
  ask('residential_hpa_applies', c.isBP && ((workIn('new') && c.dwellingType) || c.SS), ['BP-ALL-016']);
  ask('cp_program', c.isBP && c.MFC && workIn('new') && c.codePart === 3, ['BP-MFC-008']);
  ask('contaminated_soils', c.MFC_NEW_ADD || yesB('cp_program'), ['BP-MFC-004', 'BP-MFC-008']);
  ask('registered_professionals', c.isBP, [c.MFC_FORM ? 'BP-MFC-007' : 'BP-SFD-011']);
  ask('common_egress_firewalls', c.isBP && c.MFC && c.codePart === 9, ['BP-MFC-006', 'BP-TI-008']);
  ask('driveway_change', c.isBP && c.S01TYPE, ['BP-SFD-023']);
  ask('work_on_district_land', c.isBP, ['BP-SFD-024']);
  ask('street_occupancy', c.isBP, ['BP-ALL-018']);
  ask(['private_sewage', 'private_water', 'private_storm', 'other_authority_approval'], c.isBP && workIn('new', 'addition'), ['BP-ALL-011', 'BP-ALL-012']);
  ask('stormwater_pumped', out.hasDoc('swmp'), ['BP-SFD-018']);
  ask('infiltration_system', out.hasDoc('swmp'), ['BP-SFD-019']);
  ask('storm_outlet', out.hasDoc('swmp'), ['MECH-013']);
  ask('infiltration_system', c.isMECH, ['MECH-008']);
  ask('storm_outlet', c.isMECH, ['MECH-013']);
  ask(['protected_trees_to_cut', 'trees_near_work'], c.isBP || c.isDEMO, ['BP-ALL-023', 'BP-ALL-024']);
  ask('protected_trees_count', yesB('protected_trees_to_cut'), ['PRE-TREE']);
  ask('soil_removal_or_deposit',
    c.isBP && !workIn('alteration_interior', 'tenant_improvement', 'solar', 'power_pole', 'demolition_only'), ['PRE-SOIL']);
  ask(['soil_shown_on_bp_drawings', 'soil_max_depth_m'], c.isBP && yesB('soil_removal_or_deposit'), ['PRE-SOIL']);
  ask('rock_removal', c.isBP && workIn('new', 'addition', 'pool_new', 'garage_carport', 'accessory_structure', 'retaining_wall'), ['PRE-ROCK']);
  ask('rock_volume_m3', A.rock_removal === 'blasting' || A.rock_removal === 'rock_breaking', ['PRE-ROCK']);
  ask(['retaining_wall_exposed_height_m', 'retaining_wall_steep_or_tiered'], c.RW, ['BP-RW-001', 'BP-RW-002']);
  ask('alternative_solution', c.isBP, ['BP-ALL-015']);
  ask('vch_regulated_use', c.MFC_FORM, ['BP-MFC-038']);
  ask('grease_interceptor', c.MFC_FORM || (c.isMECH && c.type('commercial', 'institutional', 'industrial')), ['BP-MFC-039']);
  ask('change_of_use', c.TI || c.MFC_TI || c.MFC_OTHER, ['BP-TI-006']);
  ask('awning_over_public_property', c.isBP && c.type('commercial'), ['BP-MFC-020']);
  ask('water_penetration_repair', c.isBP && c.type('multi_family') && workIn('repair'), ['F-BP-R2']);
  ask('solar_type', c.SOLAR, ['BP-SOL-002', 'BP-SOL-003']);
  ask('solar_plumbing_altered', c.SOLAR && (A.solar_type === 'hot_water' || A.solar_type === 'both'), ['BP-SOL-003']);
  ask('homeowner_doing_own_work', (c.isEL || c.isMECH) && A.applicant_role === 'owner', c.isEL ? ['EL-007'] : ['MECH-006']);
  const notHomeowner = c.homeowner === null;
  ask('contractor', c.isTrade && notHomeowner, c.isEL ? ['EL-001'] : ['MECH-005']);
  ask('contractor_business_licence', c.contractorNamed && c.isBP, ['BP-ALL-031']);
  ask('contractor_business_licence', (c.isTrade && notHomeowner) || (c.contractorNamed && c.isTrade), c.isEL ? ['EL-002'] : ['MECH-005']);
  ask('contractor_business_licence', c.contractorNamed && !c.isTrade && !c.isBP, ['BP-ALL-031']);
  ask(['heat_pump_generator_ac_ev', 'ev_charger', 'el_new_or_relocated_service', 'el_temporary_service', 'electrical_value'], c.isEL,
    ['EL-004', 'EL-005', 'EL-006', 'EL-008', 'F-EL-3']);
  ask('is_heat_pump_only', c.isEL && yesB('heat_pump_generator_ac_ev'), ['EL-013']);
  ask(['hydronic_heating', 'geothermal', 'drainage_work', 'lawn_sprinkler_backflow', 'mech'], c.isMECH, ['MECH-004', 'MECH-007', 'MECH-010', 'MECH-011']);
  ask(['drainage_work', 'lawn_sprinkler_backflow', 'geothermal'], c.isBP && workIn('new', 'addition'), ['MECH-007', 'MECH-010', 'MECH-011']);
  ask(['new_sprinkler_system', 'sprinkler_heads_new_or_relocated'], c.isSPR, ['SPR-002', 'F-SP-1']);
  ask('gas_work', A.permit !== undefined, ['GAS-001']);
  ask('fuel_fired_or_chimney', c.isBP || c.isMECH, ['BP-OTH-003', 'GAS-002']);
  ask('suite_rented', c.CH || c.SS, [...(c.CH ? (['BP-CH-005'] as RowId[]) : []), ...(c.SS ? (['BP-SS-006'] as RowId[]) : [])]);

  const rec = A as Record<string, unknown>;
  return [...asked.entries()].map(([field, rowIds]) => ({
    field,
    prompt: QUESTION_PROMPTS[field] ?? String(field),
    rowIds,
    // §2.2: contractor_business_licence is also answered by contractor.business_licence.
    answered: field === 'contractor_business_licence' ? c.contractorBusinessLicence !== undefined : rec[field] !== undefined,
  }));
}
