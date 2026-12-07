# Workflow and UX logic audit

Reviewer: workflow / UX logic auditor (read-only). Date: 2026-12-07.
Branch: `claude/project-thread-ctl2q3`. Nothing in `src/` was changed.

**Counts: 6 critical, 17 major, 11 minor (34 findings).**

## 1. What was checked and how

1. **Code paths read:** `src/ui/fields.ts` (FIELD_SPECS, step and section placement), `src/rules/questions.ts` (every `ask()`), `src/rules/engine.ts` (`makeCtx`: RENO, MFC, codePart default, pre1990), `src/rules/trades.ts`, `demolition.ts`, `fees.ts` (EL/SPR), `rp.ts`, `src/ui/views.ts` (vProject, vScope, vPeople, vReview, propertyCard), `contacts.ts`, `validate.ts`, `state.ts` (`compile`), `labels.ts`, and `src/data/parcels.ts` (`toRulesParcel`). Also read `research/form-fields.md` §1, §11 (S46 electrical) and §12 (S51 mechanical).
2. **Parcel data profiled:** `data/parcels.json` (22,800 address rows). It has 62 distinct `actual_use` values, 136 zone codes and 14 zoning classes. Section 6 has the cross-tabulation.
3. **Evaluation matrix:** `compile()` + `evaluate()` was run through Vite SSR, with no changes to the repo. It covered 8 real parcels × 5 permits × 2 roles. For each case the run recorded the questions per step, the permits, the documents, the warnings and the contacts. It then probed 15 combinations that should be impossible.
4. **UI matrix (Playwright, preinstalled Chromium, trace off, build to `/tmp`):** 7 parcels × 5 permits, applying as the owner. Each run recorded every legend and label on Project (before and after choosing the type and work), Scope and People. The parcels:

| Kind | Address | Zone · zoning class | Current use (`actual_use`) | Year built | Strata |
|---|---|---|---|---|---|
| Single family house | 2586 Nelson Avenue | RS4 · Single Family Residential | Single family dwelling | 1922 | No |
| SFD, year unknown | 1212 14th Street | RS5 | Single family dwelling | – | No |
| Duplex | 6476 Bay Street | RD2 · Two Family Residential | Duplex - non-strata side by side | 2021 | No |
| Strata condo unit | 201-475 13th Street | RM2 · Multi Family Residential | Strata-lot res. (condo) | – | Yes |
| Rental apartment block | 1460 Esquimalt Avenue | RM2 | Mf - apartment block | 1960 | No |
| Commercial, Marine Drive | 1403 Marine Drive | C2 · Commercial | Stores & service-commercial | 1927 | No |
| Vacant lot | 7255 Arbutus Place | RS3 | Vacant res. less than 2 acres | – | No |
| Institutional | 714 20th Street | PA2 · Institutional Use | Churches & bible schools | 1926 | No |

**Headline:** the form uses no property data to decide what it asks. The property card shows the zone, current use, strata status and year built. After that, only `year_built` (the hazmat flow) and the wildfire, foreshore and heritage flags are used. Nothing is pre-filled anywhere: `building_type prefilled=0` in all 35 UI runs. Every permit except demolition gets the same 8 building types and the same 20 building-permit work types.

---

## 2. Findings

Each finding gives the severity, where it is, what the user sees, the proposed rule, and whether the fix touches the rules engine (**R**) or only the UI (**UI**).

### Critical

**C1. Building type is asked even though the parcel already says what it is.** Project › The building, for BP, EL, MECH and SPR.
- *Seen:* at 2586 Nelson Avenue the property card says "Current use: Single family dwelling", yet the Project step asks "What type of building is it?" with 8 blank options. The same happens at all 8 parcels.
- *Rule:* derive a suggested `building_type` from `parcel.actual_use` (Table A, §4), falling back to the zone (Table B). Show it as a pre-filled, confirmable control:
  > **Building:** Single family house · *From District records (BC Assessment use: "Single family dwelling")* · [Change]

  Clicking Change shows the radio list. Only suggestions with `high` confidence are pre-filled. A `medium` suggestion is pre-selected but must be confirmed with a tick. With `none`, the list is shown blank. Record `building_type_source: 'parcel' | 'applicant'`. When the applicant overrides the District record, add a staff-to-confirm note: "The applicant's building type differs from the District record."
- *Touches:* **UI**, plus a new pure, tested module (`src/rules/derive.ts` or `src/data/derive.ts`). The source flag goes into the package manifest, which is a small contract addition.

**C2. Trade permits offer all 20 building-permit work types.** Project › "What type of work is it?", for EL, MECH and SPR.
- *Seen:* on an electrical permit at 2586 Nelson Avenue, the options include New construction, Demolition only, New pool, Deck, Retaining wall, Move a building and Temporary building. All of them are accepted with no warning (combination probes: EL + `pool_new`, EL + `demolition_only`).
- *Worse:* `work` on a trade permit is only a proxy for EL-011 (hazmat survey for renovation work in a building built before 1990). Choosing "New construction" for an electrical permit on the 1922 house **silently drops the hazmat survey** (`RENO` becomes false).
- *Rule:* trade permits do not use the BP work list. Replace it with a trade question, "Where is the work?" (Table D), with 2 or 3 options filtered by whether a building exists. The UI maps the answer onto `work` (`new` or `alteration_interior`) so `RENO` and EL-011 keep working. Cleaner, and recommended: add `trade_context: 'existing_building' | 'new_building' | 'service_only'` to `Answers` and change EL-011 and the `ask('work', c.isTrade …)` lines to use it.
- *Touches:* **R** (`questions.ts` lines 21–23 and 30; `trades.ts` EL-011), or **UI only** with the mapping adapter.

