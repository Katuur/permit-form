/**
 * Electrical (matrix §14, EL-*), plumbing / drainage / hot water heating and
 * sprinklers (§15, MECH-*, SPR-*) and gas (§16, GAS-*).
 * RULES-CONTRACT.md §13.6.
 */
import { and, bool, or, type Ctx, type Out } from './engine';
import type { RuleModule } from './module';

export const trades: RuleModule = {
  permits(c: Ctx, out: Out) {
    const related = { role: 'related' as const, department: 'permits_inspections' as const };
    // MECH-007 (new building or new drainage), MECH-010 (lawn sprinkler backflow).
    out.permit('MECH', 'MECH-007', bool(c.isBP && c.work('new') && !c.type('accessory')), related);
    out.permit('MECH', 'MECH-007', and(c.isBP, c.yes('drainage_work')), related);
    out.permit('MECH', 'MECH-010', and(c.isBP, c.yes('lawn_sprinkler_backflow')), related);
    // SPR-001: related sprinkler permit for new buildings (coach house: Q-FIRE-1, as BP-SFD-029).
    out.permit('SPR', 'SPR-001',
      bool(c.isBP && c.work('new') && c.type('sfd', 'duplex', 'coach_house', 'multi_family', 'commercial', 'institutional', 'industrial')),
      { role: 'related', department: 'fire' }, c.type('coach_house') ? { q: ['Q-FIRE-1'] } : {});
    // Applicant review M7: the trade permits a building-permit project needs (each a separate District permit).
    // S05 s.15.1 (matrix §14): no electrical work without an electrical permit, so every new building
    // (not an accessory building) needs one; work on an existing building needs one when the applicant says
    // it includes electrical work; a pool's pump and lighting are inferred (flagged).
    const tw = c.A.trade_work;
    const tradeHit = (t: 'electrical' | 'plumbing' | 'sprinklers') => bool(c.isBP && c.RENO && Array.isArray(tw) && tw.includes(t));
    out.permit('EL', 'EL-001', bool(c.isBP && c.work('new') && !c.type('accessory')), related);
    out.permit('EL', 'EL-001', tradeHit('electrical'), related);
    out.permit('EL', 'EL-001', bool(c.POOL && c.work('pool_new')), related, { flag: true, note: 'A pool usually has a pump, heater or lights that need electrical work. Staff will confirm.' });
    out.permit('EL', 'BP-TI-004', and(c.TI, tradeHit('electrical')), related, { flag: true });
    out.permit('MECH', 'MECH-001', tradeHit('plumbing'), related);
    out.permit('MECH', 'BP-TI-004', and(c.TI, tradeHit('plumbing')), related, { flag: true });
    // A grease interceptor is plumbing (S51 grease interceptor line).
    out.permit('MECH', 'MECH-001', and(c.isBP, c.MFC_FORM, c.yes('grease_interceptor')), related);
    out.permit('SPR', 'SPR-001', tradeHit('sprinklers'), { role: 'related', department: 'fire' });
    out.permit('SPR', 'BP-TI-004', and(c.TI, tradeHit('sprinklers')), { role: 'related', department: 'fire' }, { flag: true });
    // GAS-001: Technical Safety BC pointer.
    out.permit('TSBC_GAS', 'GAS-001', c.yes('gas_work'), { role: 'external', department: null });
  },

  documents(c: Ctx, out: Out) {
    // Electrical.
    out.doc('electrical-application-form', 'EL-001', bool(c.isEL));
    out.doc('electrical-declaration', 'EL-003', bool(c.isEL), { q: ['Q-EL-1'] });
    // EL-004 (applicant walkthrough 2, P1-1, §16 item 38): the site plan shows where the equipment goes on the
    // lot. The row has no indoor exception, so equipment all indoors (an EV charger on a garage wall) keeps it,
    // flagged with the reason: staff confirm whether they need it. Outdoors or unanswered: firm.
    const outdoors = c.A.equipment_outdoors;
    out.doc('electrical-site-plan', 'EL-004', and(c.isEL, c.yes('heat_pump_generator_ac_ev'), outdoors === 'unknown' ? ['equipment_outdoors'] : []),
      outdoors === 'no'
        ? { flag: true, note: 'You said all the equipment is indoors. The site plan shows where outdoor equipment goes on the lot, so staff will tell you if they need one.' }
        : {});
    out.doc('load-calculation', 'EL-005', and(c.isEL, c.yes('ev_charger')), c.type('sfd', 'duplex', 'coach_house') ? {} : { q: ['Q-EL-3'] });
    // EL-011: hazmat survey on a trade permit only for renovation work in a pre-1990 building (matrix trigger;
    // Q-HAZ-2). Applicant review M6: trade work is renovation work when it opens walls, ceilings or floors or
    // removes building materials (`trade_opens_building`); 'no' = no survey, 'unknown' or unanswered = survey.
    out.doc('hazmat-survey', 'EL-011', and(c.isTrade, c.RENO, c.pre1990, c.no('trade_opens_building') ? null : c.A.trade_opens_building === 'unknown' ? ['trade_opens_building'] : []), {
      q: ['Q-HAZ-2'],
      note: 'The survey is needed for renovation work in a building built before 1990. Staff will confirm whether this trade work counts as renovation.',
    });

    // Mechanical and sprinkler.
    const ms = c.isMECH || c.isSPR;
    out.doc('mechanical-application-form', 'MECH-001', bool(ms));
    out.doc('mechanical-schematics', 'MECH-002', bool(ms && c.type('multi_family', 'commercial', 'institutional')));
    out.doc('mechanical-letter-of-assurance', 'MECH-003', and(ms, c.cp3));
    out.doc('hydronic-design', 'MECH-004', and(c.isMECH, c.yes('hydronic_heating')));
    out.doc('homeowner-competency', 'MECH-006', and(c.isMECH, c.homeowner));
    out.doc('infiltration-design', 'MECH-008', and(c.isMECH, c.yes('infiltration_system')));
    const geo = c.A.geothermal;
    out.doc('geothermal-schedules', 'MECH-011', bool((c.isMECH || c.isBP) && (geo === 'ground' || geo === 'ocean')));
    out.doc('ocean-geothermal-approval', 'MECH-011', bool((c.isMECH || c.isBP) && geo === 'ocean'));
    out.doc('dry-well-design', 'MECH-013', bool((c.isBP || c.isMECH) && c.A.storm_outlet === 'dry_well'), { q: ['Q-LD-5'] });
    out.doc('sprinkler-drawings', 'SPR-003', bool(c.isSPR));
  },

  guidance(c: Ctx, out: Out) {
    out.warn('homeowner-electrical', 'EL-007', and(c.isEL, c.homeowner), { severity: 'info' });
    const dpaKnown = (c.P?.dpa_codes?.length ?? 0) > 0;
    out.warn('heat-pump-dp-exemption', 'EL-013',
      and(c.isEL || c.isBP, c.yes('is_heat_pump_only'), or(c.wildfireDpa, c.foreshoreDpa, dpaKnown)), { severity: 'warning' }, { q: ['Q-DP-3'] });
    out.warn('fuel-fired-permit', 'GAS-002', c.yes('fuel_fired_or_chimney'), { severity: 'warning' }, { q: ['Q-GAS-1'] });
    out.warn('ventilation-checklist', 'MECH-012', and(c.isBP, c.work('new'), c.cp9, c.dwellingType), { severity: 'info' }, { q: ['Q-MECH-3'] });

    out.next('bc-hydro-service', 'EL-008', and(c.isEL, c.yes('el_new_or_relocated_service')));
    out.next('annual-electrical-permit', 'EL-010', bool((c.isBP || c.isEL) && c.MFC && c.work('new')));
    out.next('standpipes-during-construction', 'SPR-004', and(c.isBP || c.isSPR, c.MFC, c.work('new'), c.cp3), { flag: true });
    out.next('sprinkler-certificates', 'SPR-005', and(c.isBP || c.isSPR, c.MFC, c.cp3, c.isSPR || c.work('new')));
  },
};
