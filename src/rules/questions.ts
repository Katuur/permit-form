/**
 * Follow-up questions (RULES-CONTRACT.md §10). A question lists the matrix
 * rows whose triggers need the answer. Where one condition names rows for
 * several permits (e.g. `building_type`: BP-ALL-001, EL-001, MECH-002), only
 * the rows of the permit being applied for are cited (CONTRACT-ISSUES #11).
 */
import type { QuestionField, QuestionItem, RowId } from './contract';
import { QUESTION_PROMPTS } from './catalogue';
import type { Ctx, Out } from './engine';
import { combinableWork, homeownerAllowed } from './derive';

/** Building-permit work that can be all inside the building (workflow audit M12): asks `interior_only` first. */
export const INTERIOR_WORK = ['alteration_interior', 'tenant_improvement', 'repair', 'secondary_suite'] as const;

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
  // C6: no building on the lot (from the parcel record or the applicant): no existing-building questions.
  const noBuilding = c.existing === 'none';
  // M12: interior-type work asks "is it all inside?" first; the site, tree, creek and variance questions
  // follow only for 'no' or 'not sure' (stricter reading), and a 'yes' is flagged for staff (interior-only-work).
  const interior = c.isBP && workIn(...INTERIOR_WORK);
  const site = c.SITE;
  void interior;

  ask('building_type', c.isBP || c.isTrade, byPermit(['BP-ALL-001'], ['EL-001'], ['MECH-002']));
  ask('work', c.isBP, ['BP-ALL-001']);
  // C2: other types of work on the same permit (S01 A31), when the primary work can take any.
  ask('additional_works', c.isBP && combinableWork(A.work).length > 0, ['BP-ALL-001']);
  // EL-011: a trade permit needs to know whether it is renovation work in a (possibly) pre-1990 building.
  const yearUnknown = P === null || P.year_built === null;
  ask('work', c.isTrade && (c.pre1990 !== null || (yearUnknown && A.built_pre_1990 === undefined)), ['EL-011']);
  ask('construction_value', c.isBP || c.isDEMO, ['BP-ALL-005', 'F-BP-1']);
  ask('code_part', c.isBP && c.MFC, ['BP-ALL-010']);
  ask('occupancy_classes', c.MFC_FORM, ['BP-MFC-001']);
  // Walkthrough 2, P4-1 / n14: which unit or suite, in a building with several (pre-filled from the parcel unit).
  const multiUnit = c.type('multi_family', 'commercial', 'institutional', 'industrial', 'duplex') || c.TI || (P?.is_strata_unit ?? false);
  ask('unit_number', (c.isBP && multiUnit && !workIn('new', 'demolition_only')) || (c.isTrade && multiUnit && RENO), c.isBP ? ['BP-MFC-001'] : c.isEL ? ['EL-001'] : ['MECH-001']);
  ask(['business_name', 'operation_type'], c.isBP && (c.type('commercial', 'institutional', 'industrial') || c.TI), ['BP-MFC-001']);
  // M10: "Alteration: interior only" already says the work is inside, so interior_only is implied there.
  ask('interior_only', c.isBP && workIn('tenant_improvement', 'repair', 'secondary_suite'), ['PRE-ENV', 'BP-ALL-023', 'BP-ALL-024', 'BP-ALL-009']);
  if (yearUnknown && !noBuilding) {
    ask('built_pre_1990', c.isBP && RENO, ['BP-ALL-019']);
    ask('built_pre_1990', c.demolition, ['DEMO-011']);
  }
  // m15: the year on the record is the main building's; for a garage or other outbuilding it is asked.
  if (c.minorDemolition) {
    ask('built_pre_1990', true, ['DEMO-011']);
  }
  if (yearUnknown && !noBuilding) {
    ask('built_pre_1990', c.isTrade && (A.work === undefined || RENO), ['EL-011']);
  }
  ask('hazmat_acknowledged', c.MFC_FORM && c.pre1990 && RENO && !noBuilding, ['BP-ALL-019']);
  ask('demolish_existing', c.isBP && workIn('new') && !noBuilding, ['DEMO-001']);
  ask('demolition_structure', c.demolition, ['DEMO-001', 'DEMO-003', 'DEMO-016']);
  ask('demolition_units', c.demolition && A.demolition_structure === 'multi_family', ['DEMO-001']);
  ask(['owner_is_corporation', 'owner_is_strata_corporation'], out.hasDoc('owner-authorization'), ['BP-ALL-003']);
  ask('variance', c.isBP && site, ['BP-ALL-009', 'PRE-DVP', 'PRE-BOV']);
  ask('grinder_pump', c.isBP && c.S01TYPE, ['BP-SFD-028']);
  ask('grinder_pump', c.demolition, ['DEMO-002']);
  ask('creek_on_site', (c.isBP && site) || c.isDEMO, c.isBP ? ['BP-SFD-032', 'PRE-ENV'] : ['DEMO-002', 'PRE-ENV']);
  // Walkthrough 2, n11: no creek on or next to the property means none within 15 m of the work.
  ask('within_15m_top_of_bank', ((c.isBP && site) || c.isDEMO) && A.creek_on_site !== 'no', c.isBP ? ['BP-SFD-032', 'PRE-ENV'] : ['DEMO-002', 'PRE-ENV']);
  ask(['wildfire_dpa', 'foreshore_dpa'], P === null && (c.isBP || c.isDEMO), ['BP-SFD-032']);
  ask('wildfire_covenant', c.isBP && c.wildfireDpa && workIn('new'), ['PRE-WF']);
  // M10: not for work the applicant said is all inside the building.
  const allInside = c.INTERIOR && c.interiorOnly === 'yes';
  ask('within_15m_natural_boundary_ocean', c.isBP && c.foreshoreDpa && !allInside, ['PRE-FS']);
  ask('in_lower_caulfeild_hca',
    c.isBP && (P === null || P.neighbourhood === 'Caulfeild') && P?.heritage_status !== 'lower_caulfeild_hca', ['PRE-HER-LC']);
  ask('form_character_dpa', c.isBP && c.MFC && site && (P === null || P.dpa_codes === null), ['PRE-FC']);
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
  ask('excavation', c.isBP && site && !workIn('demolition_only'), ['BP-SFD-021', 'BP-MFC-030']);
  ask('excavation_exceeds_1to1_to_property_line', c.isBP && yesB('excavation'), ['BP-SFD-009']);
  ask(['underpinning', 'tower_crane', 'flood_hazard'], c.MFC_NEW_ADD, ['BP-MFC-030', 'BP-MFC-031']);
  ask('no_roof_overhangs', c.isBP && c.codePart === 9 && workIn('new', 'addition'), ['BP-SFD-013']);
  ask('envelope_nonprescriptive', c.isBP && c.codePart === 9 && workIn('new', 'addition', 'alteration_exterior', 'alteration_both'), ['BP-SFD-012']);
  ask('energy_path', c.isBP && workIn('new') && c.codePart === 9 && !c.type('accessory'), ['BP-SFD-014', 'BP-SFD-015']);
  ask('energy_lces', c.MFC_NEW_ADD && c.codePart === 3, ['BP-MFC-035']);
  // M8: who builds the new home (licensed builder, owner-builder, exempt); every route has a document.
  ask('home_warranty_route', c.isBP && ((workIn('new') && c.dwellingType) || c.SS), ['BP-ALL-016']);
  ask('cp_program', c.isBP && c.MFC && workIn('new') && c.codePart === 3, ['BP-MFC-008']);
  ask('contaminated_soils', c.MFC_NEW_ADD || yesB('cp_program'), ['BP-MFC-004', 'BP-MFC-008']);
  ask('registered_professionals', c.isBP, [c.MFC_FORM ? 'BP-MFC-007' : 'BP-SFD-011']);
  ask('common_egress_firewalls', c.isBP && c.MFC && c.codePart === 9, ['BP-MFC-006', 'BP-TI-008']);
  // Walkthrough 2, P2-1: one strata unit's interior asks whether the shared exits and fire separations change.
  ask('unit_affects_fire_separations', c.isBP && c.MFC && c.D.strataKind === 'unit' && workIn('alteration_interior', 'repair'), ['BP-MFC-006']);
  ask('driveway_change', c.isBP && c.S01TYPE && site, ['BP-SFD-023']);
  ask('work_on_district_land', c.isBP && site, ['BP-SFD-024']);
  ask('street_occupancy', c.isBP, ['BP-ALL-018']);
  ask(['private_sewage', 'private_water', 'private_storm', 'other_authority_approval'], c.isBP && workIn('new', 'addition'), ['BP-ALL-011', 'BP-ALL-012']);
  ask('stormwater_pumped', out.hasDoc('swmp'), ['BP-SFD-018']);
  ask('infiltration_system', out.hasDoc('swmp'), ['BP-SFD-019']);
  ask('storm_outlet', out.hasDoc('swmp'), ['MECH-013']);
  // M8: with the plumbing scope multi-select, the drainage follow-ups only when drainage is ticked.
  const mechScope = A.mech_scope;
  const mechDrainage = mechScope === undefined || mechScope.includes('drainage');
  ask('infiltration_system', c.isMECH && mechDrainage, ['MECH-008']);
  ask('storm_outlet', c.isMECH && mechDrainage, ['MECH-013']);
  ask(['protected_trees_to_cut', 'trees_near_work'], (c.isBP && site) || c.isDEMO, ['BP-ALL-023', 'BP-ALL-024']);
  ask('protected_trees_count', yesB('protected_trees_to_cut'), ['PRE-TREE']);
  ask('soil_removal_or_deposit',
    c.isBP && site && !workIn('alteration_interior', 'tenant_improvement', 'solar', 'power_pole', 'demolition_only'), ['PRE-SOIL']);
  ask(['soil_shown_on_bp_drawings', 'soil_max_depth_m'], c.isBP && yesB('soil_removal_or_deposit'), ['PRE-SOIL']);
  ask('rock_removal', c.isBP && workIn('new', 'addition', 'pool_new', 'garage_carport', 'accessory_structure', 'retaining_wall'), ['PRE-ROCK']);
  ask('rock_volume_m3', A.rock_removal === 'blasting' || A.rock_removal === 'rock_breaking', ['PRE-ROCK']);
  ask(['retaining_wall_exposed_height_m', 'retaining_wall_steep_or_tiered'], c.RW, ['BP-RW-001', 'BP-RW-002']);
  ask('alternative_solution', c.isBP, ['BP-ALL-015']);
  // M13: VCH and grease-interceptor questions for a non-residential use (any occupancy other than C, or not
  // yet known) or a tenant improvement. On a MECH permit with the scope multi-select, the grease interceptor is a tick there.
  const occ = A.occupancy_classes;
  const nonResidentialUse = c.TI || occ === undefined || occ.length === 0 || occ.some((x) => x !== 'C');
  ask('vch_regulated_use', c.MFC_FORM && nonResidentialUse, ['BP-MFC-038']);
  ask('grease_interceptor',
    (c.MFC_FORM && nonResidentialUse) || (c.isMECH && mechScope === undefined && c.type('commercial', 'institutional', 'industrial')), ['BP-MFC-039']);
  ask('change_of_use', c.TI || c.MFC_TI || c.MFC_OTHER, ['BP-TI-006']);
  ask('awning_over_public_property', c.isBP && c.type('commercial') && !allInside, ['BP-MFC-020']);
  // M7: trade work inside a building-permit project, each needing its own District permit.
  ask('trade_work', c.isBP && RENO, c.TI ? ['BP-TI-004'] : ['EL-001', 'MECH-001', 'SPR-001']);
  // M9: what a deck or pool is (for the drawings and the description).
  ask(['deck_height_m', 'deck_area_m2'], c.isBP && workIn('deck'), ['BP-SFD-003']);
  ask('pool_type', c.POOL, ['BP-POOL-001']);
  ask('water_penetration_repair', c.isBP && c.type('multi_family') && workIn('repair'), ['F-BP-R2']);
  ask('solar_type', c.SOLAR, ['BP-SOL-002', 'BP-SOL-003']);
  ask('solar_plumbing_altered', c.SOLAR && (A.solar_type === 'hot_water' || A.solar_type === 'both'), ['BP-SOL-003']);
  // C5: only for the owner's own house, duplex or coach house (not a strata apartment or townhouse unit).
  ask('homeowner_doing_own_work', homeownerAllowed(c.permit, A.applicant_role, A.building_type, c.D.strataKind), c.isEL ? ['EL-007'] : ['MECH-006']);
  const notHomeowner = c.homeowner === null;
  ask('contractor', c.isTrade && notHomeowner, c.isEL ? ['EL-001'] : ['MECH-005']);
  ask('contractor_business_licence', c.contractorNamed && c.isBP, ['BP-ALL-031']);
  ask('contractor_business_licence', (c.isTrade && notHomeowner) || (c.contractorNamed && c.isTrade), c.isEL ? ['EL-002'] : ['MECH-005']);
  ask('contractor_business_licence', c.contractorNamed && !c.isTrade && !c.isBP, ['BP-ALL-031']);
  // M10: one "What does the electrical work include?" multi-select (S46 J7) when `el_scope` is given; the
  // yes/no answers are derived from it (expandScopes). Without it, the yes/no questions are asked as before.
  const elScope = A.el_scope;
  ask('el_scope', c.isEL, ['EL-001', 'EL-004', 'EL-005', 'EL-008', 'EL-013', 'F-EL-3']);
  ask(['heat_pump_generator_ac_ev', 'ev_charger', 'el_new_or_relocated_service', 'el_temporary_service'], c.isEL && elScope === undefined,
    ['EL-004', 'EL-005', 'EL-008', 'F-EL-3']);
  ask('is_heat_pump_only', c.isEL && elScope === undefined && yesB('heat_pump_generator_ac_ev'), ['EL-013']);
  // Walkthrough 2, P1-1: where the equipment goes decides whether the EL-004 site plan is firm.
  ask('equipment_outdoors', c.isEL && yesB('heat_pump_generator_ac_ev'), ['EL-004']);
  ask('el_service_type', c.isEL && elScope !== undefined && elScope.some((x) => x === 'main_service' || x === 'service_relocation' || x === 'temporary_service'), ['EL-001']);
  ask(['electrical_value', 'electrical_value_estimate'], c.isEL, ['EL-001', 'EL-006']);
  // M8: one "What does the work include?" multi-select (S51) when `mech_scope` is given; geothermal only when ticked.
  ask('mech_scope', c.isMECH, ['MECH-004', 'MECH-007', 'MECH-010', 'MECH-011', 'MECH-013']);
  ask(['hydronic_heating', 'drainage_work', 'lawn_sprinkler_backflow', 'geothermal'], c.isMECH && mechScope === undefined, ['MECH-004', 'MECH-007', 'MECH-010', 'MECH-011']);
  ask('geothermal', c.isMECH && mechScope !== undefined && mechScope.includes('geothermal'), ['MECH-011']);
  ask('mech', c.isMECH, ['MECH-004', 'MECH-007']);
  // M9: the standpipe and device count (F-SP-2) is a sprinkler-permit input.
  ask('mech', c.isSPR, ['F-SP-2']);
  ask(['drainage_work', 'lawn_sprinkler_backflow', 'geothermal'], c.isBP && workIn('new', 'addition'), ['MECH-007', 'MECH-010', 'MECH-011']);
  // m10: a sprinkler permit in a new building is a new system (not asked).
  ask('new_sprinkler_system', c.isSPR && !workIn('new'), ['SPR-002']);
  ask('sprinkler_heads_new_or_relocated', c.isSPR, ['SPR-002', 'F-SP-1']);
  // M13: a trade permit in a building being built under a building permit names that permit.
  ask('related_bp_number', c.isTrade && workIn('new'), [c.isEL ? 'EL-001' : 'MECH-001']);
  // M6: trade work in an existing pre-1990 (or possibly pre-1990) building: does it disturb building materials?
  ask('trade_opens_building', c.isTrade && RENO && c.pre1990 !== null, ['EL-011']);
  // m1: gas work on a building or plumbing permit, and on an electrical permit with a heat pump or generator.
  const elGasEquipment = elScope !== undefined ? elScope.includes('heat_pump') || elScope.includes('generator') : yesB('heat_pump_generator_ac_ev');
  ask('gas_work', c.isBP || c.isMECH || (c.isEL && elGasEquipment), ['GAS-001']);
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