**C3. Building-permit work types are not filtered by the property.** Project › work, for BP.
- *Seen:* at the vacant lot (7255 Arbutus) the form offers Addition, Alterations, Repair, Secondary suite, Solar and Deck. Choosing "Alteration: interior" is accepted and then asks "Was the existing building built before 1990?" about a building that does not exist. At the condo unit (201-475 13th) it offers New construction, Addition, Pool and Secondary suite. Building type `sfd` with work `new` on the condo unit is accepted and produces a 29-document new-house package (Building, sprinkler and plumbing permits, Step Code, landscape plan and more) with no warning.
- *Rule:* filter the work options with Table C (allowed work by property state). Hidden options stay reachable through a "My project is not listed / the property details are wrong" link. That link shows every option and records an override that staff must confirm. It does not silently lock anything.
- *Touches:* **UI** (option filtering in `questionControl` for `work`) and the derivation module. Add a rules warning, `work-conflicts-with-parcel` (severity `warning`, staff to confirm), for overrides. That warning is **R**.

**C4. "Description of work" is asked first, as required free text, before any structured question.** Project › Permit section.
- *Seen:* an electrical applicant must describe the work in prose before choosing it. The Scope step then asks the same things as structured questions: heat pump, EV charger, service. The hint even gives a building-permit example ("New two-storey house with a secondary suite…") on an electrical permit.
- *Rule:* remove it from the Project step. At the end of the Scope step, add a **"Summary of work"** block. It is generated from the structured answers and is editable. For example: *"Electrical permit · single family house, 2586 Nelson Avenue · work in the existing building · heat pump and EV charger · electrical value $12,000."* It is followed by an optional "Anything else staff should know?" text area. The summary fills `description`, which S01, S32, S46 (J1) and S51 (K1) need. Validation: the summary must not be empty, and it is always generated, so it never is. Notes are optional. Use per-permit templates (Table E).
- *Touches:* **UI** (`views.ts` vProject and vScope, `validate.ts` project rule, `state.ts` compile). `description` stays a CORE field.

**C5. Homeowner-does-own-work is offered for apartment blocks and commercial buildings, and "Yes" removes the required licensed contractor.** Project › "Are you a homeowner doing the work yourself?" (EL, MECH).
- *Seen:* at 1460 Esquimalt (a rental apartment block) and 1403 Marine Drive (commercial), an owner can answer Yes. The contractor block, contractor licence and business licence then disappear (probe: EL + multi_family + `homeowner_doing_own_work=yes` gives no contractor).
- *Rule:* ask it only when `permit ∈ {EL, MECH}`, `applicant_role = owner`, and `building_type ∈ {sfd, duplex, coach_house}` and the parcel is not a strata apartment unit. Homeowner permits under the Safety Standards Act are for a single-family dwelling the owner occupies; staff should confirm the duplex and strata-townhouse cases. Move the question to the People step, beside the contractor block (see M15).
- *Touches:* **R** (`questions.ts` line 112; the condition for `homeowner` in `contacts.ts`).

**C6. The form never says whether a building exists, so impossible "existing building" questions appear.** Project › Existing building and the demolition flow.
- *Seen:* at the vacant lot:
  - DEMO is accepted. It asks "Was the existing building built before 1990?" and "What is being demolished?" and requires a hazmat-free demolition package.
  - BP new SFD asks "Will an existing building be demolished first?"
  - EL, MECH and SPR ask "Was the existing building built before 1990?"
- *Rule:* derive `existing_building: 'none' | 'principal' | 'outbuilding_only' | null` (Table A, "Existing" column). Show it on the property card as "Buildings on the lot: none (vacant land), from District records · [This is wrong]". When it is `none` and not overridden:
  - hide `built_pre_1990`, `demolish_existing` and `hazmat_acknowledged`;
  - for DEMO, limit `demolition_structure` to accessory building, garage or carport, retaining wall and other, and show the info note "District records show this lot as vacant."
- *Touches:* **R** (the `yearUnknown` branch in `questions.ts`, `demolish_existing`, `demolition_structure` options) and **UI**.

### Major

**M1. On trade permits the work question appears or disappears depending on the year built.** EL, MECH and SPR.
- *Seen:* it is asked for 2586 Nelson (1922) and for parcels with no year built, but not for 6476 Bay (2021). The same permit shows a different form depending on a hidden data field, and the user is never told why.
- *Rule:* covered by C2. With Table D the trade question is always asked when a building exists, and it is skipped on a confirmed vacant lot (answer: "new building").
- *Touches:* **R**.

**M2. Building types are not filtered by zone for new construction.**
- *Seen:* at 2586 Nelson (RS4) a new commercial or industrial building is accepted. The result is 32 documents and no zoning warning.
- *Rule:* for `work = new`, show building types by zone family (Table B, "New construction allowed" column). Hide the other types behind "Show other building types". Choosing one of them raises the warning `zone-mismatch`: "The RS4 zone does not normally allow a commercial building. You may need a rezoning. Staff will check."
- *Touches:* **UI** filtering; the warning is **R**.

**M3. Incompatible building-type × work combinations are accepted.**
- *Seen:* building type Accessory with work Secondary suite; Commercial with Secondary suite; Single family house with Tenant improvement. The last one asks for a "Name of the business on the premises".
- *Rule:* apply Table C's building-type column. When `building_type` changes, clear an answer that is no longer allowed. The draft keeps it, as it does today, so it comes back if the user changes their mind. Do not offer `accessory` as a building type: it is implied by work `garage_carport` or `accessory_structure`, and `ACC` already covers both.
- *Touches:* **UI**; adding `work-type-mismatch` as a guard is **R**.

**M4. The BP option "Demolition only" exists only to trigger a Stop warning.**
- *Rule:* remove `demolition_only` from the BP list. Below the work options, add a link: "Only demolishing? → Apply for a demolition permit instead". The link sets `permit = DEMO` and keeps the other answers.
- *Touches:* **UI**. The DEMO-001 stop stays in the rules as a guard for old drafts.

**M5. Demolition asks "What is being demolished?" even when the parcel says what is there.**
- *Rule:* pre-fill `demolition_structure` from Table A (Single family dwelling → `sfd`; Duplex → `duplex`; Mf → `multi_family`; commercial uses → `commercial`; outbuilding only → `accessory`), with the same confirm control as C1. Pre-fill `demolition_units` for multi-family when it is known. It is not in the data today, so leave it blank.
- *Touches:* **UI** and the derivation module.

**M6. "Will the new home include a secondary suite?" appears on electrical permits for existing houses.**
- *Seen:* for EL at 2586 Nelson, 6476 Bay and the vacant lot, with the wording of a new-home question (row BP-SS-005).
- *Rule:* on EL, word it "Does the house have, or will this work create, a secondary suite?" Pre-fill Yes when `actual_use = "Residential dwelling with suite"` (1,349 parcels) and No for "Single family dwelling", both with confirm. Keep the BP wording only for `SFD_NEW`.
- *Touches:* **UI** (a `specIn` label switch) and the derivation module.

**M7. `demolish_existing` is not pre-filled when there is a house on the lot.**
- *Seen:* BP new SFD at 2586 Nelson (house built in 1922).
- *Rule:* when `existing_building = principal` and `work = new` with type `sfd` or `duplex`, pre-select "Yes" and label it "There is a house on this lot (built 1922). Will it be demolished?" For a coach house or accessory building, pre-select nothing. When the lot is vacant, hide the question (C6).
- *Touches:* **UI** and the derivation module.

**M8. The plumbing (MECH) permit asks every drainage and heating question, whatever the work.**
- *Seen:* MECH at a condo unit, an SFD or an apartment always asks storm outlet, infiltration system, drainage, lawn sprinkler, hydronic heating and geothermal, plus all 10 quantity inputs. That is 9 questions for someone replacing a toilet.
- *Rule:* first ask a multi-select, "What does the work include?":
  - plumbing fixtures
  - re-piping
  - drainage (drain tile, rainwater leaders, sewer or storm lines)
  - water service
  - hot water heating (hydronic)
  - geothermal
  - lawn sprinkler backflow
  - grease interceptor (non-residential only)

  Then ask only the follow-ups for the ticked items:
  - drainage → `storm_outlet`, `infiltration_system`, and the drain-tile, leader and utility quantities;
  - hydronic → `hot_water_input_kbtu`;
  - fixtures → fixtures count;
  - re-pipe → units, shown only for `multi_family`.

  Hide drainage and storm outlet for a strata apartment unit.
- *Touches:* **R** (the MECH `ask()` lines; derive `drainage_work`, `hydronic_heating` and similar from the multi-select).

**M9. Mechanical quantity inputs are not filtered, and the sprinkler-device fee input is on the wrong permit.**
- *Seen:* MECH shows "Standpipes, fire department connections and alarm or flow devices". That is the F-SP-2 sprinkler fee input, and it is unused on MECH. The SPR permit never asks `mech`, so F-SP-2 can never be estimated (`fees.ts` line 326). The SFD-only ticks and the "other buildings" metre inputs are both shown for every building type.
- *Rule:* move `sprinkler_devices` to the SPR scope. Show the drain-tile and roof-drainage ticks for `sfd` and `duplex`, the metre and count inputs for other types, and `repipe_units` only for `multi_family`.
- *Touches:* **R** (ask `mech` or a separate `sprinkler_devices` field on SPR) and **UI** (filtering `MECH_FIELDS`).

**M10. Electrical scope does not match the District form (S46 J7), and it double-asks about EV chargers.**
- *Seen:* "Are you installing a heat pump, generator, air conditioner or EV charger?" is asked, and then always "Are you installing an EV charger?" as well. Other gaps:
  - no main service type (overhead or underground);
  - no low-voltage option;
  - no Field Safety Representative (FSR) details (J6, required on S46).
- *Rule:* use one multi-select, "What does the electrical work include?":
  - new or upgraded main service (overhead or underground)
  - relocated service
  - temporary construction service
  - heat pump
  - air conditioner
  - generator
  - EV charger
  - low voltage only
  - wiring in the building

  Derive `heat_pump_generator_ac_ev`, `ev_charger`, `is_heat_pump_only`, `el_new_or_relocated_service` and `el_temporary_service` from it. Offer "temporary construction service" only when `trade_context = new_building` or the lot is vacant. Add an FSR block (name, registration number, class) to the contractor section for EL.
- *Touches:* **R** (new inputs or derived answers) and **UI**.

**M11. The electrical value is optional, and its hint refers to a value that is never asked.**
- *Seen:* "Leave blank to estimate it as 4% of the construction value." EL never asks for the construction value, so the electrical fee shows "Not estimated".
- *Rule:* on EL, make `electrical_value` required (S46 J8 marks it required), with an "This is an estimate" tick. The 4% default applies only when the electrical work rides on a BP application and the BP value is known.
- *Touches:* **UI** (`fields.ts`, `specIn`).

**M12. An interior alteration (house or condo) asks site and exterior questions.**
- *Seen:* `alteration_interior` asks:
  - creek on site, within 15 m of top of bank
  - trees to cut, trees within 3 m
  - excavation, driveway, work on District land
  - variance and, for MFC, the form and character DPA

  A condo interior renovation (201-475 13th) gets 15 Scope questions, including excavation and creeks.
- *Rule:* define `SITE_WORK = work ∈ {new, addition, alteration_exterior, alteration_both, pool_*, garage_carport, accessory_structure, deck, retaining_wall, building_move, temporary_building}`.
  - Ask the creek, trees, excavation, driveway, soil and rock questions only when `SITE_WORK`.
  - Ask `form_character_dpa` only for exterior or new work.
  - Ask `variance` only for `SITE_WORK`, or for an interior alteration that answers Yes to "Does the work add floor area?" (a new yes/no question).
  - Keep `street_occupancy`, since bins can sit on the street during an interior renovation.

  Staff should confirm that BP-ALL-023, BP-ALL-024 and PRE-ENV do not apply to interior-only work.
- *Touches:* **R** (`questions.ts`).

**M13. A condo-unit interior renovation defaults to Part 3 and requires an architect.**
- *Seen:* for 201-475 13th, BP, interior alteration, `code_part` not yet answered or "Not sure" (§2.4 then defaults to Part 3), the form lists:
  - **Architect "Required"** on the People step
  - a building envelope Registered Professional
  - Schedule A
  - TI drawings

  It also asks the VCH-regulated-use and grease-interceptor questions for a residential suite.
- *Rule:* suggest a code part from the parcel. "Mf - high rise", or OCP High-Rise or Mid-Rise, suggests Part 3. "Row housing", "Duplex", "Triplex", "Fourplex" and "Mf - garden appt" suggest Part 9. Show it as a pre-filled suggestion with a "Not sure" option. Pre-fill `occupancy_classes = [C]` when the use is residential multi-family. Ask `vch_regulated_use` and `grease_interceptor` only when `occupancy_classes` contains something other than C, or the work is a TI. Staff must confirm whether an architect is really needed for an interior alteration of a single residential strata unit in a Part 3 building (BP-MFC-006 and BP-TI-008 are written for MFC/TI scopes, not single-suite renovations).
- *Touches:* **R** (the `vch_regulated_use` and `grease_interceptor` conditions; possibly the `codePart` default) and the derivation module.

**M14. Applicant roles are not filtered by permit.**
- *Seen:* "Demolition contractor" is offered on EL and BP. "Architect or designer" is offered on EL. "Tenant" is offered on an SFD electrical permit, and the tenant check in `validate.ts` runs only for BP.
- *Rule:* Table F. Show the tenant hint only where a tenant can apply.
- *Touches:* **UI** (`vProject` or People step, `validate.ts`).

**M15. A contractor applying for a trade permit enters themselves twice.**
- *Seen:* EL with role Contractor shows the applicant block and then a required "Electrical contractor" block.
- *Rule:* when `role ∈ {contractor, demolition_contractor}` and the permit needs a contractor, show "The contractor is: ◉ Me (the applicant) ○ Someone else". "Me" copies the applicant into `contractor`, and only the licence fields are asked.
- *Touches:* **UI** (`vPeople`, `compile`).

**M16. Who is applying, and whether a homeowner does the work, are asked on the Project step but are about people.**
- *Seen:* the People step says "You are applying as the owner. Change who is applying (Project step)" and sends the user back two steps.
- *Rule:* move "I am applying as" and "Are you a homeowner doing the work yourself?" to the top of the People step. The step order (project → scope → people → documents) still lets the role drive the documents. The owner-authorization callout moves with them.
- *Touches:* **UI** (`fields.ts` step `'people'` for `homeowner_doing_own_work`; `views.ts`; `validate.ts`). Draft-version bump not needed, because the step indexes do not change.

**M17. NOT ZONED parcels go through the normal District flow.**
- *Seen:* 1,569 address rows (e.g. 100 Capilano Road) have zone "NOT ZONED", OCP "Not Zoned" and no neighbourhood. These look like reserve lands (Capilano IR 5) or other land outside District zoning. Many are "Mf - high rise" or mobile homes.
- *Rule:* when `zone = 'NOT ZONED'` and the neighbourhood is null, show a warning callout on the Property step: "This property is not zoned by the District. It may be on First Nations reserve land, where another authority issues permits. Check with the District before you apply." **Staff must confirm** the jurisdiction. Do not block.
- *Touches:* **UI** (property card) and a rules warning (**R**).

### Minor

**m1. "Is there any gas work?" is asked on every permit.**
- *Seen:* it appears on sprinkler and demolition permits too.
- *Rule:* ask it for BP and MECH, and for EL only when a heat pump or generator is ticked. For DEMO the existing next step DEMO-009 (capping) covers gas disconnection.
- *Touches:* **R**.

**m2. The step labels do not match their content.**
- *Seen:* "Project — What are you applying for?" holds size, value and existing building. "Scope of work — Tell us about the scope" holds planning and professionals.
- *Rule:* rename to "Permit and work — What are you applying for?" and "Project details — Tell us about the work" (see §5). Electrical and plumbing scope belong in "Project details".
- *Touches:* **UI** (`STEPS`).

**m3. The property card shows "Current use" but never says the form uses it, and there is no "this is wrong" path.**
- *Rule:* add the derived "Building: Single family house · Buildings on lot: 1 (built 1922) · [Something is wrong]" row. Overrides go to staff (C1, C6).
- *Touches:* **UI**.

**m4. A bare-land strata house is shown as an apartment-style strata lot.**
- *Seen:* 171 "Single family dwelling" rows have `isStrata = true`. The card says "Lot area … (whole strata lot)", and BP-MFC-019 would ask for a strata approval letter.
- *Rule:* derive `strata_kind`:
  - `bare_land` when the use is SFD or duplex and the parcel is strata;
  - `unit` for condo, row housing or parking;
  - `commercial_unit` for a commercial strata lot.

  Only `unit` and `commercial_unit` get the "whole strata lot" wording and the "the strata corporation applies for whole-building work" note. Bare-land strata keeps a softer note: "Your strata bylaws may need strata approval."
- *Touches:* **UI** and the derivation module; possibly the BP-MFC-019 condition (**R**).

**m5. "Strata lot (parking residential)" addresses (67) can be chosen.**
- *Rule:* show a note: "This is a parking stall. Choose the building address or unit the work is in."
- *Touches:* **UI**.

**m6. The secondary-suite work option is the same whether or not a suite already exists.**
- *Rule:* when the use is "Residential dwelling with suite", label the option "Alter the existing secondary suite". Otherwise label it "Add a secondary suite".
- *Touches:* **UI**.

**m7. A Registered Owner's Authorization Letter (S33) is required when a contractor applies for an EL or MECH permit.**
- *Note:* S33 grants authority for "a Building Permit". Staff must confirm whether trade permits need it. S46 and S51 have the contractor sign.
- *Touches:* **R** (BP-ALL-003 scope).

**m8. The review step does not show where pre-filled values came from.**
- *Rule:* show "Single family house (from District records)" or "Duplex (you changed this; District records say: Single family dwelling)". The package manifest should carry the same information.
- *Touches:* **UI** and the package (**R**).

**m9. Demolition structure uses a different vocabulary from building type.**
- *Seen:* there is no coach house, institutional or industrial option.
- *Rule:* add `coach_house` (maps to the housing form) and `institutional`, or map them explicitly: coach house → `accessory` with suite units, institutional and industrial → `commercial`. Test the mapping.
- *Touches:* **R** (contract enum).

**m10. The role hint "Tenants can apply only for…" is shown on every permit and property.**
- *Rule:* show it only where Table F allows a tenant.
- *Touches:* **UI**.

**m11. `registered_professionals` is asked for small works (deck, solar) on every BP.**
- *Rule:* for SFD-type buildings, ask it only when `structural_change = yes`, or for new work, additions, retaining walls over 1.2 m, pools or solar. Keep it for MFC.
- *Touches:* **R**.

---

## 3. Proposed allowed-work table (Table C, building permit)

Property state comes from the parcel (Table A) and is confirmed or overridden by the user:
- **V**: vacant (no building)
- **H**: existing single family house (including bare-land strata)
- **D**: existing duplex (including a strata duplex half)
- **SU**: residential strata unit (condo, townhouse)
- **MF**: whole multi-family building
- **C**: commercial, institutional or industrial building
- **CU**: commercial strata unit

Key: ✓ = offered; ◐ = offered with a staff-to-confirm warning or note; – = hidden (reachable through "My project is not listed", which records an override).

| BP work | V | H | D | SU | MF | C | CU | Building type set to |
|---|---|---|---|---|---|---|---|---|
| New building | ✓ | ✓ (replacement: demolish follow-up pre-filled Yes) | ✓ | – ¹ | ✓ | ✓ | – | chosen from zone list (Table B) |
| New coach house | – ² | ✓ | ◐ | – | – | – | – | `coach_house` |
| Addition | – | ✓ | ✓ | – | ✓ | ✓ | – | existing |
| Alteration: interior | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | existing |
| Alteration: exterior / both | – | ✓ | ✓ | ◐ ¹ | ✓ | ✓ | ◐ ¹ | existing |
| Repair | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | existing |
| Tenant improvement | – | – | – | – | ◐ (commercial part of mixed use) | ✓ | ✓ | existing |
| Secondary suite | – | ✓ | ◐ | – | – | – | – | existing (`sfd`) |
| Pool: new / repair / decommission | – ³ | ✓ | ✓ | – | ✓ | ✓ | – | existing |
| Garage or carport / accessory building | ◐ ³ | ✓ | ✓ | – | ✓ | ✓ | – | `accessory` (implied) |
| Deck | – | ✓ | ✓ | ◐ ¹ | ✓ | ✓ | – | existing |
| Retaining wall | ✓ | ✓ | ✓ | – | ✓ | ✓ | – | existing, or `sfd` by zone on V |
| Solar | – | ✓ | ✓ | – ¹ | ✓ | ✓ | – | existing |
| Power pole | ✓ | ✓ | ✓ | – | ✓ | ✓ | – | existing |
| Move a building | ✓ (onto lot) | ✓ (off lot) | ◐ | – | – | ◐ | – | existing or chosen |
| Temporary building | ✓ | ◐ | ◐ | – | ✓ | ✓ | – | chosen |
| ~~Demolition only~~ | removed: link "Apply for a demolition permit instead" (M4) | | | | | | | |

¹ For a strata unit, whole-building and exterior work is normally applied for by the strata corporation. When it is chosen, show "Choose the building's civic address (not your unit) and select 'A strata corporation' as owner", and require the strata approval letter.
² A coach house needs a principal house; on a vacant lot, offer "New house" and suggest adding the coach house later.
³ Zoning normally does not allow an accessory use without a principal building; staff confirm.

**Trade permits (Table D):** EL, MECH and SPR do not use the list above. They ask "Where is the work?":

| Option | Shown when | Maps to (rules) |
|---|---|---|
| In the existing building (renovation, upgrade, repair, new equipment) | a building exists (H, D, SU, MF, C, CU) | `work = alteration_interior` (RENO; EL-011 hazmat if built before 1990) |
| In a new building or addition being built under a building permit | always; pre-selected on V | `work = new`; optional "building permit number" |
| Service or temporary power only, no building work (EL only) | always for EL; pre-selected on V for EL | `work` unset; RENO false |

The building type for trades is shown read-only with [Change], using the S46 J2 vocabulary: Single family (`sfd`, `duplex`, `coach_house`), Multi family, Commercial (`commercial`, `institutional`, `industrial`).

**Demolition:** no work question. `demolition_structure` is pre-filled from Table A, and on V it is limited to accessory building, garage or carport, retaining wall and other.

## 4. Proposed building-type derivation (Table A)

Order of precedence: (1) `actual_use` (the BC Assessment actual use, which is the most specific); (2) zone family, Table B (used when the use is null: 3,576 rows, 16%); (3) none, meaning blank radios.

The zone must not override the use. In RD zones, 150 of 376 rows are single family houses (105 SFD and 45 SFD with suite); in RG zones, 76 are. Implement as an explicit `Record<string, Derived>` keyed by the exact `actual_use` strings, with a unit test that **every value in `parcels.json` `lookups.use` is mapped**, so a data refresh with a new use value fails CI.

| `actual_use` (rows) | building_type | confidence | Existing | Extra |
|---|---|---|---|---|
| Single family dwelling (10,095) | sfd | high | principal | suite = no (confirm) |
| Residential dwelling with suite (1,349) | sfd | high | principal | suite = yes |
| 2 acres or more - sfd duplex (10) | sfd | medium (could be duplex) | principal | |
| Seasonal dwelling (14), 2 acres or more - seasonal dwelling (1) | sfd | medium | principal | |
| Mobile home (not in park) (102, all NOT ZONED) | sfd | low, so none | principal | M17 |
| Property subject to sec 19(8) (22) | zone fallback | low | principal | |
| Duplex - non-strata side by side or front/back (105); Duplex - non-strata up/down (6) | duplex | high | principal | |
| Duplex - strata side by side (266) | duplex | high | principal | strata_kind = bare_land |
| Triplex (57), Fourplex (4), Mf - garden appt & row housing (1) | multi_family | high | principal | code part 9 suggested |
| Row housing (single unit owner) (964) | multi_family | high | principal | strata_kind = unit; Part 9 suggested |
| Mf - apartment block (329) | multi_family | high | principal | occupancy C |
| Mf - high rise (1,907) | multi_family | high | principal | Part 3 suggested; occupancy C |
| Strata-lot res. (condo) (2,173) | multi_family | high | principal | strata_kind = unit; code part from OCP |
| Strata lot (parking residential) (67) | multi_family | medium | principal | m5 note |
| Stratified operational facility areas (105) | multi_family | medium | principal | |
| Seniors independent & assisted living (219) | multi_family | medium | principal | occupancy C (B3 if care) |
| Seniors licensed care (2), Group home (1) | institutional | medium | principal | occupancy B3 |
| Commercial strata lot (382) | commercial | high | principal | strata_kind = commercial_unit |
| Store(s) and offices (130), Stores & service-commercial (128), Office building (109), Bank (14), Restaurant only (5), Shopping centre - neighbourhood (27), Retail strip (1), Motel and auto court (1), Service station (4), Self serve service station (3), Parking garage (1), Marine facilities-marina (13) | commercial | high | principal | |
| Store(s) & living quarters (73), Stores and/or offices w. apts. (8) | commercial | high | principal | mixed use: occupancy E/D + C |
| Automobile paint shop, garages, etc (7) | commercial | medium (F2?) | principal | |
| Schools & universities (31), Churches & bible schools (14), Government buildings (5), Hall (community, lodge, club) (2), Recreational & cultural buildings (17), Government research centres (1) | institutional | high | principal | |
| Golf courses (3), Cemeteries (1), Greenhouses & nurseries (2) | none | none | principal | |
| Works yards (5), Electrical power systems (8), Garbage dumps… (1), Telephone (2), Telecommunications (3), Marine & navigational facilities (2) | industrial | medium | principal | |
| Res. outbuilding only (15) | none | none | outbuilding_only | demolition → accessory |
| Vacant res. less than 2 acres (223), 2 acres or more - vacant (39), Mf - vacant multi-fam (20), Civic, institutional & recreational (vacant) (100), Vacant ic & i (6), Industrial - vacant (1), Parking (lot only) (6), Parks and playing fields (12) | none (use zone list for new) | none | **none** | V state |
| null (3,576) | Table B | medium or low | unknown (ask) | |

**Table B, zone family fallback** (prefix of `parcel.zone`; split zones such as `RS6/M1` use the first part):

| Zone prefix | Suggested type (no use) | New construction types offered |
|---|---|---|
| RS | sfd (medium) | sfd, coach_house, accessory |
| RD | duplex (low) | duplex, sfd, coach_house |
| RG | none | duplex, multi_family (ground-oriented), sfd |
| RM | multi_family (medium; `unit` if strata) | multi_family |
| C, AC, CR | commercial (medium) | commercial, multi_family (mixed use) |
| PA, PU | institutional (medium) | institutional |
| M | commercial (low) | commercial, industrial |
| CU | sfd (low) | sfd |
| CD, NOT ZONED, null | none | all, with a "Comprehensive Development: check your CD zone" hint, and M17 for NOT ZONED |

Every suggestion is shown, never silently applied. With `high` the value is pre-selected and the "Change" link is shown. With `medium` it is pre-selected and the user must tick "Yes, that's right". With `low` or `none`, nothing is pre-selected. The UI wording names the source: "From District records (BC Assessment use, data as of 2026-12-06)".

Other derived values: `existing_building`, `has_suite`, `strata_kind`, `code_part_hint` (`Mf - high rise` or OCP High-Rise/Mid-Rise → 3; row, duplex, triplex, fourplex → 9), `occupancy_hint` and `demolition_structure_hint`. `built_pre_1990` is already derived from `year_built`; keep it, and do not ask it when `existing_building = none`.

## 5. Revised flow per permit

The steps are common to all permits. The content of each step depends on the permit.

1. **Property:** address → card, which adds "Building on the lot" (derived) and "[Something is wrong]". Shows the NOT ZONED, parking-stall and strata-unit notes.
2. **Permit and work** ("What are you applying for?"): permit → building (pre-filled and confirmable) → work (filtered: Table C, or Table D for trades).
3. **Project details** ("Tell us about the work"): structured questions for the permit and work, grouped as today, then the **Summary of work** (generated, editable) and optional notes.
4. **Applicant and contacts:** "I am applying as" (Table F) → applicant → owners → contractor (with "Me" for contractor applicants; homeowner question here; FSR for EL) → others.
5. **Documents.**
6. **Review and download:** shows where pre-filled values came from (m8).

Per permit:

| Step | Building permit | Demolition | Electrical | Plumbing (MECH) | Sprinkler |
|---|---|---|---|---|---|
| 2 Permit and work | building (pre-filled) · work (Table C) · building type for new work (Table B) | structure being demolished (pre-filled, M5) | building (S46 J2, pre-filled) · "Where is the work?" (Table D) | building (pre-filled) · "Where is the work?" | building (pre-filled) · "Where is the work?" |
| 3 Project details | Existing building (only if one exists): pre-1990, demolish (pre-filled, M7) · size and value · work-specific (suite, pool, solar, retaining wall) · code part and occupancy for MFC (pre-filled hints) · site questions only for SITE_WORK (M12) · water, sewer and drainage for new or addition · professionals · gas · summary | pre-1990 (only if unknown and a building exists) · cost · units (MF) · creek, trees, grinder pump · summary | "What does the electrical work include?" multi-select (M10) · suite (EL wording, pre-filled) · electrical value (required) · pre-1990 if unknown and in an existing building · summary | "What does the work include?" multi-select (M8) → only the matching follow-ups and quantities · fuel-fired appliance · summary | new system or alteration · new and relocated heads · standpipes and devices (moved from MECH, M9) · summary |
| 4 Contacts | role: owner, architect or designer, contractor, agent, tenant (MFC or TI only) · architect, contractor, site contact | role: owner, demolition contractor, agent · demolition contractor (required; "Me" if the applicant) · site contact | role: owner, contractor, agent · homeowner question (SFD, duplex, coach house only, C5) · electrical contractor + EC licence + FSR · "Me" for contractor applicants | role: owner, contractor, agent · homeowner question (SFD, duplex only) · contractor + TQ | role: owner, contractor, agent · contractor + TQ (no homeowner option) |

**Table E, summary templates** (generated `description`; editable):
- **BP:** "{Work label} – {building label}, {address}. {storeys} storeys, {area} m²; {suite?}; construction value {value}."
- **DEMO:** "Demolition of {structure} ({units} units), {address}; built {year}."
- **EL:** "Electrical: {scope items joined}, {where}, {building label}, {address}; value {electrical_value}."
- **MECH:** "Plumbing / drainage / hot water heating: {scope items}, {where}, {address}."
- **SPR:** "Fire sprinklers: {new system | alteration}, {heads} new and relocated heads, {address}."

**Table F, applicant roles by permit:**

| Role | BP | DEMO | EL | MECH | SPR |
|---|---|---|---|---|---|
| Owner | ✓ | ✓ | ✓ | ✓ | ✓ |
| Architect or designer | ✓ | – | – | – | ◐ (sprinkler designer) |
| Contractor | ✓ | – | ✓ | ✓ | ✓ |
| Demolition contractor | – | ✓ | – | – | – |
| Agent | ✓ | ✓ | ✓ | ✓ | ✓ |
| Tenant | MFC or TI only | – | C or CU only | C or CU only | C or CU only |

## 6. Implementation notes for the engineer

- **New module `derive.ts` (pure).** `deriveFromParcel(P: Parcel | null)` returns `{ buildingType, confidence, reason, existing, hasSuite, strataKind, codePartHint, occupancyHint, demolitionStructureHint, zoneFamily, newTypesAllowed }`.
  - Tests: an exhaustive `actual_use` coverage test against `lookups.use`; one fixture per row of Table A; the zone fallback for null use; RD + "Single family dwelling" → `sfd` (use beats zone).
- **Option filtering.**
  - Add `allowedWork(permit, state, buildingType): WorkType[]` and `allowedBuildingTypes(permit, work, zoneFamily)` next to it, with table-driven tests that mirror Tables C and D.
  - `questionControl` takes the option list from these functions for `building_type`, `work` and `demolition_structure`.
  - `compile` clears a `work` or `building_type` that is no longer allowed. The draft keeps it, as today.
- **Pre-fill semantics.**
  - Store suggestions in `draft.suggested` (not in `values`) and copy one into `values` only when the user confirms, or when confidence is high and the user has not touched the field. That keeps "the user said so" separate from "the map said so".
  - Add `values.parcel_overrides: QuestionField[]` for the review and the manifest.
- **Rules changes (R), in `questions.ts` unless noted:**
  - trade `work` → `trade_context` (C2, M1)
  - homeowner condition (C5)
  - `existing_building` gating of `built_pre_1990`, `demolish_existing` and `demolition_structure` (C6). This needs `existing_building` passed in as an answer (e.g. `ans.existing_building`), because the rules must not reach into the UI.
  - `SITE_WORK` gating (M12)
  - VCH and grease interceptor gating (M13)
  - MECH and EL scope multi-selects (M8, M10)
  - `mech` / sprinkler devices on SPR (M9)
  - gas question gating (m1)
  - new warnings: `work-conflicts-with-parcel`, `zone-mismatch`, `not-zoned-jurisdiction`
  - Contract changes go in `docs/RULES-CONTRACT.md` §10 and the acceptance tests.
- **Tests affected:** `tests/e2e/journeys.spec.ts` (13 references to the type and work radios), `review-fixes.spec.ts` (10), `a11y.spec.ts` (6), `screenshots.spec.ts` (2). Unit and acceptance tests that set `building_type` or `work` directly keep working if the rules adapter maps the trade context onto `work`.
- **Real-parcel acceptance tests to add:**
  - 2586 Nelson + EL: building pre-filled `sfd`; no BP work list; hazmat survey (built before 1990, existing building).
  - 7255 Arbutus + DEMO: info note; structure options limited.
  - 7255 Arbutus + EL: no pre-1990 question.
  - 201-475 13th + BP: no "new", "addition" or "pool"; no excavation or creek questions for interior work.
  - 1460 Esquimalt + EL owner: no homeowner question.
  - 1403 Marine + MECH: grease interceptor offered.

## 7. Method notes

- The evaluation matrix used `compile()` from `src/ui/state.ts`, loaded through Vite SSR from `/tmp`. The UI run used a build to `/tmp/audit/dist` with `vite preview` on port 4173. No file in the repository was changed except this report.
- The row counts in §4 come from `data/parcels.json`, snapshot 2026-12-06.
- Items marked "staff must confirm" (C5 duplex and strata homeowner permits, M12, M13 architect, M17 jurisdiction, m7) are policy questions. The engineer should implement them as staff-to-confirm flags, not as hard rules.

## Resolution (2026-12-07)

Implemented on branch `claude/project-thread-ctl2q3`. The pure derivation is
`src/rules/derive.ts` (Tables A–D and F); the records guidance module is
`src/rules/records.ts`; the UI pre-fill is `src/ui/prefill.ts`; the generated
summary is `src/ui/summary.ts`. Contract: RULES-CONTRACT.md §2.1, §2.2, §2.4,
§4.2, §8, §10, §16 items 16–20.

| Finding | Status | How |
|---|---|---|
| C1 | Fixed | Building type derived from BC Assessment use (Table A, all 62 uses mapped, unit-tested). High confidence is filled in and shown as "From District records" with a Change control; a different choice is noted and warning `building-differs-from-records` is flagged for staff. |
| C2 | Fixed | Trade permits ask "Where is the work?" (Table D), mapped onto `work` (existing building → `alteration_interior`, new building → `new`, service only → no work). |
| C3 | Fixed | BP work options filtered by the property (Table C); "My project isn’t listed" shows the rest and records the choice for staff (`work-conflicts-with-parcel`, flagged). |
| C4 | Fixed | No description on Project. Project details ends with a summary written from the answers (editable, can be regenerated) and optional notes. |
| C5 | Fixed | Homeowner question only under `homeownerAllowed`; a stale "yes" no longer removes the contractor. Duplex, coach house and bare-land strata flagged (`homeowner-permit-check`). |
| C6 | Fixed | `existing_building` derived from the record and shown on the property card with "Something is wrong"; pre-1990, hazmat and demolish questions are not asked on a vacant lot. |
| M1 | Fixed | The trade work question no longer depends on year built (Table D). |
| M2 | Fixed | New-construction building types filtered by zone family; others behind "Show other options", warning `zone-mismatch` (flagged). |
| M3 | Fixed | Impossible type × work pairs hidden and blocked (`work-type-mismatch`, stop). |
| M4 | Fixed | "Demolition only" is no longer offered on BP; "Apply for a demolition permit instead" switches the permit. |
| M5 | Fixed | Demolition structure pre-filled from the record; vacant lots list only structures that can be there. |
| M6 | Fixed | The new-home suite question is not asked on trade permits for existing buildings; EL asks about an existing suite from the record (confirm). |
| M7 | Fixed | `demolish_existing` suggested from the record ("Is that right?"). |
| M8 | Fixed | MECH asks a "What does the plumbing work include?" list; drainage and geothermal questions follow it. Without the list (old drafts) the old questions are asked. |
| M9 | Fixed | Quantity inputs follow the list and the building type; the sprinkler-device fee input is on SPR only. |
| M10 | Fixed | EL asks one list matching S46 J7 (EV charger asked once), plus service type and FSR. |
| M11 | Fixed | Electrical value required; "Not sure" asks for an estimate. |
| M12 | Fixed | `interior_only` question; only an explicit "yes" skips site questions (§16 #16). |
| M13 | Fixed (flagged) | Code part suggested from the record; the architect rows still apply to a strata unit and are flagged for staff (§16 #17). |
| M14 | Fixed | Roles filtered by permit and property (Table F); the current choice stays visible and is checked. |
| M15 | Fixed | "The contractor is: Me / Someone else" copies the applicant; FSR fields on EL. |
| M16 | Fixed | Who is applying and the homeowner question are on the contacts step. |
| M17 | Fixed | NOT ZONED parcels show a callout and the flagged `not-zoned-jurisdiction` warning. |
| m1 | Fixed | Gas work asked on BP, MECH, and EL with a heat pump or generator. |
| m2 | Fixed | Steps renamed "Permit and work" and "Project details". |
| m3 | Fixed | Property card says the form uses the record and offers "Something is wrong". |
| m4 | Fixed | Bare-land strata wording on the property card. |
| m5 | Fixed | Parking-stall strata lots show a callout asking for the unit address. |
| m6 | Fixed | Suite option reads "Add" or "Alter the existing" from the record. |
| m7 | No change | BP-ALL-003 already applies to EL only and is flagged; MECH and SPR do not ask for it (§16 #19). |
| m8 | Fixed | Review step and summary.html show where each pre-filled value came from (records, confirmed, changed); warnings show "Staff to confirm". |
| m9 | Fixed | Demolition structure mapped from the same table (`demolitionStructureFor`). |
| m10 | Fixed | Tenant hint shown only where a tenant can apply. |
| m11 | Deferred | BP-SFD-011 applies to any SFD scope, so the optional question stays (§16 #20). |

**Staff-policy decisions** (stricter reading kept, or asked with "Not sure"
and flagged): interior-only work (§16 #16), architect for a single strata unit
(#17), homeowner permits for duplex, coach house and bare-land strata (#18),
any record-differs or not-listed choice (flagged warnings in §8).

**Tests**: 1008 unit and acceptance tests (40 new acceptance, 63 new unit), 34
end-to-end tests (5 new). No acceptance test was changed; see
`tests/acceptance/CONTRACT-ISSUES.md`.
