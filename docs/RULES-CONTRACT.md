# Rules contract

Status: **implemented** (step 2). `src/rules/contract.ts` holds the types and
function signatures; the rules are in one module per permit area under
`src/rules/` (`common`, `sfd`, `small-works`, `demolition`, `mfc-ti`, `trades`,
`prerequisites`, `rp`, `fees`, `questions`), each emit naming its matrix row.
This document says exactly what each function must return. §16 records the
changes made when the acceptance-test issues were resolved
(`tests/acceptance/CONTRACT-ISSUES.md`).
A test writer writes tests from this document and `contract.ts` alone, without
the implementation. Where `contract.ts` and this document disagree, this
document wins and the code is a bug.

Source of the rules: `research/requirements-matrix.md` (rows with stable IDs,
retrieved and verified 2026-12-06), `research/form-fields.md` (applicant fields),
`research/parcel-data-report.md` and `scripts/build-parcels.py` (parcel data).

Contents

1. Functions
2. Inputs and common semantics (answer states, flags, merging, derived predicates)
3. Permits
4. Documents (catalogue of document ids)
5. Prerequisite approvals
6. Fees
7. Departments (routing)
8. Warnings
9. Next steps
10. Follow-up questions
11. Upload validation
12. Application package
13. **Row coverage table** (every matrix row → output)
14. Excluded rows
15. Notes for the test writer

---

## 1. Functions

| Function | Signature | Section |
|---|---|---|
| `evaluate` | `(parcel: Parcel \| null, answers: Answers) => Evaluation` | 2–10, 13 |
| `validateUpload` | `(file: FileLike \| null \| undefined, requirementId: DocumentId) => UploadValidation` | 11 |
| `hasPdfSignature` | `(head: Uint8Array) => boolean` | 11 |
| `checkCompleteness` | `(evaluation: Evaluation, uploads: UploadedFile[]) => CompletenessResult` | 11 |
| `buildPackage` | `(state: PackageState, options?: PackageOptions) => Promise<PackageResult>` | 12 |
| `outputsForRow`, `findDocument` | helpers, already implemented | 15 |

`evaluate` is pure and deterministic (deep-equal output for deep-equal input),
never throws for any `Answers` object (every field is optional), and never
mutates its arguments. Array order is stable but **unspecified**: tests must
not depend on order. An `id` appears at most once per array, except fee
`F-DR-5`, which appears once per utility service with `index` 0, 1, 2…

---

## 2. Inputs and common semantics

### 2.1 Parcel

`Parcel` is the decoded GIS row in trigger-vocabulary names (built by
`toRulesParcel` in `src/data/parcels.ts`). Facts about today's data that the
rules must cope with:

- `year_built` is null for about 36% of rows → ask `built_pre_1990` (§10).
- `heritage_status` is only ever `register` or `none` from GIS. `register`
  means the layer says Registered, Designated or Designated & HRA; Support and
  Nominated map to `none` (raw label kept in `heritage_status_raw`). The Lower
  Caulfeild HCA is not in the data (Q-HER-1) → ask `in_lower_caulfeild_hca`.
- `nesting_buffer`, `watercourse`, `dpa_codes`, `elevation_m` are always null
  (unknown) today. null `dpa_codes` means "unknown", not "none".
- `parcel` is `null` when no address was matched. Then parcel-derived
  predicates fall back to answers (§2.4) and warning `no-parcel` is emitted.

**What the record says** (`src/rules/derive.ts`, workflow audit Tables A–D,
F). `deriveFromParcel(P)` maps the BC Assessment `actual_use` (all 62 values
in the data; a unit test fails on an unmapped value) and, when the use is
null, the zone family to: a suggested `buildingType` with a confidence
(`high` / `medium` / `low` / `none`), what stands on the lot (`existing`:
`none` / `principal` / `outbuilding_only` / null = unknown), `strataKind`
(`bare_land` / `unit` / `commercial_unit`), a code-part hint, an occupancy
hint, a demolition-structure hint, the zone family and the building types the
zone normally allows for new construction. The rules read it as `D`, and
`existing := A.existing_building ?? D.existing` (§2.4). The form pre-fills
these values with a visible "From District records — Change" control; an
answer that differs from the record is flagged (`building-differs-from-records`,
§8).

### 2.2 Answer states

Every `Answers` property is optional; absent = **unanswered**.

For a `YesNoUnknown` field `f`, a trigger written `yes(f)` is evaluated as:

| `answers.f` | `yes(f)` | Effect on the contribution |
|---|---|---|
| `'yes'` | true | none |
| `'unknown'` | true (stricter reading) | `f` added to `unsureAnswers`; contribution flagged |
| `'no'` | false | – |
| absent | false | – |

`no(f)` is true only for `'no'`.

**Exemption fields** (marked `@exemption` in `contract.ts`:
`wildfire_covenant`, `soil_shown_on_bp_drawings`, `radio_exempt_wood_frame`)
work the other way: `exempt(f)` is true only for `'yes'`. When an item fires
because `f` is `'unknown'` or absent, `f` is added to `unsureAnswers` and the
contribution is flagged.

Numbers (`construction_value`, `storeys`, areas, counts): a comparison with an
absent number is false (`num > x` and `num <= x` are both false), unless the
row table says the number is an exemption input (then "absent" = not exempt,
flagged with that field in `unsureAnswers`).

Enums (`variance`, `rock_removal`, `geothermal`, `storm_outlet`,
`demolition_structure`, `energy_path`, `solar_type`): absent never matches any
value, except where the table says otherwise. `variance` absent is treated as
`'none'`.

`solar_hot_water`: when absent it is derived from `solar_type`
(`hot_water`/`both` → `'yes'`, `pv` → `'no'`).

**Scope multi-selects** (workflow audit M8, M10). When `A.el_scope` is a list
on an EL permit, the yes/no answers are derived from it before any rule runs
(and replace any stale value): `heat_pump_generator_ac_ev` = any of heat pump,
air conditioner, generator, EV charger; `ev_charger`; `el_new_or_relocated_service`
= main service or service relocation; `el_temporary_service`;
`is_heat_pump_only` = the list is exactly `[heat_pump]`. When `A.mech_scope` is
a list on a MECH permit: `drainage_work`, `hydronic_heating`,
`lawn_sprinkler_backflow`, `grease_interceptor` from the ticks; `geothermal` is
`'none'` unless geothermal is ticked; `storm_outlet` and `infiltration_system`
are dropped unless drainage is ticked. When the list is absent the yes/no
answers are read as given (and asked, §10), so older answers keep working.

`contractor_business_licence`: when absent it is read from
`contractor.business_licence`, both for the rules and for the question's
`answered` flag (§10).

**Malformed input** (code review C2, C4, C6). `evaluate` and `buildPackage`
first clean the answers (`src/rules/sanitize.ts`), because a stored draft may
be hand-edited or out of date:

- list fields keep only known values: `registered_professionals` ⊆
  `DISCIPLINES`, `occupancy_classes` ⊆ `OCCUPANCY_CLASSES`,
  `approvals_in_hand` ⊆ `PREREQUISITE_IDS`, duplicates removed; a non-list is
  absent;
- `owners` keeps only objects; `applicant`, `tenant`, `designer`,
  `contractor`, `site_contact` and `mech` are absent unless they are objects;
  `professionals` keeps only `DISCIPLINES` keys whose values are objects;
  `mech.utility_services_m` keeps only numbers ≥ 0;
- **a negative or non-finite number is absent** (so `construction_value: -5`
  is "not entered", never a negative fee);
- any other list or object value is absent.

`protected_trees_count: 0` (only possible before the form's `min: 1` check) is
read as 1 in the tree fees (`F-PRE-TREE`, `F-DEP-7`, `F-PRE-FS`): the permit
and the security are for at least one tree.

### 2.3 Traceability, flags and merging (`Traceable`)

Every output item except `QuestionItem` and `DepartmentItem` carries
`rowIds`, `staffToConfirm`, `questionIds`, `unsureAnswers`, `sourceRefs`.

An item is produced by one or more **contributions**. A contribution is one row
(or one branch of a row) in §13 whose trigger is true. Each contribution has:

- `rowId`;
- `flag` = true when §13 lists a flag for that row/branch (the "Staff" column:
  open Q-*, medium/low confidence, NEEDS-STAFF, or a stricter reading) **or**
  the contribution relied on an `'unknown'` answer / absent exemption input;
- `questionIds` = the Q-* ids in the "Staff" column for that branch;
- `unsureAnswers` = fields per §2.2.

When several contributions produce the same item id, the item is **merged**:

- `rowIds` = every contributing rowId (no duplicates), plus any **context
  rows** that §4/§13 say are appended (context rows never affect flags);
- `staffToConfirm` = **every** contribution is flagged (one firm contribution
  makes the item firm);
- `questionIds`, `unsureAnswers` = union over the flagged contributions when
  `staffToConfirm` is true; empty arrays when false;
- `sourceRefs` = union of the matrix "Source" citations of the rows (free text,
  non-empty for documents, prerequisites and fees; tests should only check
  non-emptiness).

Text fields (`name`, `why`, `message`, `text`, `prompt`) are free plain
language. Tests may check that they are non-empty strings, nothing more.

### 2.4 Derived predicates

Used throughout §3–§13. `A` = answers, `P` = parcel (may be null).

```
isBP        := A.permit == 'BP'
isDEMO      := A.permit == 'DEMO'
isEL        := A.permit == 'EL'
isMECH      := A.permit == 'MECH'
isSPR       := A.permit == 'SPR'
V           := A.construction_value (number) or null

SFDTYPE     := A.building_type in {sfd, duplex, coach_house}
S01TYPE     := A.building_type in {sfd, duplex, coach_house, accessory}      // buildings on the S01 form
MFC         := A.building_type in {multi_family, commercial, institutional, industrial}
RENO        := A.work in {addition, alteration_interior, alteration_exterior, alteration_both, repair,
                          tenant_improvement, secondary_suite}

SFD_NEW     := isBP && A.building_type in {sfd, duplex} && A.work == new
CH          := isBP && A.building_type == coach_house
SFD_ALT     := isBP && SFDTYPE && A.work in {addition, alteration_interior, alteration_exterior,
                                              alteration_both, repair, secondary_suite}
SS          := isBP && A.work == secondary_suite
ACC         := isBP && (A.building_type == accessory || A.work in {garage_carport, accessory_structure, deck})
RW          := isBP && A.work == retaining_wall
POOL        := isBP && A.work in {pool_new, pool_repair}
SOLAR       := isBP && A.work == solar
MFC_NEW_ADD := isBP && MFC && A.work in {new, addition}
MFC_TI      := isBP && MFC && A.work in {tenant_improvement, alteration_interior}
MFC_OTHER   := isBP && MFC && A.work in {alteration_exterior, alteration_both, repair}     // Q-MFC-7
D           := deriveFromParcel(P)                                                    // §2.1
existing    := A.existing_building ?? D.existing                                     // null = unknown
INTERIOR    := isBP && A.work in {alteration_interior, tenant_improvement, repair, secondary_suite}
SITE        := !INTERIOR || A.interior_only in {no, unknown}                         // workflow audit M12
homeowner   := homeownerAllowed ? yes(homeowner_doing_own_work) : false
homeownerAllowed := A.permit in {EL, MECH} && A.applicant_role == owner
                    && A.building_type in {sfd, duplex, coach_house} && D.strataKind != unit   // C5, EL-007 "own home"
TI          := isBP && A.work == tenant_improvement
MFC_FORM    := isBP && (MFC || A.work == tenant_improvement)                             // S32 is the form

demolition   := isDEMO || (isBP && (yes(demolish_existing) || A.work == demolition_only))
separateDemo := isDEMO

pre1990     := P != null && P.year_built != null ? P.year_built < 1990 : yes(built_pre_1990)

codePart    := A.code_part if it is 3 or 9;
               else 9 if A.building_type is absent or in {sfd, duplex, coach_house, accessory} (no flag);
               else 3, and 'code_part' is added to unsureAnswers (flagged) for every contribution that uses it.

wildfireDpa  := P ? P.wildfire_dpa  : yes(wildfire_dpa)
foreshoreDpa := P ? P.foreshore_dpa : yes(foreshore_dpa)
heritageReg  := P != null && P.heritage_status == register
lowerCaulfeild := (P != null && P.heritage_status == lower_caulfeild_hca) || yes(in_lower_caulfeild_hca)
dpa(code)    := P == null || P.dpa_codes == null ? 'unknown' : P.dpa_codes includes code
dwellingType := A.building_type in {sfd, duplex, coach_house, multi_family}
                || (A.building_type == commercial && A.new_dwelling_units > 0)
majorProject := V > 500000 || A.new_dwelling_units >= 20                                  // Q-FEE-6
contractorNamed := A.contractor?.name is a non-blank string
homeowner   := yes(homeowner_doing_own_work)
variance    := A.variance ?? 'none'
```

When a predicate that reads parcel data is **unknown** (e.g. `dpa(code) ==
'unknown'`), the row table says whether the row fires; when it fires on an
unknown parcel value it is always flagged (the Q id is given in §13).

Applicant walkthrough additions (§16 items 21–33):

```
INTERIOR     := isBP && A.work in {alteration_interior, tenant_improvement, repair, secondary_suite}
interiorOnly := A.interior_only ?? (isBP && A.work == alteration_interior ? 'yes' : undefined)
SITE         := !(INTERIOR && interiorOnly == 'yes')        // lot questions and lot rows
minorDemolition := DEMO of garage_carport | accessory | retaining_wall | other, on a lot
                   whose record year exists and whose record is not outbuilding_only:
                   pre1990 then reads A.built_pre_1990 (the record year is the house's)
homeWarrantyRoute := A.home_warranty_route ?? (A.residential_hpa_applies == yes ? 'covered'
                   : A.residential_hpa_applies == unknown ? 'unknown' : null)
```

Every branch may carry a `note` (plain reason). `Traceable.staffNotes` lists
the notes of the flagged contributions; it is present only when
`staffToConfirm` is true, so the contacts step and the documents step give
the same reason.

### 2.5 Several types of work on one building permit (applicant walkthrough C2)

`A.work` stays the primary work. `A.additional_works?: WorkType[]` lists other
work on the same building permit; only `combinableWork(A.work)` is kept
(`demolition_only`, `building_move`, `temporary_building` and
`tenant_improvement` stand alone; `new` takes small works only; other work
takes small works and building work; one alteration kind and one pool kind at
most). The question is asked when `isBP` and the list is not empty; the form
offers only work the property allows (`allowedWork`).

With additional work, `evaluate` evaluates the answers once per work
(`{...A, work: w, additional_works: undefined}`) and merges the results
(`src/rules/merge.ts`): permits, documents, prerequisites, warnings, next
steps and questions are united by id (traces merged per §2.3; a document's
`when` is the earliest of generated, application, beforeIssuance,
beforeInspection; a prerequisite's gate the earliest; a warning's severity the
strongest). Fees: `F-BP-1`/`F-BP-2` come from the first evaluation that is
not solar, `F-BP-R1` is dropped when `F-BP-1` is present, one damage deposit
(`F-DEP-1/2/3/4/8`, the largest) is kept, and other lines keep the largest
amount; the fee summary is recomputed. `construction_value` is the value of
all the work together.

---

## 3. Permits

`PermitItem.id` ∈ `BP | DEMO | EL | MECH | SPR | STREET_OCC | TSBC_GAS`.

- The **primary** permit is `A.permit` (role `primary`, issuer `district`).
  Nothing else is primary. If `A.permit` is absent, there is no primary permit
  and `permits` may still hold related/external items.
- **Related** District permits (role `related`), each emitted once, merged:

| id | Fires when (any) | Rows | Department |
|---|---|---|---|
| `DEMO` | `isBP && demolition` | DEMO-001, BP-SFD-031 | permits_inspections |
| `EL` | `SOLAR && A.solar_type in {pv, both}` | BP-SOL-002 | permits_inspections |
| `MECH` | `POOL` (BP-POOL-004); `SOLAR && yes(solar_hot_water) && yes(solar_plumbing_altered)` (BP-SOL-003); `isBP && A.work == new && A.building_type != accessory` (MECH-007); `isBP && yes(drainage_work)` (MECH-007); `isBP && yes(lawn_sprinkler_backflow)` (MECH-010) | BP-POOL-004, BP-SOL-003, MECH-007, MECH-010 | permits_inspections |
| `SPR` | `isBP && A.work == new && A.building_type in {sfd, duplex, coach_house, multi_family, commercial, institutional, industrial}` (coach_house flagged Q-FIRE-1) | SPR-001 always; BP-SFD-029 as well when `SFDTYPE` (both contributions carry Q-FIRE-1 for a coach house) | fire |
| `STREET_OCC` | `isBP && yes(street_occupancy)` | BP-ALL-018 | land_development |

  A related item is not emitted for the permit that is already primary (the
  primary item gets the extra rowIds instead).
- **External** pointer: `TSBC_GAS` (role `external`, issuer
  `technical_safety_bc`, department null, `url`
  `https://www.technicalsafetybc.ca/`) when `yes(gas_work)` for any permit.
  Rows: GAS-001. It is never a District permit and never has fees.
- Primary rowIds: BP → `BP-ALL-001`; DEMO → `DEMO-001`; EL → `EL-001`; MECH →
  `MECH-001`; SPR → `MECH-001`, `SPR-001`, `SPR-003`.

---

## 4. Documents

`DocumentItem.when` is `application` (must be uploaded in this form; checked by
`checkCompleteness`), `beforeIssuance` (may be uploaded now; required before the
permit is issued) or `beforeInspection` (due before an inspection, including the
final inspection; listed so the applicant knows).

`permit` is the permit the document belongs to: `BP` unless the table says
otherwise. Department is fixed per id.

| Document id | Name (hint) | When | Permit | Department | Produced by rows (§13) |
|---|---|---|---|---|---|
| `application-form` | Application form (S01 for SFD/duplex/coach house/accessory; S32 when `MFC_FORM`) | application | BP | permits_inspections | BP-ALL-001, BP-ALT-001, BP-SS-001, BP-POOL-001, BP-SOL-001, BP-MFC-001, BP-TI-001 |
| `title-search` | Land title search ≤ 30 days old with charges | application | BP (DEMO when separateDemo) | permits_inspections | BP-ALL-002, DEMO-004 |
| `owner-authorization` | Registered Owner's Authorization Letter (S33), all owners | application | primary permit | permits_inspections | BP-ALL-003 |
| `corporate-search` | Corporate search showing signing authority | application | primary permit | permits_inspections | BP-ALL-003 |
| `strata-agm-minutes` | AGM minutes naming strata council | application | primary permit | permits_inspections | BP-ALL-003 |
| `owner-acknowledgement-part3` | Owner's Acknowledgement for Part 3 Buildings (S34) | application | BP | permits_inspections | BP-ALL-004 |
| `planning-approvals` | Copies of Planning approvals (DP, EDP, FDP, WHDP, DVP) | application if every prerequisite in §13 row BP-ALL-008 is `obtained`, else beforeIssuance | BP | planning | BP-ALL-008 |
| `zoning-variance-summary` | Summary of Zoning Variances (S38) | application | BP | planning | BP-ALL-009 |
| `code-compliance-summary` | Building Code compliance summary | application | BP | permits_inspections | BP-ALL-010 |
| `other-authority-approvals` | Approvals under health/safety enactments | application | BP | permits_inspections | BP-ALL-011 |
| `private-system-approval` | Approval of private sewage/water/storm system | beforeIssuance | BP | land_development | BP-ALL-012 |
| `alternative-solution` | Alternative Solution application (S64) and report | application | BP | permits_inspections | BP-ALL-015 |
| `alternative-solution-completion` | Alternative Solution certification of compliance (S65) | beforeInspection | BP | permits_inspections | BP-ALL-029 |
| `home-warranty` | New home registration / HPA evidence | beforeIssuance | BP | permits_inspections | BP-ALL-016 |
| `hazmat-survey` | Hazardous materials survey | beforeIssuance | primary permit | permits_inspections | BP-ALL-019, BP-ALT-003, BP-SS-007, BP-TI-002, DEMO-011, EL-011 |
| `hazmat-clearance-letter` | Hazmat clearance letter (if asbestos or lead found) | beforeInspection | primary permit | permits_inspections | BP-ALL-019, BP-ALT-003 |
| `hazmat-commitment-letter` | Confirmation of Commitment – Hazardous Materials (S35) | application | BP | permits_inspections | BP-ALL-028 |
| `construction-fire-safety-plan` | Construction Fire Safety Plan | application | BP (DEMO when separateDemo) | fire | BP-ALL-026 |
| `housing-form-new` | Housing Form – new SFD/duplex/suite/coach house (S36) | application | BP | planning | BP-SFD-001, BP-CH-001, BP-SS-002 |
| `site-survey` | Topographic / site survey by a BC land surveyor | application | BP (DEMO when separateDemo) | permits_inspections | BP-SFD-002, BP-ALT-002, BP-ACC-003, DEMO-005, BP-MFC-022 |
| `site-plan` | Site plan | application | BP | permits_inspections | BP-SFD-003, BP-ALT-002, BP-RW-003, BP-MFC-023 |
| `floor-roof-plans` | Floor and roof plans | application | BP | permits_inspections | BP-SFD-004 |
| `elevations` | Elevations | application | BP | permits_inspections | BP-SFD-005 |
| `cross-sections` | Cross sections | application | BP | permits_inspections | BP-SFD-006 |
| `structural-drawings` | Structural drawings sealed by a P.Eng | application | BP | permits_inspections | BP-SFD-007 |
| `site-class-letter` | Geotechnical letter confirming Site Class | application | BP | permits_inspections | BP-SFD-010 |
| `step-code` | Energy Step Code documents | application | BP | permits_inspections | BP-SFD-014, BP-SS-004, BP-ALT-007 |
| `passive-house` | Passive House documents | application | BP | permits_inspections | BP-SFD-015 |
| `swmp` | Stormwater Management Plan | application | BP | land_development | BP-SFD-017, BP-MFC-026 |
| `stormwater-pump-covenant` | Pumped stormwater: s.219 covenant, alarm, backup power | beforeIssuance | BP | land_development | BP-SFD-018 |
| `infiltration-design` | Infiltration system design + geotechnical report | application | BP (MECH when isMECH) | land_development | BP-SFD-019, MECH-008 |
| `stormwater-as-built` | Stormwater as-builts, Schedule C-B, O&M manual | beforeInspection | BP | land_development | BP-SFD-020 |
| `esc-plan` | Erosion and Sediment Control plan + ESC Supervisor commitment | application | BP (DEMO when separateDemo) | land_development | BP-SFD-021, DEMO-006, BP-MFC-027 |
| `tmp` | Traffic Management Plan | application | BP | land_development | BP-SFD-022, BP-ALT-008, BP-MFC-028 |
| `driveway-plan` | Driveway plan and profile | application | BP | land_development | BP-SFD-023 |
| `boulevard-plans` | Boulevard landscape and grading plans | application | BP | land_development | BP-SFD-024 |
| `site-servicing-plan` | Site Servicing Plan | application | BP | land_development | BP-SFD-025 |
| `landscape-plan` | Site Landscaping Plan + Commitment Letter | application | BP | planning | BP-SFD-026 |
| `landscape-estimate` | Landscape cost estimate (sets landscape security) | application | BP | planning | BP-SFD-027 |
| `schedules-c` | Schedules C-A / C-B | beforeInspection | BP | permits_inspections | BP-SFD-035 |
| `schedule-a` | Schedule A (owner + coordinating RP) | application | BP | permits_inspections | see §4.2 |
| `rp:<discipline>` | Sealed drawings, Schedule B (Schedule L for landscaping) and DWV Declaration of Insurance – one per discipline | application | BP (SPR when isSPR) | permits_inspections | see §4.2 |
| `pool-rp-opinion` | RP opinion that the pool will not leak or fail | application | BP | permits_inspections | BP-POOL-002 |
| `solar-drawings` | Solar roof plan, elevations, details, structural drawings | application | BP | permits_inspections | BP-SOL-004 |
| `solar-electrical-drawings` | Solar PV electrical drawings | application | BP | permits_inspections | BP-SOL-002 |
| `solar-plumbing-drawings` | Solar hot water plumbing drawings | application | BP | permits_inspections | BP-SOL-003 |
| `demolition-application-form` | Demolition Permit Application (S02) | application | DEMO | permits_inspections | DEMO-001 |
| `housing-form-demolition` | Housing Form – SFD & duplex demolition (S03) | application | DEMO | planning | DEMO-003 |
| `housing-form-mf-demolition` | Housing Form – multi-family demolition (S37) | application | DEMO | planning | DEMO-016 |
| `demolition-scope-of-work` | Scope of Work – Separate Demolition Permits (S45) | application | DEMO | permits_inspections | DEMO-007 |
| `housing-form-mf` | Housing Form – new multi-family (S04) | application | BP | planning | BP-MFC-002 |
| `site-disclosure-statement` | Site Disclosure Statement (contaminated soils) | application | BP | environment | BP-MFC-004 |
| `cp-application` | CP Program BP application (S61) | application | BP | permits_inspections | BP-MFC-008 |
| `cp-checklist-items` | CP checklist items (CP-1, CP-3, directory, DP letters…) | application | BP | permits_inspections | BP-MFC-043 |
| `radio-amplification-loi` | Radio amplification Letter of Intent | application | BP | fire | BP-MFC-009 |
| `fire-department-site-plan` | Fire Department site plan sheet | application | BP | fire | BP-MFC-010 |
| `strata-approval-letter` | Strata approval letter | application | BP | permits_inspections | BP-MFC-019 |
| `awning-encroachment` | Awning: engineer's letter + encroachment agreement | application | BP | land_development | BP-MFC-020 |
| `mfc-drawing-sets` | Drawing sets (max 24"×36", correctly addressed) | application | BP | permits_inspections | BP-MFC-021, BP-MFC-003 |
| `landscape-grading-plan` | Landscape and Grading Plan (BCSLA) | application | BP | planning | BP-MFC-025 |
| `civil-offsite-drawings` | Civil offsite service drawings | application | BP | land_development | BP-MFC-029 |
| `excavation-shoring-drawings` | Excavation, shoring and piling drawings | application | BP | permits_inspections | BP-MFC-030 |
| `underpinning-crane-legal-documents` | Legal documents for underpinning / tower crane | application | BP | land_development | BP-MFC-030 |
| `flood-hazard-report` | Flood Hazard Assessment Report | application | BP | permits_inspections | BP-MFC-031 |
| `code-zoning-summary-sheet` | Building Code and Zoning Summary Sheet (S67) | application | BP | permits_inspections | BP-MFC-032, BP-ALL-010 |
| `code-report` | Code Report | application | BP | permits_inspections | BP-MFC-033 |
| `part3-energy-forms` | Part 3 energy forms (S41, S42) | application | BP | permits_inspections | BP-MFC-034 |
| `lces-verification` | Low Carbon Energy System verification | application | BP | permits_inspections | BP-MFC-035 |
| `geotechnical-report` | Geotechnical report (subsurface investigation) | application | BP | permits_inspections | BP-MFC-036, BP-MFC-003 |
| `dp-compliance-letter` | DP Compliance Letter from the Architect | application | BP | planning | BP-MFC-037 |
| `vch-approval` | Vancouver Coastal Health permit letter and stamped plans | application | BP | permits_inspections | BP-MFC-038 |
| `grease-interceptor-letter` | Metro Vancouver grease interceptor letter | application | BP | permits_inspections | BP-MFC-039 |
| `dcc-form` | Development Cost Charges form + floor plans | application | BP | land_development | BP-MFC-040 |
| `wall-assemblies-stc` | Wall assemblies and STC ratings | application | BP | permits_inspections | BP-MFC-041 |
| `traffic-control-signage-plan` | Traffic control signage plan and site signage | beforeIssuance | BP | land_development | BP-MFC-042 |
| `works-services-agreement` | Works and Services Agreement | beforeIssuance | BP | land_development | BP-MFC-045 |
| `tree-management-plan` | Tree Management Plan, arborist report, arborist commitment | application | BP | environment | BP-MFC-046 |
| `arborist-report` | Arborist report (ISA-certified) for the tree cutting permit: `(isBP \|\| isDEMO) && !MFC && yes(protected_trees_to_cut)` (§16 item 37) | beforeIssuance | BP (DEMO when isDEMO) | environment | BP-ALL-024 |
| `bc-building-code-checklist` | BC Building Code Checklist (EGBC/AIBC) | application | BP | permits_inspections | BP-MFC-047 |
| `part9-step-code-dvr` | Part 9 Step Code Design Verification Report | application | BP | permits_inspections | BP-MFC-048 |
| `ti-drawings` | TI / interior alteration drawings | application | BP | permits_inspections | BP-TI-007, BP-MFC-003 |
| `ti-code-summary-sheet` | Building Code Classification Summary Sheet – TI (S68) | application | BP | permits_inspections | BP-TI-009, BP-ALL-010 |
| `building-move-package` | Building move: RP certification, services, route approval | beforeIssuance | BP | permits_inspections | BP-OTH-001 |
| `temporary-building-package` | Temporary building plans, statement of use, compliance report | application | BP | permits_inspections | BP-OTH-002 |
| `electrical-application-form` | Electrical Permit Application (S46) | application | EL | permits_inspections | EL-001 |
| `electrical-declaration` | Electrical contractor authorization and declaration | application | EL | permits_inspections | EL-003 |
| `electrical-site-plan` | Site plan showing equipment location | application | EL | permits_inspections | EL-004 |
| `load-calculation` | Load Calculation Form (S47 or S48) | application | EL | permits_inspections | EL-005, BP-SS-005 |
| `mechanical-application-form` | Mechanical Permit Application (S51) | application | MECH (SPR when isSPR) | permits_inspections | MECH-001 |
| `mechanical-schematics` | Schematic drawings (commercial / multi-family) | application | MECH (SPR when isSPR) | permits_inspections | MECH-002 |
| `mechanical-letter-of-assurance` | Letter of assurance (Part 3) | application | MECH (SPR when isSPR) | permits_inspections | MECH-003 |
| `hydronic-design` | Boiler layout, heat loss calc, Certificate of Design, Project Reference Sheet | application | MECH | permits_inspections | MECH-004 |
| `homeowner-competency` | Homeowner proof of competency | application | MECH | permits_inspections | MECH-006 |
| `geothermal-schedules` | Geothermal P.Eng Schedules B and C + insurance | application | MECH (BP when the project has no MECH permit item) | permits_inspections | MECH-011 |
| `ocean-geothermal-approval` | Environmental Coordinator approval (ocean geothermal) | application | MECH (BP when the project has no MECH permit item) | environment | MECH-011 |
| `dry-well-design` | Dry well approval and engineered design | application | BP (MECH when isMECH) | land_development | MECH-013 |
| `sprinkler-drawings` | Sprinkler drawings | application | SPR | fire | SPR-003 |

"BP (DEMO when separateDemo)" means the document's `permit` is `DEMO` when
`separateDemo`, else `BP`. "primary permit" means `A.permit`.

### 4.1 The application form

`application-form` is emitted when `isBP && A.work != demolition_only`.
Contributions: BP-ALL-001 always; BP-ALT-001 if `SFD_ALT`; BP-SS-001
if `SS`; BP-POOL-001 if `POOL`; BP-SOL-001 if `SOLAR`; BP-MFC-001 if `MFC_FORM`;
BP-TI-001 if `TI`. Its `name` is the District form it replaces: "Building
Permit Application Form – Single Family & Duplex" (S01), or "… – Commercial &
Multi-Family" (S32) when `MFC_FORM`.

**Generated forms (applicant walkthrough C1).** The online form is the
application. `application-form`, `demolition-application-form`,
`electrical-application-form` and `mechanical-application-form` have
`when: 'generated'`: they are written from the answers into the package
(`forms/S01-building-permit-application.html`, `forms/S32-…`, `forms/S02-…`,
`forms/S46-…`, `forms/S51-…`, §12) and are never uploads, so
`checkCompleteness` never lists them as missing. Every contribution is
flagged with the note "District staff may still ask you to sign a paper copy
of the form", because the District has not confirmed it accepts the generated
form in place of its paper one.

### 4.2 Registered Professional documents (`rp:<discipline>`, `schedule-a`)

The set `RP` of disciplines is the union of:

| Discipline | Added when | Row (contribution) | Staff |
|---|---|---|---|
| each `d` in `A.registered_professionals` | `isBP` | BP-SFD-011 if not `MFC_FORM`; BP-MFC-007 if `MFC_FORM`; plus BP-TI-010 if `MFC_TI`, BP-ACC-005 if `ACC`, BP-POOL-005 if `POOL` | – |
| structural | `BP-SFD-007` fires | BP-SFD-007 | – |
| structural | `BP-SFD-008` fires | BP-SFD-008 | – |
| structural | `BP-ALT-004` fires | BP-ALT-004 | – |
| structural | `BP-ALT-005` fires | BP-ALT-005 | – |
| structural | `BP-RW-002` fires | BP-RW-002 | – |
| structural | `SOLAR` | BP-SOL-004 | – |
| geotechnical | `BP-SFD-009` fires | BP-SFD-009 | – |
| building_envelope | `BP-SFD-012`, `BP-ALT-006` or `BP-SFD-013` fires | that row | as that row |
| civil_stormwater | `BP-SFD-017` fires | BP-SFD-017 | as that row |
| architectural, structural, mechanical, plumbing, fire_suppression, electrical, geotechnical, landscaping | `MFC_NEW_ADD && codePart == 3` | BP-MFC-024 | flagged if codePart came from the default (§2.4) |
| architectural | `isBP && MFC && (codePart == 3 \|\| yes(common_egress_firewalls))`, and for one unit (`D.strataKind == unit && A.work in {alteration_interior, repair}`) not when `no(unit_affects_fire_separations)` | BP-MFC-006 | one unit: flagged unless `yes(unit_affects_fire_separations)`; `unknown` adds it to `unsureAnswers` (§16 #17, #35) |
| architectural | `MFC_TI && (codePart == 3 \|\| yes(common_egress_firewalls))`, one-unit gate as BP-MFC-006 | BP-TI-008 | as BP-MFC-006 |
| fire_suppression | `isSPR && (yes(new_sprinkler_system) \|\| A.sprinkler_heads_new_or_relocated > 20)` | SPR-002 | – |

Each discipline in `RP` yields one `rp:<discipline>` document (merged per §2.3).
Context rows appended to every `rp:*` item: `BP-SFD-011` when not `MFC_FORM`,
`BP-MFC-007` when `MFC_FORM` (the insurance declaration). `permit` is `SPR` for
the SPR-002 contribution when `isSPR`, else `BP`.

`schedule-a` is emitted when `isBP` and at least one `rp:*` document exists,
except when `SOLAR` and fewer than two `rp:*` documents exist (S43: Schedule A
only with two or more Schedule B). Contributions: BP-SFD-008 if it fired;
BP-RW-002 if it fired; BP-MFC-003 if `MFC && codePart == 3`; BP-SOL-004 if
`SOLAR`. If none of these fired, the single contribution is BP-SFD-011 (or
BP-MFC-007 when `MFC_FORM`), **flagged** (no Q id): BCBC requires Schedule A
with any letters of assurance, but no matrix row says so directly.

`schedules-c` (beforeInspection) is emitted when `isBP`, at least one `rp:*`
document exists and `codePart == 9`. Contribution BP-SFD-035. (The matrix
"Applies to" for BP-SFD-035 is "Part 9 BP": a sprinkler-only application with
`rp:fire_suppression` gets no Schedules C; see §16 item 13.)

---

## 5. Prerequisite approvals

A prerequisite is emitted when its trigger is true. `status` is `obtained` when
`A.approvals_in_hand` includes its id, else `required`. Fees for prerequisites
are in §6.4. `BP-ALL-007` is appended as a context row to every Development
Permit prerequisite (PRE-WF, PRE-FS, PRE-ENV, PRE-CH, PRE-DUP, PRE-FC,
PRE-HER-LC, PRE-UL).

| Id | Fires when (§2.4 notation) | Gate | Blocks | Department | Staff |
|---|---|---|---|---|---|
| `PRE-WF` | `isBP && wildfireDpa && A.work == new && dwellingType && !exempt(wildfire_covenant)` | beforeIssuance | BP | planning | **always flagged** Q-DP-2 (current NE1 scope; Bylaw 5375). Covenant 'unknown'/absent adds Q-DP-9 and `wildfire_covenant` to unsureAnswers. Parcel null + `wildfire_dpa` 'unknown' adds that field. |
| `PRE-FS` | `isBP && foreshoreDpa && (dwell \|\| struct \|\| land)` where `d15 := yes(within_15m_natural_boundary_ocean)`; `dwell := dwellingType && (A.work == new \|\| A.work == addition \|\| (A.work in {alteration_exterior, alteration_both, repair} && d15))`; `struct := d15 && (A.work in {pool_new, pool_repair, garage_carport, accessory_structure, deck, retaining_wall, building_move, temporary_building} \|\| (!dwellingType && A.work in {new, addition, alteration_exterior, alteration_both}))`; `land := d15 && (yes(excavation) \|\| yes(protected_trees_to_cut) \|\| yes(driveway_change) \|\| yes(soil_removal_or_deposit))` | beforeIssuance | BP | planning | `dwell` via addition without `d15`: flagged Q-DP-7. `dwell` via exterior alteration/repair: flagged Q-DP-7. Other branches firm. |
| `PRE-ENV` | `(isBP \|\| isDEMO) && A.work != alteration_interior && (yes(within_15m_top_of_bank) \|\| (yes(creek_on_site) && !no(within_15m_top_of_bank))) && dpa('NE13') != false` | `beforeApplication` when isDEMO (DEMO-014), else beforeIssuance | primary permit (plus DEMO when `isBP && demolition`) | environment | `dpa('NE13') == 'unknown'` (always today): flagged Q-DP-8. Fired by `creek_on_site` with `within_15m_top_of_bank` absent: flagged, `within_15m_top_of_bank` in unsureAnswers. |
| `PRE-CREEK` | `(isBP \|\| isDEMO) && yes(creek_on_site) && !no(within_15m_top_of_bank)` | beforeWork | none (`blocks: []`) | land_development | always flagged Q-DP-5 |
| `PRE-CH` | `CH && ((A.work == new && !(A.storeys == 1 && no(has_basement) && variance == none)) \|\| A.work in {addition, alteration_exterior, alteration_both})` | beforeApplication | BP | planning | New with `A.storeys` absent: flagged, `storeys` in unsureAnswers; `storeys == 1` with `has_basement` not 'no': flagged, `has_basement` in unsureAnswers unless it is 'yes' (then firm). Addition/exterior alteration: flagged (exemption for small changes; no Q). |
| `PRE-DUP` | `isBP && A.building_type == duplex && A.work == new && dpa('BF-B11') != false` | beforeIssuance | BP | planning | `dpa` unknown: flagged Q-DP-8 |
| `PRE-FC` | `isBP && A.building_type not in {sfd, coach_house, accessory} && fc && A.work in {new, addition, alteration_exterior, alteration_both}` where `fc := P?.dpa_codes != null ? P.dpa_codes ∩ FC_CODES ≠ ∅ : yes(form_character_dpa)` | beforeIssuance | BP | planning | `fc` from the answer: flagged Q-DP-8. Work addition/exterior alteration: flagged (small-change exemption; no Q). |
| `PRE-HER-REG` | `heritageReg && (demolition \|\| (isBP && A.work in {new, addition, alteration_exterior, alteration_both, building_move}))` | beforeIssuance | DEMO for the demolition branch; BP for the other | planning | demolition branch firm (rows PRE-HER-REG, DEMO-010); BP branch flagged Q-HER-1 (row PRE-HER-REG) |
| `PRE-HER-LC` | `isBP && lowerCaulfeild && A.work in {new, addition, alteration_exterior, alteration_both, garage_carport, accessory_structure, deck, retaining_wall, pool_new, building_move}` | beforeIssuance | BP | planning | from `in_lower_caulfeild_hca` (not GIS): flagged Q-HER-1. Addition: flagged (< 10% exemption; no Q). |
| `PRE-DVP` | `isBP && variance == dvp` | beforeIssuance | BP | planning | – |
| `PRE-BOV` | `isBP && variance == bov` | beforeIssuance | BP | planning | flagged (medium; no Q) |
| `PRE-TREE` | `(isBP \|\| isDEMO) && yes(protected_trees_to_cut)` **and neither PRE-ENV nor PRE-FS is emitted** (inside a WPA/FPA the EDP/FDP is the tree permit; then `BP-ALL-024` is appended to PRE-ENV/PRE-FS as a context row) | beforeWork | none | environment | – (rows PRE-TREE, BP-ALL-024) |
| `PRE-SOIL` | `isBP && yes(soil_removal_or_deposit) && !exempt(soil_shown_on_bp_drawings) && !(A.soil_max_depth_m <= 1.2)` | beforeWork | none | planning | `soil_max_depth_m` absent: flagged, in unsureAnswers. `soil_shown_on_bp_drawings` not 'yes'/'no': flagged per §2.2. |
| `PRE-UL` | `isBP && P?.dpa_codes ∩ {UL8, UL9, CV1, CV2, CV3, CV4, NE5} ≠ ∅` (never fires while `dpa_codes` is null) | beforeIssuance | BP | planning | – |

`FC_CODES` = `BF-B4, BF-B5, BF-B7, BF-B8, BF-B9, BF-B10, BF-B12, BF-B13,
BF-B14, BF-B15, BF-C3, BF-C5, BF-C8, BF-C9, BF-C10, BF-D1, BF-D4,
MARINE-DRIVE-LAP, HORSESHOE-BAY-LAP` (the last two are engineer-assigned
codes; the matrix names the areas but gives no code).

Not coded from the PRE rows: subdivision and land-alteration-only branches of
PRE-WF, PRE-FS (item 1), PRE-HER-LC and PRE-UL/NE6 (the form does not handle
subdivisions); PRE-NEST becomes a warning (§8). **PRE-ROCK is not a
prerequisite**: the matrix says the Blasting / Rock-breaking Permit needs an
issued BP and is shown as a next step, so it becomes next step
`rock-removal-permit` (§9), with fee `F-PRE-ROCK` (§6.4), deposit `F-DEP-9`
(§6.2) and warnings `rock-removal-limits` and `rock-volume-cap` (§8).

---

## 6. Fees

All amounts are estimates (`estimate: true`) in dollars, rounded to cents
(`Math.round(x * 100) / 100`, applied to the absolute value, sign kept).
`feeSummary.label` and every place the UI shows fees use exactly:

> Estimate only, based on Fees and Charges Bylaw 5383 (2026 schedule); final fees set by District staff.

(`FEE_ESTIMATE_LABEL` in `contract.ts`). Notation: `ceilK(x) = ceil(max(0, x) / 1000)`,
`ceilH(x) = ceil(max(0, x) / 100)`. `V` as §2.4. When an input is missing,
`amount` is null and `reason` says which input (e.g. "Construction value not
entered"); `reason` is null whenever `amount` is a number. `inputs` records
every input used (null when missing).

Every fee line's `rowIds` starts with its matrix fee row (`F-LD-1:*` lines →
`F-LD-1`, `F-PRE-x` → `PRE-x`) followed by the requirement rows listed below.
The fee row is the line's only **contribution** and carries the flag in the
line's "Staff" cell; the requirement rows that follow are **context** rows
(§2.3) and never change the line's flags.

### 6.1 Building permit

`F(V)` (F-BP-1), V a number ≥ 0:

| V | F(V) |
|---|---|
| V < 5,001 | 150 |
| 5,001 ≤ V < 250,001 | 150 + 14.70 × ceilK(V − 5,001) |
| 250,001 ≤ V < 500,001 | 3,751.50 + 14.00 × ceilK(V − 250,001) |
| 500,001 ≤ V < 750,001 | 7,251.50 + 12.75 × ceilK(V − 500,001) |
| V ≥ 750,001 | 10,439 + 11.60 × ceilK(V − 750,001) |

Examples: F(5,000) = 150; F(6,000) = 164.70; F(250,000) = 3,751.50;
F(300,000) = 4,451.50; F(1,000,000) = 13,339.00.

| Line | Emitted when | Amount | Kind / payable | Rows | Staff |
|---|---|---|---|---|---|
| `F-BP-1` | `isBP && A.work not in {solar, demolition_only}` | F(V) | fee / issuance | F-BP-1, BP-ALL-005 | – |
| `F-BP-R1` | `SOLAR` | 150 (solar-only minimum) | fee / issuance | F-BP-R1, BP-SOL-001 | Q-SOL-1 |
| `F-BP-2` | `isBP && A.work != demolition_only` | max(150, 0.5 × Fb), Fb = F(V), or 150 when `SOLAR`; null when Fb is null | fee / application | F-BP-2, BP-ALL-001 | Q-FEE-1 (credited at issuance?) |
| `F-BP-R2` | `isBP && A.building_type == multi_family && A.work == repair && yes(water_penetration_repair)` | −0.9 × F(V) | reduction / issuance | F-BP-R2 | Q-FEE-3 |
| `F-BP-R3` | `isBP` and at least one `rp:*` document, and not `A.energy_path == passive_house` | null; reason "Applies only if a Registered Professional certifies Code compliance; not deducted in this estimate"; `inputs.rate = 0.05`, `inputs.max` = 10,000 if `cp-application` is emitted, else 500 if `codePart == 3`, else 250 | reduction / issuance | F-BP-R3, BP-MFC-016 (when codePart 3), BP-MFC-008 (when CP) | Q-FEE-2 |
| `F-BP-R4` | `isBP && A.energy_path == passive_house` | null; reason "Requires a Passive House certifier's design-stage letter"; `inputs.rate = 0.10` | reduction / issuance | F-BP-R4, BP-SFD-015 | – |
| `F-LD-1:TMP` | `isBP` and `tmp` document emitted | majorProject ? 1,130 : 565 | fee / application | F-LD-1, BP-SFD-022 | Q-FEE-6 |
| `F-LD-1:ESC` | `isBP` and `esc-plan` emitted (not on a separate DEMO: F-LD-1 is collected at BP application) | majorProject ? 1,130 : 565 | fee / application | F-LD-1, BP-SFD-021 | Q-FEE-6, Q-FEE-7 |
| `F-LD-1:SWMP` | `isBP` and `swmp` emitted | A.building_type in {sfd, duplex} ? 565 : 1,130 | fee / application | F-LD-1, BP-SFD-017 | – |
| `F-LD-1:WS` | `isBP` and `works-services-agreement` emitted | null; reason "Depends on the utility security amount" | fee / application | F-LD-1, BP-MFC-045 | flagged (no Q) |
| `F-MISC-1` | `alternative-solution` emitted | 585 | fee / application | F-MISC-1, BP-ALL-015 | – |
| `F-MISC-5` | `A.permit` is set | 96 | fee / application | F-MISC-5 | Q-FEE-8 |
| `F-FIRE` | `isBP && MFC && A.work != demolition_only` | max(150, 0.0011 × V) | fee / issuance | F-FIRE, BP-MFC-013 | – |

`majorProject` uses V and `new_dwelling_units` (§2.4); with both absent it is false.

### 6.2 Deposits (kind `deposit`, payable `issuance`)

At most one of F-DEP-1, -2, -3, -4, -8 per evaluation, chosen by the first
matching rule, when `isBP && A.work != demolition_only`:

| # | Condition | Line | Amount | Extra rows | Staff |
|---|---|---|---|---|---|
| 1 | `A.work == temporary_building` | `F-DEP-8` | 0.10 × V | BP-OTH-002 | – |
| 2 | `A.work == tenant_improvement` | `F-DEP-4` | min(1,000, max(500, 0.0075 V)) | BP-TI-003 | – |
| 3 | `MFC && A.work in {new, addition}` | `F-DEP-1` | min(20,000, max(5,000, 0.0075 V)) | BP-MFC-012 | – |
| 4 | `MFC` (other work) | `F-DEP-2` | min(20,000, max(2,500, 0.0075 V)) | – | multi_family: Q-FEE-4; others firm |
| 5 | `A.building_type == accessory \|\| A.work == accessory_structure` | `F-DEP-3` | min(2,500, max(500, 0.0075 V)) | BP-ACC-004 | – |
| 6 | `A.work in {garage_carport, deck, retaining_wall, solar, power_pole, building_move}` | `F-DEP-2` | as #4 | BP-ACC-004 (garage_carport, deck), BP-RW-005 (retaining_wall) | Q-FEE-4 |
| 7 | `SFDTYPE` (any other work) | `F-DEP-2` | as #4 | BP-SFD-030; BP-CH-006 if CH; BP-POOL-007 if POOL | – |
| 8 | otherwise | `F-DEP-2` | as #4 | – | flagged (building type not given; no Q) |

Every one of these lines also carries `BP-ALL-017`. Amount null when V is null.

Other deposits:

| Line | Emitted when | Amount | Rows | Staff |
|---|---|---|---|---|
| `F-DEP-5` | `separateDemo` | 25,000 | F-DEP-5, DEMO-008, BP-ALL-017 | – |
| `F-DEP-6` | `landscape-estimate` emitted | null; reason "Equal to the landscape cost estimate" | F-DEP-6, BP-SFD-027 | as BP-SFD-027 |
| `F-DEP-7` | `PRE-TREE` emitted | min(10,000, 1,000 × n), n = `A.protected_trees_count`; null if absent | F-DEP-7, PRE-TREE | – |
| `F-DEP-9` | `PRE-SOIL` or next step `rock-removal-permit` emitted (one line) | 10,000 | F-DEP-9 + PRE-SOIL / PRE-ROCK | – |
| `F-DEP-10` | `isBP && yes(driveway_change)` | 5,000 | F-DEP-10 | flagged (no matrix requirement row; no Q) |

### 6.3 Demolition, electrical, plumbing, sprinkler (payable `application`)

| Line | Emitted when | Amount | Rows | Staff |
|---|---|---|---|---|
| `F-DEMO-1` | a `DEMO` permit item exists and `A.demolition_structure in {accessory, garage_carport}` | 150 | F-DEMO-1, DEMO-008 | – |
| `F-DEMO-2` | a `DEMO` permit item exists and not F-DEMO-1 | 2,015 | F-DEMO-2, DEMO-008 | `demolition_structure` absent: flagged, in unsureAnswers |
| `F-EL-1` | `isEL` | E(v) below; v = `A.electrical_value` if set, else 0.04 × V, else null (`inputs.v`, `inputs.defaulted`) | F-EL-1, F-EL-2, EL-006 | – |
| `F-EL-3` | `isEL && yes(el_temporary_service)` | 150 | F-EL-3 | – |
| `F-PL-1` | `isMECH && 1 ≤ mech.fixtures ≤ 4`; also emitted with amount null (reason "Enter plumbing quantities") when `isMECH` and no other MECH line is emitted | 150 | F-PL-1, MECH-001 | – |
| `F-PL-2` | `isMECH && mech.fixtures > 4` | 150 + 31 × (fixtures − 4) | F-PL-2, MECH-001 | Q-FEE-9 |
| `F-PL-3` | `isMECH && mech.repipe_units ≥ 1` | 150 + 31 × units | F-PL-3 | – |
| `F-PL-4` | `isMECH && mech.pool_hot_tub` | 150 | F-PL-4, BP-POOL-004 | – |
| `F-DR-1` | `isMECH && mech.drain_tile && A.building_type in {sfd, duplex}` | 150 | F-DR-1, MECH-007 | – |
| `F-DR-2` | `isMECH && mech.roof_drainage && A.building_type in {sfd, duplex}` | 94 | F-DR-2, MECH-007 | – |
| `F-DR-3` | `isMECH && A.building_type not in {sfd, duplex} && mech.drain_tile_m > 0` | 150 + 31 × ceil(m / 30) | F-DR-3, MECH-007 | – |
| `F-DR-4` | `isMECH && A.building_type not in {sfd, duplex} && mech.rainwater_leaders > 0` | 150 + 31 × n | F-DR-4, MECH-007 | – |
| `F-DR-5` | `isMECH`, once per entry `m` of `mech.utility_services_m` (`index` = position) | 150 + 31 × ceil(max(0, m − 30) / 30) | F-DR-5, MECH-007 | – |
| `F-HW-1` | `isMECH && mech.hot_water_input_kbtu > 0` | 150 + 3.65 × ceil(kbtu) | F-HW-1, MECH-004 | – |
| `F-SP-1` | `isSPR` | 150 + 3.65 × `A.sprinkler_heads_new_or_relocated`; null if absent | F-SP-1, SPR-001 | – |
| `F-SP-2` | `isSPR && mech.sprinkler_devices > 0` | 30 × n | F-SP-2 | – |

E(v) (F-EL-1): v < 1,001 → 150; v < 10,001 → 150 + 8.50 × ceilH(v − 1,000);
v < 50,001 → 915 + 3.80 × ceilH(v − 10,000); v < 100,001 → 2,435 + 3.25 ×
ceilH(v − 50,000); v < 250,001 → 4,060 + 2.40 × ceilH(v − 100,000); else
7,660 + 1.85 × ceilH(v − 250,000). Examples: E(1,000) = 150; E(5,000) = 490;
E(20,000) = 1,295; E(300,000) = 8,585.

Fees are estimated only for the **primary** permit's own schedule (a related
EL/MECH/SPR permit is listed in `permits` without fee lines).

### 6.4 Prerequisite fees (kind `fee`, payable `separatePermit`)

One line per emitted prerequisite with status `required` (none when `obtained`),
plus `F-PRE-ROCK` whenever next step `rock-removal-permit` is emitted (rows
`PRE-ROCK`):

| Line | Amount | Staff |
|---|---|---|
| `F-PRE-WF` | 2,770 | as PRE-WF |
| `F-PRE-FS` | 2,770 if `dwell` fired with `A.work in {new, addition}`; else 330 + 120 × (n − 1) if only `land` fired through `protected_trees_to_cut` (n = `protected_trees_count`, default 1); else 890 | flagged (fee tier; no Q) |
| `F-PRE-ENV` | 2,770 if `A.work in {new, addition}`; else 890 | flagged (fee tier depends on % of floor area; no Q) |
| `F-PRE-CREEK` | max(103, 0.01 × V); null if V null | flagged Q-DP-5 |
| `F-PRE-CH` | 3,025 | – |
| `F-PRE-DUP` | 4,460 | – |
| `F-PRE-FC` | `A.work == new`: 8,815 if `A.building_type` is commercial/institutional/industrial or `new_dwelling_units ≤ 3` (or absent), 14,095 if 4–20, 23,215 if ≥ 21; other work: 3,845 | other work: flagged |
| `F-PRE-HER-LC` | 4,690 if `A.work == new`, else 1,280 | new: Q-HER-2 only (no flag inherited from PRE-HER-LC); other work: – |
| `F-PRE-DVP` | 5,640 | flagged (a minor DVP is 2,255; no Q) |
| `F-PRE-BOV` | 880 | – |
| `F-PRE-TREE` | 330 + 120 × (n − 1), n = `protected_trees_count` (default 1, then `protected_trees_count` in unsureAnswers and flagged) | – |
| `F-PRE-SOIL` | 1,125 | – |
| `F-PRE-ROCK` | 1,125 for blasting, 565 for rock_breaking | – |

PRE-HER-REG and PRE-UL have no fee line.

### 6.5 Fee summary

`feeSummary.application` = Σ amount of kind ≠ deposit with payable application;
`issuance` = Σ amount of kind ≠ deposit with payable issuance (reductions are
negative); `deposits` = Σ amount of kind deposit; `separatePermits` = Σ amount
with payable separatePermit; `unpriced` = count of lines with amount null.
Null amounts are skipped. Sums rounded to cents.

---

## 7. Departments (review routing)

`departments` = the distinct `department` values of all emitted documents,
prerequisites and permits (non-null), plus `permits_inspections` whenever any
permit item with issuer `district` exists. `DepartmentItem.rowIds` = union of
the `rowIds` of the items routed there. Names: permits_inspections "Permits and
Inspections", planning "Planning", land_development "Land Development
(Engineering)", environment "Environment", fire "Fire & Rescue".

---

## 8. Warnings

| id | Severity | Emitted when | Rows | Staff |
|---|---|---|---|---|
| `no-parcel` | warning | `P == null && A.permit in {BP, DEMO}` | BP-ALL-014 | – |
| `use-demolition-permit` | stop | `isBP && A.work == demolition_only` | DEMO-001 | – |
| `works-and-services-security` | info | `isBP && A.work in {new, addition}` | BP-ALL-013 | flagged (staff decide) |
| `nesting-season` | warning | `(isBP \|\| isDEMO) && yes(protected_trees_to_cut) && P?.nesting_buffer !== false` | BP-ALL-025, PRE-NEST | flagged unless `P.nesting_buffer === true` |
| `grinder-pump` | info | `yes(grinder_pump)` | BP-SFD-028 | Q-SFD-4 |
| `zoning-precheck` | info | `isBP && A.building_type in {sfd, duplex} && A.work in {new, addition}` | BP-SFD-036 | Q-ZON-1 |
| `climatic-data` | info | `isBP && A.work != demolition_only` | BP-SFD-037 | flagged (medium) |
| `energy-target` | info | `isBP && A.work == new` | BP-SFD-016; BP-CH-004 if CH | – |
| `coach-house-limits` | info (warning when `A.storeys > 2`) | `CH` | BP-CH-003 | Q-CH-1 when `P?.zone` starts with `RD` |
| `suite-limits` | info | `SS` | BP-SS-003 | – |
| `accessory-no-permit` | stop | `isBP && (A.building_type == accessory \|\| A.work == accessory_structure) && A.accessory_floor_area_m2 < 10` (the `accessory_structure` term is the same S05 s.4.3(b) exemption for an accessory building entered as work on a house lot) | BP-ACC-001 | – |
| `retaining-wall-no-permit` | stop | `RW && A.retaining_wall_exposed_height_m <= 1.2 && no(retaining_wall_steep_or_tiered)` | BP-RW-001 | – |
| `pool-fence` | info | `POOL` | BP-POOL-003 | – |
| `pool-decommission` | warning | `isBP && A.work == pool_decommission` | BP-POOL-008 | Q-POOL-1 |
| `solar-sequencing` | info | `A.work == solar && A.permit in {BP, EL, MECH}` | BP-SOL-005 | – |
| `cp-dp-first` | warning | `cp-application` emitted | BP-MFC-008 | – |
| `site-disclosure-may-apply` | info | `isBP && MFC && codePart == 3` | BP-MFC-004 | – |
| `multi-building-part9` | info | `isBP && A.building_type == multi_family && codePart == 9 && A.building_count >= 2 && (A.new_dwelling_units >= 4 \|\| A.building_floor_area_m2 > 1000)` | BP-MFC-005 | – |
| `address-before-application` | warning | `isBP && MFC && A.work == new` | BP-MFC-044 | – |
| `tree-protection-20cm` | info | `isBP && A.work == new` | BP-MFC-018 | – |
| `change-of-use` | warning | `isBP && yes(change_of_use)` | BP-TI-006 | – |
| `fuel-fired-permit` | warning | `yes(fuel_fired_or_chimney)` | BP-OTH-003, GAS-002 | Q-GAS-1 |
| `homeowner-electrical` | info | `isEL && homeowner` | EL-007 | – |
| `heat-pump-dp-exemption` | warning | `(isEL \|\| isBP) && yes(is_heat_pump_only) && (wildfireDpa \|\| foreshoreDpa \|\| (P?.dpa_codes?.length ?? 0) > 0)` | EL-013 | Q-DP-3 |
| `ventilation-checklist` | info | `isBP && A.work == new && codePart == 9 && dwellingType` | MECH-012 | Q-MECH-3 |
| `rock-removal-limits` | info | next step `rock-removal-permit` emitted && `P?.zone` matches `^R[SD]` && `A.work not in {new, garage_carport}` | PRE-ROCK | – |
| `rock-volume-cap` | warning | next step `rock-removal-permit` emitted && `P?.zone` matches `^R[SD]` && `P.lot_area_m2` known && `A.rock_volume_m3 > cap`, cap = 400 m³ when `lot_area_m2 < 885`, else 600 m³ (Bylaw 5130 s.6.1.1; the 800 m³ cap for lots consolidated after 2021 is not knowable from the data, so the stricter cap is used) | PRE-ROCK | Q-SOIL-1 |
| `soil-minor-works` | info | `isBP && yes(soil_removal_or_deposit) && A.soil_max_depth_m <= 1.2 && !exempt(soil_shown_on_bp_drawings)` | PRE-SOIL | flagged (other minor-works conditions; no Q) |
| `not-zoned-jurisdiction` | warning | `A.permit` set && `D.zoneFamily == NZ` (zone "NOT ZONED"; possibly reserve land) | BP-ALL-014 | flagged (jurisdiction) |
| `building-differs-from-records` | warning | the applicant's `building_type` differs from a high/medium-confidence record type (not for new work, not accessory or coach house on a house lot); or `A.existing_building` differs from `D.existing`; or, on a DEMO, `demolition_structure` is a principal building on a lot whose `existing` is none or outbuilding only, or differs from a high/medium-confidence record hint (garage, accessory, retaining wall and other excepted) | BP-ALL-001 / EL-001 / MECH-001 / DEMO-001 by permit | flagged |
| `work-conflicts-with-parcel` | warning | `isBP && A.work` is hidden (–) or staff-noted (◐) for the property state in workflow audit Table C (`derive.ts` `WORK_TABLE`; state from `existing`, the record type and `D.strataKind`) | BP-ALL-001 | flagged |
| `zone-mismatch` | warning | `isBP && A.work == new` and `A.building_type` is not among the zone family's new-construction types (Table B; CD and NOT ZONED unrestricted) | BP-ALL-001 | flagged |
| `work-type-mismatch` | stop | `isBP` and (`A.work == secondary_suite && A.building_type not in {sfd, duplex}` or `A.work == tenant_improvement && A.building_type in {sfd, duplex, coach_house, accessory}`) | BP-ALL-001 | – |
| `interior-only-work` | info | `INTERIOR && A.interior_only == yes` (the site, tree, creek and variance questions were not asked) | PRE-ENV, BP-ALL-023 | flagged (§16 #16) |
| `homeowner-permit-check` | warning | `homeowner && (A.building_type in {duplex, coach_house} \|\| D.strataKind == bare_land)` | EL-007 / MECH-006 | flagged (§16 #18) |

---

## 9. Next steps

| id | when | Emitted when | Rows | Staff |
|---|---|---|---|---|
| `abatement-after-permit` | afterIssuance | `hazmat-survey` emitted | BP-ALL-020 | – |
| `site-conditions` | duringConstruction | `isBP && A.work != demolition_only` | BP-ALL-021 | – |
| `rp-change-notice` | duringConstruction | any `rp:*` emitted | BP-ALL-022 | – |
| `tree-protection-barriers` | afterIssuance | `(isBP \|\| isDEMO) && yes(trees_near_work)` | BP-ALL-023 | – |
| `wildfire-interface-protocol` | duringConstruction | `(isBP \|\| isDEMO) && wildfireDpa` | BP-ALL-027 | Q-FIRE-5 |
| `permit-time-limits` | afterIssuance | `isBP && A.work != demolition_only` | BP-ALL-030 | Q-GEN-4 |
| `demolition-recycling-report` | afterIssuance | `demolition` | DEMO-012; BP-SFD-031 if isBP | Q-DEMO-1 |
| `demolition-capping` | beforeIssuance | `demolition` | DEMO-009 | – |
| `demolition-backfill` | afterIssuance | `demolition` | DEMO-013 | Q-DEMO-2 |
| `demolition-validity` | afterIssuance | `demolition` | DEMO-015 | – |
| `no-new-footings-before-permit` | duringConstruction | `separateDemo` | DEMO-017 | – |
| `occupancy-certificate` | beforeOccupancy | `isBP && A.work == new` | BP-SFD-033 | – |
| `contractor-list` | beforeOccupancy | `isBP && A.work != demolition_only` | BP-SFD-034 | – |
| `suite-business-licence` | afterFinal | `CH \|\| SS` | BP-CH-005 if CH; BP-SS-006 if SS | flagged (medium) |
| `vch-pool-approval` | beforeOccupancy | `POOL && MFC` | BP-POOL-006 | – |
| `fire-lock-box` | beforeOccupancy | `isBP && MFC && A.work == new` | BP-MFC-011 | – |
| `final-package-part3` | beforeOccupancy | `isBP && MFC && codePart == 3` | BP-MFC-014 | – |
| `fire-safety-plan` | beforeOccupancy | `isBP && MFC && A.occupancy_classes` contains any of A1–A4, B1–B3 | BP-MFC-015 | – |
| `planning-acceptance-before-final` | beforeInspection | `isBP && MFC` and any of PRE-WF, PRE-FS, PRE-ENV, PRE-DUP, PRE-FC, PRE-HER-REG, PRE-HER-LC, PRE-UL emitted | BP-MFC-017 | – |
| `dcc-payment` | beforeIssuance | `MFC_NEW_ADD` | BP-MFC-040 | – |
| `trade-permits-sequencing` | afterIssuance | `isBP && MFC && majorProject` | BP-MFC-049 | Q-MFC-9 |
| `ti-trade-permits` | beforeInspection | `TI` | BP-TI-004 | flagged (medium) |
| `tenant-business-licence` | afterFinal | `TI` | BP-TI-005 | flagged (medium) |
| `bc-hydro-service` | afterIssuance | `isEL && yes(el_new_or_relocated_service)` | EL-008 | – |
| `annual-electrical-permit` | beforeOccupancy | `(isBP \|\| isEL) && MFC && A.work == new` | EL-010 | – |
| `standpipes-during-construction` | duringConstruction | `(isBP \|\| isSPR) && MFC && A.work == new && codePart == 3` | SPR-004 | flagged (medium) |
| `sprinkler-certificates` | beforeOccupancy | `(isBP \|\| isSPR) && MFC && codePart == 3 && (isSPR \|\| A.work == new)` | SPR-005 | – |
| `rock-removal-permit` | afterIssuance | `isBP && A.rock_removal in {blasting, rock_breaking}` (Blasting / Rock-breaking Permit, Bylaw 5130; needs an issued BP) | PRE-ROCK | – |

---

## 10. Follow-up questions

`questions` lists every **conditional** question that applies to the current
answers and parcel, whether answered or not (`answered` = `A[field] !==
undefined`; for arrays, defined even if empty). The always-asked core fields
`permit`, `applicant_role`, `applicant`, `owners`, `description` are never in
`questions`. `site_address` (the typed address when no parcel matched) is
recorded by the form for the package and is not read by any rule; so is
`professionals` (Registered Professional contact details by discipline). A field appears at most once; `rowIds` is the union of the rows of
the conditions that hold. Where one condition lists rows for several permits
(`building_type`, `contractor`, `contractor_business_licence`,
`homeowner_doing_own_work`, `creek_on_site`, `grinder_pump`, `built_pre_1990`,
`suite_rented`), only the rows that apply to `A.permit` (and the branch that
holds) are cited.

| field | Ask when | Rows |
|---|---|---|
| `building_type` | `A.permit in {BP, EL, MECH, SPR}` | BP-ALL-001, EL-001, MECH-002 |
| `work` | `isBP` | BP-ALL-001 |
| `work` | `(isEL \|\| isMECH \|\| isSPR) && (pre1990 \|\| (year unknown && built_pre_1990 unanswered))` (the form asks "Where is the work?", `trade_where`, and maps it onto `work`) | EL-011 |
| `interior_only` | `INTERIOR` | PRE-ENV, BP-ALL-023, BP-ALL-024, BP-ALL-009 |
| `construction_value` | `isBP \|\| isDEMO` | BP-ALL-005, F-BP-1 |
| `code_part` | `isBP && MFC` | BP-ALL-010 |
| `occupancy_classes` | `MFC_FORM` | BP-MFC-001 |
| `business_name`, `operation_type` | `isBP && (A.building_type in {commercial, institutional, industrial} \|\| TI)` | BP-MFC-001 |
| `unit_number` (optional text, pre-filled from `P.unit`; read by no rule, §16 item 40) | `MULTI && ((isBP && A.work not in {new, demolition_only}) \|\| (isTrade && A.work in RENO))`, `MULTI` = `A.building_type in {multi_family, commercial, institutional, industrial, duplex} \|\| TI \|\| P.is_strata_unit` | BP-MFC-001 / EL-001 / MECH-001 |
| `built_pre_1990` | `existing != none && (P == null \|\| P.year_built == null) && ((isBP && A.work in RENO) \|\| demolition \|\| ((isEL \|\| isMECH \|\| isSPR) && (A.work absent \|\| A.work in RENO)))` | BP-ALL-019, DEMO-011, EL-011 |
| `hazmat_acknowledged` | `MFC_FORM && pre1990 && A.work in RENO && existing != none` | BP-ALL-019 |
| `demolish_existing` | `isBP && A.work == new && existing != none` | DEMO-001 |
| `demolition_structure` | `demolition` | DEMO-001, DEMO-003, DEMO-016 |
| `demolition_units` | `demolition && A.demolition_structure == multi_family` | DEMO-001 |
| `owner_is_corporation`, `owner_is_strata_corporation` | `owner-authorization` is emitted | BP-ALL-003 |
| `variance` | `isBP && SITE` | BP-ALL-009, PRE-DVP, PRE-BOV |
| `grinder_pump` | `(isBP && S01TYPE) \|\| demolition` | BP-SFD-028, DEMO-002 |
| `creek_on_site` | `(isBP && SITE) \|\| isDEMO` | BP-SFD-032, DEMO-002, PRE-ENV |
| `within_15m_top_of_bank` | `((isBP && SITE) \|\| isDEMO) && A.creek_on_site != no` (walkthrough 2, n11) | BP-SFD-032, DEMO-002, PRE-ENV |
| `wildfire_dpa`, `foreshore_dpa` | `P == null && (isBP \|\| isDEMO)` | BP-SFD-032 |
| `wildfire_covenant` | `isBP && wildfireDpa && A.work == new` | PRE-WF |
| `within_15m_natural_boundary_ocean` | `isBP && foreshoreDpa` | PRE-FS |
| `in_lower_caulfeild_hca` | `isBP && (P == null \|\| P.neighbourhood == 'Caulfeild') && P?.heritage_status != lower_caulfeild_hca` | PRE-HER-LC |
| `form_character_dpa` | `isBP && MFC && SITE && (P == null \|\| P.dpa_codes == null)` | PRE-FC |
| `dp_issued` | `MFC_NEW_ADD` | BP-MFC-037 |
| `approvals_in_hand` | any prerequisite with gate beforeApplication or beforeIssuance is emitted | BP-ALL-008 |
| `storeys` | `CH \|\| (isBP && A.work == new)` | PRE-CH, BP-MFC-009 |
| `has_basement` | `CH` | PRE-CH |
| `building_floor_area_m2` | `isBP && A.work == new` | BP-MFC-009 |
| `radio_exempt_wood_frame` | `isBP && A.work == new && !(A.storeys <= 3 && A.building_floor_area_m2 <= 400)` | BP-MFC-009 |
| `new_dwelling_units` | `isBP && A.building_type in {multi_family, commercial} && A.work in {new, addition}` | BP-MFC-002, BP-SFD-012 |
| `building_count` | `isBP && A.building_type == multi_family && codePart == 9 && A.work == new` | BP-MFC-005 |
| `includes_secondary_suite` | `SFD_NEW \|\| (isEL && A.building_type in {sfd, duplex})` | BP-SS-004, BP-SS-005 |
| `addition_area_m2` | `isBP && A.work == addition` | BP-SFD-008, BP-ALT-005, BP-ALT-006 |
| `alteration_area_m2` | `SFD_ALT && A.work in {alteration_interior, alteration_exterior, alteration_both}` | BP-ALT-006 |
| `structural_change` | `SFD_ALT` | BP-SFD-007, BP-ALT-004 |
| `accessory_floor_area_m2` | `isBP && (A.building_type == accessory \|\| A.work in {accessory_structure, garage_carport})` | BP-ACC-001 |
| `excavation` | `isBP && SITE && A.work != demolition_only` | BP-SFD-021, BP-MFC-030 |
| `excavation_exceeds_1to1_to_property_line` | `isBP && yes(excavation)` | BP-SFD-009 |
| `underpinning`, `tower_crane`, `flood_hazard` | `MFC_NEW_ADD` | BP-MFC-030, BP-MFC-031 |
| `no_roof_overhangs` | `isBP && codePart == 9 && A.work in {new, addition}` | BP-SFD-013 |
| `envelope_nonprescriptive` | `isBP && codePart == 9 && A.work in {new, addition, alteration_exterior, alteration_both}` | BP-SFD-012 |
| `energy_path` | `isBP && A.work == new && codePart == 9 && A.building_type != accessory` | BP-SFD-014, BP-SFD-015 |
| `energy_lces` | `MFC_NEW_ADD && codePart == 3` | BP-MFC-035 |
| `residential_hpa_applies` | `isBP && ((A.work == new && dwellingType) \|\| SS)` | BP-ALL-016 |
| `cp_program` | `isBP && MFC && A.work == new && codePart == 3` | BP-MFC-008 |
| `contaminated_soils` | `MFC_NEW_ADD \|\| yes(cp_program)` | BP-MFC-004, BP-MFC-008 |
| `registered_professionals` | `isBP` | BP-SFD-011, BP-MFC-007 |
| `common_egress_firewalls` | `isBP && MFC && codePart == 9` | BP-MFC-006, BP-TI-008 |
| `unit_affects_fire_separations` | `isBP && MFC && D.strataKind == unit && A.work in {alteration_interior, repair}` (§16 item 35) | BP-MFC-006 |
| `driveway_change` | `isBP && S01TYPE && SITE` | BP-SFD-023 |
| `work_on_district_land` | `isBP && SITE` | BP-SFD-024 |
| `street_occupancy` | `isBP` | BP-ALL-018 |
| `private_sewage`, `private_water`, `private_storm`, `other_authority_approval` | `isBP && A.work in {new, addition}` | BP-ALL-011, BP-ALL-012 |
| `storm_outlet`, `stormwater_pumped`, `infiltration_system` | `swmp` is emitted | BP-SFD-018, BP-SFD-019, MECH-013 |
| `infiltration_system`, `storm_outlet` | `isMECH && (A.mech_scope absent \|\| A.mech_scope contains drainage)` | MECH-008, MECH-013 |
| `protected_trees_to_cut`, `trees_near_work` | `(isBP && SITE) \|\| isDEMO` | BP-ALL-023, BP-ALL-024 |
| `protected_trees_count` | `yes(protected_trees_to_cut)` | PRE-TREE |
| `soil_removal_or_deposit` | `isBP && SITE && A.work not in {alteration_interior, tenant_improvement, solar, power_pole, demolition_only}` | PRE-SOIL |
| `soil_shown_on_bp_drawings`, `soil_max_depth_m` | `isBP && yes(soil_removal_or_deposit)` | PRE-SOIL |
| `rock_removal` | `isBP && A.work in {new, addition, pool_new, garage_carport, accessory_structure, retaining_wall}` | PRE-ROCK |
| `rock_volume_m3` | `A.rock_removal in {blasting, rock_breaking}` | PRE-ROCK |
| `retaining_wall_exposed_height_m`, `retaining_wall_steep_or_tiered` | `RW` | BP-RW-001, BP-RW-002 |
| `alternative_solution` | `isBP` | BP-ALL-015 |
| `vch_regulated_use` | `MFC_FORM && nonResidentialUse`, where `nonResidentialUse := TI \|\| A.occupancy_classes absent or empty \|\| it contains a class other than C` (workflow audit M13) | BP-MFC-038 |
| `grease_interceptor` | `(MFC_FORM && nonResidentialUse) \|\| (isMECH && A.mech_scope absent && A.building_type in {commercial, institutional, industrial})` (with `mech_scope` it is a tick there) | BP-MFC-039 |
| `change_of_use` | `TI \|\| MFC_TI \|\| MFC_OTHER` | BP-TI-006 |
| `awning_over_public_property` | `isBP && A.building_type == commercial` | BP-MFC-020 |
| `water_penetration_repair` | `isBP && A.building_type == multi_family && A.work == repair` | F-BP-R2 |
| `solar_type` | `SOLAR` | BP-SOL-002, BP-SOL-003 |
| `solar_plumbing_altered` | `SOLAR && A.solar_type in {hot_water, both}` | BP-SOL-003 |
| `homeowner_doing_own_work` | `homeownerAllowed` (§2.4; workflow audit C5) | EL-007, MECH-006 |
| `contractor` | `(isEL \|\| isMECH \|\| isSPR) && !homeowner` | EL-001, MECH-005 |
| `contractor_business_licence` | `contractorNamed \|\| ((isEL \|\| isMECH \|\| isSPR) && !homeowner)` | BP-ALL-031, EL-002, MECH-005 |
| `el_scope` | `isEL` | EL-001, EL-004, EL-005, EL-008, EL-013, F-EL-3 |
| `heat_pump_generator_ac_ev`, `ev_charger`, `el_new_or_relocated_service`, `el_temporary_service` | `isEL && A.el_scope absent` | EL-004, EL-005, EL-008, F-EL-3 |
| `is_heat_pump_only` | `isEL && A.el_scope absent && yes(heat_pump_generator_ac_ev)` | EL-013 |
| `el_service_type` | `isEL && A.el_scope` contains main_service, service_relocation or temporary_service | EL-001 |
| `equipment_outdoors` | `isEL && yes(heat_pump_generator_ac_ev)` (§16 item 38) | EL-004 |
| `electrical_value`, `electrical_value_estimate` | `isEL` | EL-001, EL-006 |
| `mech_scope` | `isMECH` | MECH-004, MECH-007, MECH-010, MECH-011, MECH-013 |
| `hydronic_heating`, `geothermal`, `drainage_work`, `lawn_sprinkler_backflow` | `isMECH && A.mech_scope absent` | MECH-004, MECH-007, MECH-010, MECH-011 |
| `geothermal` | `isMECH && A.mech_scope` contains geothermal | MECH-011 |
| `mech` | `isMECH` | MECH-004, MECH-007 |
| `mech` | `isSPR` (standpipes and devices, workflow audit M9) | F-SP-2 |
| `drainage_work`, `lawn_sprinkler_backflow`, `geothermal` | `isBP && A.work in {new, addition}` | MECH-007, MECH-010, MECH-011 |
| `new_sprinkler_system`, `sprinkler_heads_new_or_relocated` | `isSPR` | SPR-002, F-SP-1 |
| `gas_work` | `isBP \|\| isMECH \|\| (isEL && heat pump or generator in `el_scope`, or `yes(heat_pump_generator_ac_ev)` without it)` (workflow audit m1) | GAS-001 |
| `fuel_fired_or_chimney` | `isBP \|\| isMECH` | BP-OTH-003, GAS-002 |
| `suite_rented` | `CH \|\| SS` | BP-CH-005, BP-SS-006 |

---

## 11. Upload validation

Only PDF uploads are accepted. Limits (constants in `contract.ts`):

| Constant | Value |
|---|---|
| `MAX_UPLOAD_BYTES` | 26,214,400 (25 MiB) per file; exactly 25 MiB is allowed |
| `MAX_PACKAGE_BYTES` | 262,144,000 (250 MiB) all uploads together |
| `MAX_FILE_NAME_LENGTH` | 150 characters |
| `MAX_FILES_PER_REQUIREMENT` | 10 |

The same limits apply to every `requirementId` (the parameter is accepted so
per-requirement limits can be added later without changing callers).

`validateUpload(file, requirementId)`:

- `file` null or undefined → `{ ok: false, errors: [no-file] }` and nothing else.
- Otherwise collect, in this order, every error that applies:
  1. `bad-name`: `name.trim()` is empty, or `name.length > 150`, or `name`
     contains a control character (U+0000–U+001F or U+007F), `/` or `\`.
  2. `not-pdf`: the extension (text after the last `.`, case-insensitive) is not
     `pdf`, **or** `type` is non-empty and its lower-case value is neither
     `application/pdf` nor `application/x-pdf`. (An empty `type` is allowed:
     some browsers send none.)
  3. `empty`: `size === 0`.
  4. `too-large`: `size > MAX_UPLOAD_BYTES`.
- `ok === (errors.length === 0)`. Each error has a plain-language `message`
  that names the file (except `no-file`).

`hasPdfSignature(head)`: true iff the bytes `25 50 44 46 2D` ("%PDF-") start
at some offset `i` with `0 ≤ i ≤ 1019` and `i + 5 ≤ head.length` (the
signature lies wholly inside the first 1,024 bytes). Empty input → false.

`checkCompleteness(evaluation, uploads)`:

- An upload is **valid** when `validateUpload(upload, upload.requirementId).ok`
  and `hasPdfSignature(upload.bytes)`. A failed signature adds a `not-pdf`
  error to that file's `invalid` entry (after any `validateUpload` errors),
  unless `validateUpload` already reported `not-pdf`: a file has at most one
  `not-pdf` error.
- `missing` = documents with `when === 'application'` and `staffToConfirm == false` that have no valid upload.
- `pendingStaffConfirmation` = documents with `when === 'application'` and `staffToConfirm == true` that
  have no valid upload. They never make `ok` false (applicant walkthrough 2, P2-1; §16 item 34): a
  document only "Staff to confirm" never blocks the package. The form lists them as "Staff may ask for
  these", with the reason, and uploads to them are optional (a file uploaded there is still validated).
- `unexpected` = uploads whose `requirementId` matches no emitted document id.
- `tooLarge` = sum of `size` of all uploads > `MAX_PACKAGE_BYTES`.
- `tooManyFiles` = requirement ids with more than 10 uploads.
- `ok` = `missing`, `invalid`, `unexpected`, `tooManyFiles` all empty and
  `!tooLarge`. Documents with `when` `beforeIssuance` or `beforeInspection`
  never make `ok` false.

---

## 12. Application package

Everything happens in the browser; nothing is sent. `buildPackage(state, options)`:

1. `ev = evaluate(state.parcel, state.answers)`; `c = checkCompleteness(ev, state.uploads)`.
2. If `c.tooLarge`, or `!c.ok && !options.allowIncomplete` → resolve
   `{ ok: false, completeness: c }`. The size limit holds even with
   `allowIncomplete` (code review C5): the zip is built in memory.
3. Otherwise resolve `{ ok: true, fileName, zip, manifest, summaryHtml }`:
   - **Included uploads**: only valid uploads whose `requirementId` is an
     emitted document; within each requirement, in input order, at most
     `MAX_FILES_PER_REQUIREMENT` (later files are left out). Path:
     `uploads/<dir>/<NN>-<safe>` where `<dir>` is the requirement id with `:`
     replaced by `-` (`rp:structural` → `rp-structural`) and then cleaned like
     `<safe>` (only `[a-z0-9._-]`; an empty or all-dots result becomes
     `other`, so no entry can leave `uploads/`), `NN` the 1-based
     position within that requirement, two digits, and `<safe>` the original
     name NFKD-normalised, diacritics removed, lower-cased, every character
     outside `[a-z0-9._-]` replaced by `-`, runs of `-` collapsed, leading and
     trailing `-` trimmed, base name cut to 80 characters, extension forced to
     `.pdf`. Example: `Site Survey (final).PDF` as the first file for
     `site-survey` → `uploads/site-survey/01-site-survey-final.pdf`.
   - **Zip** (`fflate` `zipSync`, PDFs stored without compression, every entry
     dated `options.now`): `manifest.json` (2-space JSON), `summary.html`, one
     `forms/<code>-<name>.html` per generated form (§4.1; also listed in
     `manifest.generatedForms` and in an "Application form" section of
     `summary.html`), then the uploads in the order above. Unzipping yields exactly these entries.
   - **manifest** (`PackageManifest`): `format: 'dwv-permit-package/1'`;
     `generatedAt = now.toISOString()`; `appVersion` (option, default
     `'0.1.0'`); `disclaimer = DISCLAIMER`; `feeEstimateLabel =
     FEE_ESTIMATE_LABEL`; `parcel`; `answers` = a copy of `state.answers`
     **without** `mydistrict_access_code`; `evaluation = ev`; `uploads` (one
     `ManifestUpload` per included file, `sha256` lower-case hex via Web
     Crypto); `missingDocuments` = ids of `c.missing`; `pendingStaffConfirmation` = ids of `c.pendingStaffConfirmation`; `complete = c.ok`;
     `declaration` = `{ truthful, signature (trimmed), signedAt }` from
     `state.declaration` (`signedAt` defaults to `generatedAt`), or `null`
     when the state has none (code review C1).
   - **fileName**: `dwv-permit-application-<slug>-<YYYY-MM-DD>.zip`, date =
     `now.toISOString().slice(0, 10)`, slug = `parcel.address_label`
     lower-cased, non-alphanumerics replaced by `-`, runs collapsed, trimmed;
     when parcel is null the same is done with `answers.site_address`, and
     `no-address` when that is absent too. Example: `22 Glenmore Drive` on
     2026-12-06 → `dwv-permit-application-22-glenmore-drive-2026-12-06.zip`.
   - **summaryHtml**: one standalone printable HTML document: starts with
     `<!doctype html>`, `lang="en-CA"`, `<meta name="robots"
     content="noindex,nofollow">`, inline `<style>` (with print styles), **no
     `<script>`**, no external resource URLs (`src=`/`href=` to http(s) only in
     ordinary links). It shows: the `DISCLAIMER` text; the property
     (`address_label`, PID, legal description, zone) or "No address matched"
     followed by `site_address` when the applicant typed one;
     applicant and owners; the project answers; permits; prerequisites with
     status; documents (name, when, uploaded file names or "not uploaded");
     fees with `FEE_ESTIMATE_LABEL` and the summary; warnings; next steps;
     the declaration (ticked or not, typed name, time) or "Not signed.";
     `generatedAt`. All user text is HTML-escaped (`& < > " '`). The MyDistrict
     access code never appears in the HTML or the manifest.
   - With `allowIncomplete`, invalid uploads are left out and their
     requirements appear in `missingDocuments` when they are `application`
     documents; `complete` is false.

Determinism: with the same state and `options.now`, `manifest` and
`summaryHtml` are identical and `zip` is byte-identical.

---

## 13. Row coverage table

Every row of `research/requirements-matrix.md` appears here exactly once.
**Output** names what the row produces (`doc:` document id, `permit:`,
`pre:`, `fee:`, `warn:`, `next:`, `q:` question field). `context` means the row
id is appended to another item's `rowIds` without being a contribution
(§2.3). `modifier` means the row changes another row's trigger and has no
output of its own. `excluded` rows are explained in §14. **Trigger** uses
§2.4 notation; when the cell says "see §n", the trigger is defined there.
**Staff** is the flag for that contribution (§2.3): Q ids, or "flag" for a
flag with no Q id; "–" means firm. Any 'unknown' answer used also flags (§2.2).

### 13.1 Common to all Building Permits (§1 of the matrix)

| Row | Output | Trigger | Staff |
|---|---|---|---|
| BP-ALL-001 | doc:`application-form`; permit:`BP` (primary rowIds); fee:`F-BP-2` (row) | `isBP && A.work != demolition_only` (§4.1) | – |
| BP-ALL-002 | doc:`title-search` | `isBP && A.work != demolition_only` | – |
| BP-ALL-003 | doc:`owner-authorization`; doc:`corporate-search` (and `yes(owner_is_corporation)`); doc:`strata-agm-minutes` (and `yes(owner_is_strata_corporation)`) | `A.applicant_role` set and `!= owner`, and `A.permit in {BP, DEMO, EL}` | EL: flag ("EL?" in the matrix); BP/DEMO: – |
| BP-ALL-004 | doc:`owner-acknowledgement-part3` | `isBP && A.work != demolition_only && codePart in {3, 9}` (i.e. always for a BP) | codePart 3 with `A.work in {new, addition}`: –; codePart 3 other work: Q-GEN-1; codePart 9: Q-GEN-1 |
| BP-ALL-005 | q:`construction_value`; context on fee:`F-BP-1` | see §10, §6.1 | – |
| BP-ALL-006 | excluded | | |
| BP-ALL-007 | context on every DP prerequisite | see §5 | – |
| BP-ALL-008 | doc:`planning-approvals` | `isBP` and any of PRE-WF, PRE-FS, PRE-ENV, PRE-CH, PRE-DUP, PRE-FC, PRE-HER-LC, PRE-UL, PRE-DVP emitted; `when` per §4 | – |
| BP-ALL-009 | doc:`zoning-variance-summary` | `isBP && S01TYPE && variance in {bov, dvp}` | dvp: Q-VAR-1; bov: – |
| BP-ALL-010 | doc:`code-compliance-summary`; contribution to doc:`code-zoning-summary-sheet` (when `MFC_NEW_ADD`) and doc:`ti-code-summary-sheet` (when `MFC_TI`) | `isBP && A.work != demolition_only`; the standalone doc only when not `MFC_NEW_ADD` and not `MFC_TI` | – |
| BP-ALL-011 | doc:`other-authority-approvals` | `isBP && (yes(private_sewage) \|\| yes(other_authority_approval))` | – |
| BP-ALL-012 | doc:`private-system-approval` | `isBP && (yes(private_sewage) \|\| yes(private_water) \|\| yes(private_storm))` | – |
| BP-ALL-013 | warn:`works-and-services-security` | §8 | flag |
| BP-ALL-014 | warn:`no-parcel` | §8 | – |
| BP-ALL-015 | doc:`alternative-solution`; fee:`F-MISC-1` | `isBP && yes(alternative_solution)` | Q-AS-1 |
| BP-ALL-016 | doc:`home-warranty` | `isBP && yes(residential_hpa_applies)` | `SS`: flag ("BP-SS?"); otherwise – |
| BP-ALL-017 | context on the deposit fee lines (§6.2) | | – |
| BP-ALL-018 | permit:`STREET_OCC` | `isBP && yes(street_occupancy)` | – |
| BP-ALL-019 | doc:`hazmat-survey`; doc:`hazmat-clearance-letter` | `isBP && pre1990 && A.work in RENO` | – |
| BP-ALL-020 | next:`abatement-after-permit` | §9 | – |
| BP-ALL-021 | next:`site-conditions` | §9 | – |
| BP-ALL-022 | next:`rp-change-notice` | §9 | – |
| BP-ALL-023 | next:`tree-protection-barriers` | §9 | – |
| BP-ALL-024 | pre:`PRE-TREE` (contribution; context on PRE-ENV/PRE-FS when those replace it); doc:`arborist-report` | §5; doc: `(isBP \|\| isDEMO) && !MFC && yes(protected_trees_to_cut)` (§16 #37) | – |
| BP-ALL-025 | warn:`nesting-season` | §8 | per §8 |
| BP-ALL-026 | doc:`construction-fire-safety-plan` | `(isBP && A.work != demolition_only) \|\| separateDemo` | `MFC_NEW_ADD`: –; otherwise Q-FIRE-2 |
| BP-ALL-027 | next:`wildfire-interface-protocol` | §9 | Q-FIRE-5 |
| BP-ALL-028 | doc:`hazmat-commitment-letter` | `isBP && pre1990 && A.work in {addition, alteration_interior, alteration_exterior, alteration_both, repair, tenant_improvement}` | Q-HAZ-3 |
| BP-ALL-029 | doc:`alternative-solution-completion` | `isBP && yes(alternative_solution)` | – |
| BP-ALL-030 | next:`permit-time-limits` | §9 | Q-GEN-4 |
| BP-ALL-031 | q:`contractor_business_licence` | §10 | – |

### 13.2 New SFD / duplex (BP-SFD), alterations (BP-ALT)

| Row | Output | Trigger | Staff |
|---|---|---|---|
| BP-SFD-001 | doc:`housing-form-new` | `(isBP && A.work == new && SFDTYPE) \|\| SS` | – |
| BP-SFD-002 | doc:`site-survey` | `SFD_SCOPE` (matrix "Applies to": BP-SFD, BP-CH, BP-SFD-ALT; not decks, pools, solar, retaining walls or accessory buildings, see §16 item 14) | `A.work in {alteration_interior, alteration_exterior, alteration_both, repair}`: Q-SFD-1; otherwise – |
| BP-SFD-003 | doc:`site-plan` | `SFD_SCOPE` | as BP-SFD-002 |
| BP-SFD-004 | doc:`floor-roof-plans` | `SFD_SCOPE` where `SFD_SCOPE := isBP && SFDTYPE && A.work in {new, addition, alteration_interior, alteration_exterior, alteration_both, repair, secondary_suite}` | – |
| BP-SFD-005 | doc:`elevations` | `SFD_SCOPE && A.work in {new, addition, alteration_exterior, alteration_both}` | – |
| BP-SFD-006 | doc:`cross-sections` | `SFD_SCOPE` | – |
| BP-SFD-007 | doc:`structural-drawings`; doc:`rp:structural` | `isBP && SFDTYPE && (A.work == new \|\| yes(structural_change))` | – |
| BP-SFD-008 | doc:`rp:structural`; contribution to doc:`schedule-a` | `isBP && SFDTYPE && codePart == 9 && (A.work == new \|\| A.addition_area_m2 > 55)` | – |
| BP-SFD-009 | doc:`rp:geotechnical` | `isBP && A.building_type != accessory && ((A.work == new && codePart == 9) \|\| yes(excavation_exceeds_1to1_to_property_line))` | – |
| BP-SFD-010 | doc:`site-class-letter` | `isBP && SFDTYPE && A.work == new` | Q-SFD-2 |
| BP-SFD-011 | contribution for declared RPs and context on every `rp:*` (§4.2) | §4.2 | – |
| BP-SFD-012 | doc:`rp:building_envelope` | `isBP && ((MFC && codePart == 3 && A.work chosen && !TI && !(D.strataKind == unit && interior-only work)) \|\| (SFD_SCOPE && A.work == new) \|\| (SFD_SCOPE && A.addition_area_m2 > 46) \|\| (SFD_SCOPE && A.alteration_area_m2 > 46) \|\| A.new_dwelling_units > 1 \|\| yes(envelope_nonprescriptive))` | branch via `alteration_area_m2` only: Q-SFD-5; others – |
| BP-SFD-013 | doc:`rp:building_envelope` | `isBP && codePart == 9 && yes(no_roof_overhangs)` | – |
| BP-SFD-014 | doc:`step-code` | `isBP && A.work == new && codePart == 9 && A.building_type != accessory && A.energy_path != passive_house` | – |
| BP-SFD-015 | doc:`passive-house`; context on fee:`F-BP-R4` | `isBP && A.work == new && A.energy_path == passive_house` | – |
| BP-SFD-016 | warn:`energy-target` | §8 | – |
| BP-SFD-017 | doc:`swmp`; doc:`rp:civil_stormwater` | `isBP && A.building_type in {sfd, duplex} && A.work in {new, addition}` | addition: Q-LD-1 ("redevelopment" read strictly); new: – |
| BP-SFD-018 | doc:`stormwater-pump-covenant` | `isBP && yes(stormwater_pumped)` | – |
| BP-SFD-019 | doc:`infiltration-design` | `isBP && yes(infiltration_system)` | – |
| BP-SFD-020 | doc:`stormwater-as-built` | `swmp` emitted via BP-SFD-017 | same flag and Q ids as the BP-SFD-017 contribution |
| BP-SFD-021 | doc:`esc-plan` | `isBP && (A.work == new \|\| yes(excavation))` | via `excavation` only: flag (medium); `A.work == new`: – |
| BP-SFD-022 | doc:`tmp` | `isBP && ((A.work == new && SFDTYPE) \|\| V > 500000)` | `V > 500000`: –; otherwise (new house/duplex/coach house ≤ $500k or V absent): Q-LD-2 |
| BP-SFD-023 | doc:`driveway-plan` | `isBP && SFDTYPE && (yes(driveway_change) \|\| A.work == new)` | via `A.work == new` only: flag (inferred) |
| BP-SFD-024 | doc:`boulevard-plans` | `isBP && yes(work_on_district_land)` | – |
| BP-SFD-025 | doc:`site-servicing-plan` | `isBP && A.work == new && A.building_type != accessory` | – |
| BP-SFD-026 | doc:`landscape-plan` | `isBP && A.work == new && A.building_type in {sfd, duplex, coach_house}` | sfd: –; duplex/coach_house: Q-SFD-3 |
| BP-SFD-027 | doc:`landscape-estimate`; fee:`F-DEP-6` | same as BP-SFD-026 | flag (medium); plus Q-SFD-3 for duplex/coach_house |
| BP-SFD-028 | q:`grinder_pump`; warn:`grinder-pump` | §10, §8 | Q-SFD-4 |
| BP-SFD-029 | permit:`SPR` (related) | §3 | coach_house: Q-FIRE-1 |
| BP-SFD-030 | fee:`F-DEP-2` (row #7) | §6.2 | – |
| BP-SFD-031 | permit:`DEMO` (related); next:`demolition-recycling-report` | `isBP && demolition` | – |
| BP-SFD-032 | q:`creek_on_site`, `within_15m_top_of_bank`, `wildfire_dpa`, `foreshore_dpa` | §10 | – |
| BP-SFD-033 | next:`occupancy-certificate` | §9 | – |
| BP-SFD-034 | next:`contractor-list` | §9 | – |
| BP-SFD-035 | doc:`schedules-c` | §4.2 | – |
| BP-SFD-036 | warn:`zoning-precheck` | §8 | Q-ZON-1 |
| BP-SFD-037 | warn:`climatic-data` | §8 | flag |
| BP-ALT-001 | contribution to doc:`application-form` | `SFD_ALT` | – |
| BP-ALT-002 | contribution to doc:`site-survey` and doc:`site-plan` | `SFD_ALT && A.work in {alteration_interior, alteration_exterior, alteration_both, repair}` | Q-SFD-1 |
| BP-ALT-003 | doc:`hazmat-survey`; doc:`hazmat-clearance-letter` | `SFD_ALT && pre1990` | – |
| BP-ALT-004 | doc:`rp:structural` | `SFD_ALT && yes(structural_change)` | – |
| BP-ALT-005 | doc:`rp:structural` | `SFD_ALT && A.addition_area_m2 > 55` | – |
| BP-ALT-006 | doc:`rp:building_envelope` | `SFD_ALT && (A.addition_area_m2 > 46 \|\| A.alteration_area_m2 > 46 \|\| yes(envelope_nonprescriptive))` | via `alteration_area_m2` only: Q-SFD-5 |
| BP-ALT-007 | doc:`step-code` | `SFD_ALT && A.work == addition` | Q-SFD-6 |
| BP-ALT-008 | doc:`tmp` | `SFD_ALT && V > 500000` | – |
| BP-ALT-009 | excluded | | |

### 13.3 Coach house, secondary suite, accessory, retaining wall, pool, solar

| Row | Output | Trigger | Staff |
|---|---|---|---|
| BP-CH-001 | doc:`housing-form-new` | `CH && A.work == new` | – |
| BP-CH-002 | pre:`PRE-CH` (contribution) | §5 | as PRE-CH |
| BP-CH-003 | warn:`coach-house-limits` | §8 | per §8 |
| BP-CH-004 | warn:`energy-target` (row) | §8 | – |
| BP-CH-005 | next:`suite-business-licence` | §9 | flag |
| BP-CH-006 | fee:`F-DEP-2` (row #7) | §6.2 | – |
| BP-SS-001 | contribution to doc:`application-form` | `SS` | – |
| BP-SS-002 | doc:`housing-form-new` | `SS` | – |
| BP-SS-003 | warn:`suite-limits` | §8 | – |
| BP-SS-004 | doc:`step-code` | `SFD_NEW && yes(includes_secondary_suite) && codePart == 9 && A.energy_path != passive_house` | – |
| BP-SS-005 | doc:`load-calculation` (permit EL) | `isEL && (yes(includes_secondary_suite) \|\| A.work == secondary_suite)` | flag (medium) |
| BP-SS-006 | next:`suite-business-licence` | §9 | flag |
| BP-SS-007 | doc:`hazmat-survey` | `SS && pre1990` | – |
| BP-ACC-001 | warn:`accessory-no-permit` | §8 | – |
| BP-ACC-002 | modifier | excludes accessory buildings and garages from BP-SFD-008/BP-SFD-009 (the `SFDTYPE` and `building_type != accessory` terms) | – |
| BP-ACC-003 | doc:`site-survey` | `ACC && yes(protected_trees_to_cut)` | – |
| BP-ACC-004 | fee:`F-DEP-3` or `F-DEP-2` (rows #5, #6) | §6.2 | per §6.2 |
| BP-ACC-005 | contribution row on declared `rp:*` when `ACC` | §4.2 | – |
| BP-RW-001 | warn:`retaining-wall-no-permit` | §8 | – |
| BP-RW-002 | doc:`rp:structural`; contribution to doc:`schedule-a` | `RW && (A.retaining_wall_exposed_height_m > 1.2 \|\| yes(retaining_wall_steep_or_tiered))` | – |
| BP-RW-003 | doc:`site-plan` | `RW` | – |
| BP-RW-004 | excluded | | |
| BP-RW-005 | fee:`F-DEP-2` (row #6) | §6.2 | Q-FEE-4 |
| BP-POOL-001 | contribution to doc:`application-form` | `POOL` | – |
| BP-POOL-002 | doc:`pool-rp-opinion` | `POOL` | – |
| BP-POOL-003 | warn:`pool-fence` | §8 | – |
| BP-POOL-004 | permit:`MECH` (related); context on fee `F-PL-4` | §3 | – |
| BP-POOL-005 | contribution row on declared `rp:*` when `POOL` | §4.2 | – |
| BP-POOL-006 | next:`vch-pool-approval` | §9 | – |
| BP-POOL-007 | fee:`F-DEP-2` (row #7) | §6.2 | – |
| BP-POOL-008 | warn:`pool-decommission` | §8 | Q-POOL-1 |
| BP-SOL-001 | contribution to doc:`application-form`; fee:`F-BP-R1` | `SOLAR` | fee: Q-SOL-1 |
| BP-SOL-002 | permit:`EL` (related); doc:`solar-electrical-drawings` | `SOLAR && A.solar_type in {pv, both}` | – |
| BP-SOL-003 | permit:`MECH` (related); doc:`solar-plumbing-drawings` | `SOLAR && yes(solar_hot_water) && yes(solar_plumbing_altered)` | – |
| BP-SOL-004 | doc:`solar-drawings`; doc:`rp:structural`; contribution to doc:`schedule-a` | `SOLAR` | – |
| BP-SOL-005 | warn:`solar-sequencing` | §8 | – |

### 13.4 Demolition

| Row | Output | Trigger | Staff |
|---|---|---|---|
| DEMO-001 | doc:`demolition-application-form`; permit:`DEMO` (primary when isDEMO, else related); warn:`use-demolition-permit` | `demolition` | – |
| DEMO-002 | q:`grinder_pump`, `within_15m_top_of_bank`, `creek_on_site` | §10 | – |
| DEMO-003 | doc:`housing-form-demolition` | `demolition && A.demolition_structure in {sfd, duplex}` | – |
| DEMO-004 | doc:`title-search` | `separateDemo` | – |
| DEMO-005 | doc:`site-survey` | `separateDemo` | – |
| DEMO-006 | doc:`esc-plan` | `separateDemo` | – |
| DEMO-007 | doc:`demolition-scope-of-work` | `separateDemo` | – |
| DEMO-008 | fee:`F-DEMO-1`/`F-DEMO-2`; fee:`F-DEP-5` | §6.2, §6.3 | – |
| DEMO-009 | next:`demolition-capping` | §9 | – |
| DEMO-010 | pre:`PRE-HER-REG` (demolition branch) | §5 | – |
| DEMO-011 | doc:`hazmat-survey` (permit DEMO when separateDemo) | `demolition && pre1990` | Q-HAZ-1 |
| DEMO-012 | next:`demolition-recycling-report` | §9 | Q-DEMO-1 |
| DEMO-013 | next:`demolition-backfill` | §9 | Q-DEMO-2 |
| DEMO-014 | pre:`PRE-ENV` (contribution when `demolition`) | §5 | as PRE-ENV |
| DEMO-015 | next:`demolition-validity` | §9 | – |
| DEMO-016 | doc:`housing-form-mf-demolition` | `demolition && A.demolition_structure == multi_family` | – |
| DEMO-017 | next:`no-new-footings-before-permit` | §9 | – |

### 13.5 Multi-family, commercial, institutional (BP-MFC) and tenant improvements (BP-TI)

| Row | Output | Trigger | Staff |
|---|---|---|---|
| BP-MFC-001 | contribution to doc:`application-form` | `MFC_FORM` | – |
| BP-MFC-002 | doc:`housing-form-mf` | `isBP && A.building_type in {multi_family, commercial} && A.new_dwelling_units > 0` | – |
| BP-MFC-003 | contributions to doc:`mfc-drawing-sets` and doc:`geotechnical-report` (when `MFC_NEW_ADD`), doc:`ti-drawings` (when `MFC_TI \|\| MFC_OTHER`), doc:`schedule-a` | `isBP && MFC && codePart == 3` | flagged when codePart came from the default |
| BP-MFC-004 | doc:`site-disclosure-statement` (when `yes(contaminated_soils)`); warn:`site-disclosure-may-apply` | doc: `isBP && MFC && yes(contaminated_soils)`; warn: §8 | doc: Q-CP-1 |
| BP-MFC-005 | warn:`multi-building-part9` | §8 | – |
| BP-MFC-006 | doc:`rp:architectural` | §4.2 | – |
| BP-MFC-007 | contribution for declared RPs and context on every `rp:*` when `MFC_FORM` | §4.2 | – |
| BP-MFC-008 | doc:`cp-application`; warn:`cp-dp-first`; context on fee:`F-BP-R3` | `isBP && MFC && A.work == new && codePart == 3 && yes(cp_program)` | – |
| BP-MFC-009 | doc:`radio-amplification-loi` | `isBP && A.work == new && A.building_type != accessory && !(A.storeys <= 3 && A.building_floor_area_m2 <= 400) && !exempt(radio_exempt_wood_frame)`; absent `storeys`/`building_floor_area_m2` count as not exempt | `S01TYPE`: Q-FIRE-3; absent size inputs or wood-frame answer not 'yes'/'no': flagged per §2.2 |
| BP-MFC-010 | doc:`fire-department-site-plan` | `isBP && MFC && A.work == new` | codePart 9: Q-FIRE-2; codePart 3: – |
| BP-MFC-011 | next:`fire-lock-box` | §9 | – |
| BP-MFC-012 | fee:`F-DEP-1` | §6.2 | – |
| BP-MFC-013 | fee:`F-FIRE` | §6.1 | – |
| BP-MFC-014 | next:`final-package-part3` | §9 | – |
| BP-MFC-015 | next:`fire-safety-plan` | §9 | – |
| BP-MFC-016 | fee:`F-BP-R3` (row, when codePart 3) | §6.1 | Q-FEE-2 |
| BP-MFC-017 | next:`planning-acceptance-before-final` | §9 | – |
| BP-MFC-018 | warn:`tree-protection-20cm` | §8 | – |
| BP-MFC-019 | doc:`strata-approval-letter` | `isBP && P != null && P.is_strata_unit && A.work in {tenant_improvement, alteration_interior}` (matrix trigger; any building type) | Q-MFC-5 (always; medium) |
| BP-MFC-020 | doc:`awning-encroachment` | `isBP && A.building_type == commercial && yes(awning_over_public_property)` | – |
| BP-MFC-021 | doc:`mfc-drawing-sets` | `MFC_NEW_ADD` | – |
| BP-MFC-022 | doc:`site-survey` | `MFC_NEW_ADD` | – |
| BP-MFC-023 | doc:`site-plan` | `MFC_NEW_ADD` | – |
| BP-MFC-024 | doc:`rp:*` for all eight S32 disciplines | `MFC_NEW_ADD && codePart == 3` (§4.2) | flagged when codePart came from the default |
| BP-MFC-025 | doc:`landscape-grading-plan` | `MFC_NEW_ADD` | – |
| BP-MFC-026 | doc:`swmp` | `MFC_NEW_ADD` | – |
| BP-MFC-027 | doc:`esc-plan` | `MFC_NEW_ADD` | – |
| BP-MFC-028 | doc:`tmp` | `MFC_NEW_ADD` | – |
| BP-MFC-029 | doc:`civil-offsite-drawings` | `MFC_NEW_ADD` | – |
| BP-MFC-030 | doc:`excavation-shoring-drawings` (and `yes(excavation)`); doc:`underpinning-crane-legal-documents` (and `yes(underpinning) \|\| yes(tower_crane)`) | `MFC_NEW_ADD` | legal documents: Q-MFC-8; drawings: – |
| BP-MFC-031 | doc:`flood-hazard-report` | `MFC_NEW_ADD && yes(flood_hazard)` | Q-MFC-8 |
| BP-MFC-032 | doc:`code-zoning-summary-sheet` | `MFC_NEW_ADD` | – |
| BP-MFC-033 | doc:`code-report` | `MFC_NEW_ADD` | – |
| BP-MFC-034 | doc:`part3-energy-forms` | `MFC_NEW_ADD && codePart == 3` | – |
| BP-MFC-035 | doc:`lces-verification` | `isBP && MFC && yes(energy_lces)` | – |
| BP-MFC-036 | doc:`geotechnical-report` | `MFC_NEW_ADD` | – |
| BP-MFC-037 | doc:`dp-compliance-letter` | `MFC_NEW_ADD && yes(dp_issued)` | – |
| BP-MFC-038 | doc:`vch-approval` | `MFC_FORM && yes(vch_regulated_use)` | – |
| BP-MFC-039 | doc:`grease-interceptor-letter` | `MFC_FORM && yes(grease_interceptor)` | – |
| BP-MFC-040 | doc:`dcc-form`; next:`dcc-payment` | `MFC_NEW_ADD` | – |
| BP-MFC-041 | doc:`wall-assemblies-stc` | `MFC_NEW_ADD` | – |
| BP-MFC-042 | doc:`traffic-control-signage-plan` | `isBP && A.building_type in {commercial, multi_family} && majorProject` | Q-FEE-6 |
| BP-MFC-043 | doc:`cp-checklist-items` | `cp-application` emitted | – |
| BP-MFC-044 | warn:`address-before-application` | §8 | – |
| BP-MFC-045 | doc:`works-services-agreement`; fee:`F-LD-1:WS` | `MFC_NEW_ADD` | flag (medium) |
| BP-MFC-046 | doc:`tree-management-plan` | `isBP && MFC && (yes(protected_trees_to_cut) \|\| yes(trees_near_work))` | flag (medium) |
| BP-MFC-047 | doc:`bc-building-code-checklist` | `isBP && MFC && ((codePart == 3 && majorProject) \|\| yes(cp_program))` | Q-MFC-9 |
| BP-MFC-048 | doc:`part9-step-code-dvr` | `MFC_NEW_ADD && codePart == 9 && A.building_type == multi_family` | Q-EN-2 |
| BP-MFC-049 | next:`trade-permits-sequencing` | §9 | Q-MFC-9 |
| BP-TI-001 | contribution to doc:`application-form` | `TI` | – |
| BP-TI-002 | doc:`hazmat-survey` | `TI && pre1990` | – |
| BP-TI-003 | fee:`F-DEP-4` | §6.2 | – |
| BP-TI-004 | next:`ti-trade-permits` | §9 | flag |
| BP-TI-005 | next:`tenant-business-licence` | §9 | flag |
| BP-TI-006 | warn:`change-of-use` | §8 | – |
| BP-TI-007 | doc:`ti-drawings` | `MFC_TI \|\| MFC_OTHER` | `MFC_OTHER`: Q-MFC-7; `MFC_TI`: – |
| BP-TI-008 | doc:`rp:architectural` | §4.2 | – |
| BP-TI-009 | doc:`ti-code-summary-sheet` | `MFC_TI \|\| MFC_OTHER` | `MFC_OTHER`: Q-MFC-7 |
| BP-TI-010 | contribution row on declared `rp:*` when `MFC_TI` | §4.2 | – |

### 13.6 Other building permits, electrical, mechanical, sprinkler, gas

| Row | Output | Trigger | Staff |
|---|---|---|---|
| BP-OTH-001 | doc:`building-move-package` | `isBP && A.work == building_move` | – |
| BP-OTH-002 | doc:`temporary-building-package`; fee:`F-DEP-8` | `isBP && A.work == temporary_building` | – |
| BP-OTH-003 | warn:`fuel-fired-permit` | §8 | Q-GAS-1 |
| BP-OTH-004 | excluded | | |
| BP-OTH-005 | excluded | | |
| BP-OTH-006 | excluded | | |
| BP-OTH-007 | excluded | | |
| EL-001 | doc:`electrical-application-form`; permit:`EL` (primary rowIds) | `isEL` | – |
| EL-002 | q:`contractor_business_licence` | §10 | – |
| EL-003 | doc:`electrical-declaration` | `isEL` | Q-EL-1 |
| EL-004 | doc:`electrical-site-plan` | `isEL && yes(heat_pump_generator_ac_ev)` | `no(equipment_outdoors)`: flagged with a note; `unknown`: `equipment_outdoors` in `unsureAnswers` (§16 #38) |
| EL-005 | doc:`load-calculation` | `isEL && yes(ev_charger)` | `A.building_type in {sfd, duplex, coach_house}`: –; otherwise (multi_family, commercial, institutional, industrial, accessory, absent): Q-EL-3 |
| EL-006 | q:`electrical_value`; context on fee:`F-EL-1` | §10, §6.3 | – |
| EL-007 | warn:`homeowner-electrical` | §8 | – |
| EL-008 | next:`bc-hydro-service` | §9 | – |
| EL-009 | excluded | | |
| EL-010 | next:`annual-electrical-permit` | §9 | – |
| EL-011 | doc:`hazmat-survey` (permit = A.permit) | `(isEL \|\| isMECH \|\| isSPR) && pre1990 && A.work in RENO` (matrix: "builtPre1990 and renovation work"; `work` is asked on trade permits for this) | Q-HAZ-2 |
| EL-012 | excluded (UNSUPPORTED) | | |
| EL-013 | warn:`heat-pump-dp-exemption` | §8 | Q-DP-3 |
| EL-014 | excluded | | |
| MECH-001 | doc:`mechanical-application-form`; permit:`MECH`/`SPR` (primary rowIds) | `isMECH \|\| isSPR` | – |
| MECH-002 | doc:`mechanical-schematics` | `(isMECH \|\| isSPR) && A.building_type in {multi_family, commercial, institutional}` | – |
| MECH-003 | doc:`mechanical-letter-of-assurance` | `(isMECH \|\| isSPR) && codePart == 3` | – |
| MECH-004 | doc:`hydronic-design` | `isMECH && yes(hydronic_heating)` | – |
| MECH-005 | q:`contractor`, `contractor_business_licence` | §10 | – |
| MECH-006 | doc:`homeowner-competency` | `isMECH && homeowner` | – |
| MECH-007 | permit:`MECH` (related) | §3 | – |
| MECH-008 | doc:`infiltration-design` | `isMECH && yes(infiltration_system)` | – |
| MECH-009 | excluded | | |
| MECH-010 | permit:`MECH` (related) | §3 | – |
| MECH-011 | doc:`geothermal-schedules` (and doc:`ocean-geothermal-approval` when ocean) | `(isMECH \|\| isBP) && A.geothermal in {ground, ocean}` | – |
| MECH-012 | warn:`ventilation-checklist` | §8 | Q-MECH-3 |
| MECH-013 | doc:`dry-well-design` | `(isBP \|\| isMECH) && A.storm_outlet == dry_well` | Q-LD-5 |
| SPR-001 | permit:`SPR` (primary or related) | §3 | as §3 |
| SPR-002 | doc:`rp:fire_suppression` (permit SPR) | §4.2 | – |
| SPR-003 | doc:`sprinkler-drawings` | `isSPR` | – |
| SPR-004 | next:`standpipes-during-construction` | §9 | flag |
| SPR-005 | next:`sprinkler-certificates` | §9 | – |
| GAS-001 | permit:`TSBC_GAS` (external) | `yes(gas_work)` | – |
| GAS-002 | warn:`fuel-fired-permit` | §8 | Q-GAS-1 |
| GAS-003 | excluded | | |

### 13.7 Prerequisite approvals

| Row | Output | Trigger | Staff |
|---|---|---|---|
| PRE-WF | pre:`PRE-WF`; fee:`F-PRE-WF` | §5 | §5 |
| PRE-FS | pre:`PRE-FS`; fee:`F-PRE-FS` | §5 | §5 |
| PRE-ENV | pre:`PRE-ENV`; fee:`F-PRE-ENV` | §5 | §5 |
| PRE-CREEK | pre:`PRE-CREEK`; fee:`F-PRE-CREEK` | §5 | Q-DP-5 |
| PRE-CH | pre:`PRE-CH`; fee:`F-PRE-CH` | §5 | §5 |
| PRE-DUP | pre:`PRE-DUP`; fee:`F-PRE-DUP` | §5 | Q-DP-8 when dpa unknown |
| PRE-FC | pre:`PRE-FC`; fee:`F-PRE-FC` | §5 | §5 |
| PRE-HER-REG | pre:`PRE-HER-REG` | §5 | §5 |
| PRE-HER-LC | pre:`PRE-HER-LC`; fee:`F-PRE-HER-LC` | §5 | §5 |
| PRE-DVP | pre:`PRE-DVP`; fee:`F-PRE-DVP` | §5 | – |
| PRE-BOV | pre:`PRE-BOV`; fee:`F-PRE-BOV` | §5 | flag |
| PRE-TREE | pre:`PRE-TREE`; fee:`F-PRE-TREE`; fee:`F-DEP-7` | §5 | – |
| PRE-SOIL | pre:`PRE-SOIL`; fee:`F-PRE-SOIL`; fee:`F-DEP-9`; warn:`soil-minor-works` | §5 | §5 |
| PRE-ROCK | next:`rock-removal-permit`; fee:`F-PRE-ROCK`; fee:`F-DEP-9`; warn:`rock-removal-limits`; warn:`rock-volume-cap` | §9, §8 | volume cap: Q-SOIL-1 |
| PRE-UL | pre:`PRE-UL` | §5 | – |
| PRE-NEST | warn:`nesting-season` | §8 | §8 |

### 13.8 Fee rows

| Row | Output | Notes |
|---|---|---|
| F-BP-1 | fee:`F-BP-1` | §6.1 |
| F-BP-2 | fee:`F-BP-2` | §6.1 |
| F-BP-R1 | fee:`F-BP-R1` | §6.1 |
| F-BP-R2 | fee:`F-BP-R2` | §6.1 |
| F-BP-R3 | fee:`F-BP-R3` | §6.1 |
| F-BP-R4 | fee:`F-BP-R4` | §6.1 |
| F-BP-P1 | excluded | |
| F-LD-1 | fee:`F-LD-1:TMP`, `F-LD-1:ESC`, `F-LD-1:SWMP`, `F-LD-1:WS` | §6.1 |
| F-MISC-1 | fee:`F-MISC-1` | §6.1 |
| F-MISC-2 | excluded | |
| F-MISC-3 | excluded | |
| F-MISC-4 | excluded | |
| F-MISC-5 | fee:`F-MISC-5` | §6.1 |
| F-MISC-6 | excluded | |
| F-FIRE | fee:`F-FIRE` | §6.1 |
| F-DEP-1 | fee:`F-DEP-1` | §6.2 |
| F-DEP-2 | fee:`F-DEP-2` | §6.2 |
| F-DEP-3 | fee:`F-DEP-3` | §6.2 |
| F-DEP-4 | fee:`F-DEP-4` | §6.2 |
| F-DEP-5 | fee:`F-DEP-5` | §6.2 |
| F-DEP-6 | fee:`F-DEP-6` | §6.2 |
| F-DEP-7 | fee:`F-DEP-7` | §6.2 |
| F-DEP-8 | fee:`F-DEP-8` | §6.2 |
| F-DEP-9 | fee:`F-DEP-9` | §6.2 |
| F-DEP-10 | fee:`F-DEP-10` | §6.2 |
| F-DEMO-1 | fee:`F-DEMO-1` | §6.3 |
| F-DEMO-2 | fee:`F-DEMO-2` | §6.3 |
| F-EL-1 | fee:`F-EL-1` | §6.3 |
| F-EL-2 | context on fee:`F-EL-1` (default value of electrical work) | §6.3 |
| F-EL-3 | fee:`F-EL-3` | §6.3 |
| F-EL-4 | excluded | |
| F-EL-5 | excluded | |
| F-PL-1 | fee:`F-PL-1` | §6.3 |
| F-PL-2 | fee:`F-PL-2` | §6.3 |
| F-PL-3 | fee:`F-PL-3` | §6.3 |
| F-PL-4 | fee:`F-PL-4` | §6.3 |
| F-DR-1 | fee:`F-DR-1` | §6.3 |
| F-DR-2 | fee:`F-DR-2` | §6.3 |
| F-DR-3 | fee:`F-DR-3` | §6.3 |
| F-DR-4 | fee:`F-DR-4` | §6.3 |
| F-DR-5 | fee:`F-DR-5` | §6.3 |
| F-HW-1 | fee:`F-HW-1` | §6.3 |
| F-SP-1 | fee:`F-SP-1` | §6.3 |
| F-SP-2 | fee:`F-SP-2` | §6.3 |
| F-PL-5 | excluded | |
| F-PL-6 | excluded | |

---

## 14. Excluded rows

| Row | Reason |
|---|---|
| BP-ALL-006 | General compliance with every bylaw; no applicant output. |
| BP-ALT-009 | Post-issuance design revision fee; not part of an application. |
| BP-RW-004 | Design condition (fill slopes); no applicant output. |
| BP-OTH-004 | Permit transfer on change of owner: post-issuance process. |
| BP-OTH-005 | Finishing permit after expiry: post-issuance process. |
| BP-OTH-006 | Permit extension: post-issuance request. |
| BP-OTH-007 | Survey on the inspector's written request during construction: post-issuance, inspector-driven. |
| EL-009 | Qualified-person rule; covered by the contractor and homeowner questions (EL-002, EL-007). |
| EL-012 | **UNSUPPORTED** in the matrix (web snippet only); not coded. |
| EL-014 | Filming / special-events electrical permit: a separate flow, out of scope. |
| MECH-009 | Design conditions (storm and sanitary connections); no applicant output. |
| GAS-003 | Hazard disconnection and reconnection: out of scope (matrix says so). |
| F-BP-P1 | Penalty for starting work before a permit: "not for estimates". |
| F-MISC-2 | Plan revision fees: charged later, not estimable at application. |
| F-MISC-3 | Re-inspection fees: post-issuance. |
| F-MISC-4 | Extension fees: post-issuance. |
| F-MISC-6 | Credit-card surcharge on deposits: depends on payment method. |
| F-EL-4 | Annual operating permit fee: separate permit (next step `annual-electrical-permit`). |
| F-EL-5 | Electrical penalty for work started: not for estimates. |
| F-PL-5 | Plumbing penalty for work started: not for estimates. |
| F-PL-6 | Re-inspection: post-issuance. |

Rows coded only as `nextStep` items (post-issuance information) are listed in §9
and are **coded**, not excluded.

---

## 15. Notes for the test writer

- Build inputs with plain objects: `evaluate(parcel, { permit: 'BP', building_type: 'sfd', work: 'new', construction_value: 900000 })`.
  A minimal `Parcel` fixture needs every field of the type; `dpa_codes: null`,
  `nesting_buffer: null` reproduce today's data.
- Use `outputsForRow(ev, rowId)` to assert a row fired (non-empty) or did not
  (empty). Context rows also show up there. Use `findDocument(ev, id)` for
  document fields.
- Tests should assert ids, `when`, `permit`, `department`, `status`, `gate`,
  `blocks`, `role`, `staffToConfirm`, `questionIds` (as sets), `unsureAnswers`
  (as sets), `amount`, `reason === null`, `payable`, `kind`, and `feeSummary`
  numbers. They should not assert free text beyond non-emptiness, or array
  order.
- Fee amounts are exact to the cent; compare with `toBeCloseTo(x, 2)`.
- Worked example A — new house, RS3 lot, not in any DPA, built 1958 (to be
  demolished), V = 900,000, owner applying, `demolish_existing: 'yes'`,
  `demolition_structure: 'sfd'`:
  permits ⊇ {BP primary, DEMO related, SPR related, MECH related};
  documents ⊇ {application-form, title-search, site-survey, site-plan,
  floor-roof-plans, elevations, cross-sections, structural-drawings,
  rp:structural, rp:geotechnical, rp:building_envelope, rp:civil_stormwater,
  schedule-a, schedules-c, housing-form-new, demolition-application-form,
  housing-form-demolition, hazmat-survey (DEMO-011, flagged Q-HAZ-1),
  step-code, swmp, esc-plan, tmp (firm: V > 500k), site-servicing-plan,
  landscape-plan, landscape-estimate, driveway-plan,
  construction-fire-safety-plan (Q-FIRE-2), site-class-letter (Q-SFD-2),
  owner-acknowledgement-part3 (Q-GEN-1), radio-amplification-loi (flagged)};
  not owner-authorization; F-BP-1 = 10,439 + 11.60 × ceilK(149,999) =
  12,179.00; F-BP-2 = 6,089.50; F-DEP-2 = 6,750.00; F-LD-1:TMP = 1,130
  (major); F-LD-1:ESC = 1,130; F-LD-1:SWMP = 565; F-DEMO-2 = 2,015;
  F-MISC-5 = 96.
- Worked example B — `permit: 'EL'`, `building_type: 'sfd'`,
  `ev_charger: 'yes'`, `electrical_value` absent, `construction_value` absent:
  documents = {electrical-application-form, electrical-declaration (Q-EL-1),
  load-calculation}, plus hazmat-survey only if pre1990; F-EL-1 amount null
  with a reason; questions include `contractor_business_licence`.
- Worked example C — `permit: 'BP'`, `building_type: 'sfd'`,
  `work: 'deck'`, `gas_work: 'yes'` → permits include `TSBC_GAS` with role
  `external`, issuer `technical_safety_bc`, and no fee line mentions gas.
- An empty `Answers` object (`{}`) with a null parcel must not throw. Every
  output array is empty and `feeSummary` is all zeros (`unpriced: 0`) with the
  label set (`no-parcel` needs `permit` BP or DEMO).
- Id lists for table-driven tests are exported from `contract.ts`:
  `DOCUMENT_IDS` (plus `rp:<discipline>` for each of `DISCIPLINES`),
  `PREREQUISITE_IDS`, `FEE_IDS`, `WARNING_IDS`, `NEXT_STEP_IDS`.
  `tests/unit/contract-coverage.test.ts` checks that this document's tables and
  those lists agree, and that §13 covers every matrix row exactly once.

---

## 16. Resolved contract issues

`tests/acceptance/CONTRACT-ISSUES.md` lists where this contract and the
matrix disagreed (items 1–5, 13–14) or where the contract was ambiguous (items 6–12).
Rule applied: the verified matrix is the source of truth; ambiguities take the
reading closest to the matrix. Interim policy: where a matrix question is open
or confidence is medium/low, the stricter documented reading is applied and the
item is flagged with the question ids.

| # | Item | Resolution in this contract |
|---|---|---|
| 1 | EL-011 scope | Trade-permit hazmat survey only for renovation work (`A.work in RENO`) in a pre-1990 building, per the matrix trigger; `work` is asked on trade permits (§10). Still flagged Q-HAZ-2. Narrowed further by item 23. |
| 2 | BP-MFC-019 scope | Strata approval letter only when `A.work in {tenant_improvement, alteration_interior}` on a strata unit, per the matrix trigger (any building type). Q-MFC-5. |
| 3 | F-LD-1 on a DEMO | Every `F-LD-1:*` line needs `isBP`: the matrix says the fees are collected at BP application. A separate DEMO has no ESC review fee. |
| 4 | Rock volume caps | The matrix gives the caps precisely (s.6.1.1), so they are coded: warning `rock-volume-cap` (400 m³ below 885 m², else 600 m³; RS/RD zones), flagged Q-SOIL-1 because the 800 m³ consolidated-lot cap and the +15 % variance cannot be read from the data. |
| 5 | PRE-ROCK | Per the matrix, shown as next step `rock-removal-permit`, no longer a prerequisite (`PREREQUISITE_IDS` no longer lists it). Fee and deposit unchanged. |
| 6 | Geothermal document permit | `MECH` when the project has a MECH permit item (primary or related), else `BP`. |
| 7 | Duplicate `not-pdf` | De-duplicated: at most one `not-pdf` per file. |
| 8 | Fee-line flags | Fee row = the only contribution; requirement rows are context rows (§6). |
| 9 | `F-PRE-*` flags | Only "as PRE-x" lines inherit; `F-PRE-HER-LC` is flagged Q-HER-2 for new work only. |
| 10 | Related SPR rows | `SPR-001` is always a contribution; `BP-SFD-029` too when `SFDTYPE` (§3). |
| 11 | Question rowIds | Only the rows of the permit applied for (§10). |
| 12 | BP-ACC-001 | Kept for `work == accessory_structure`: it is the same S05 s.4.3(b) exemption (§8). |
| 13 | BP-SFD-035 scope (code review S1) | `schedules-c` needs `isBP` (matrix "Applies to": Part 9 BP). Before, an SPR permit with `rp:fire_suppression` and no `building_type` defaulted to Part 9 and was told to provide BP Schedules C-A/C-B. |
| 14 | BP-SFD-002/003 scope (code review S2) | Survey and site plan fire on `SFD_SCOPE` (new, addition, alteration, repair or suite work on an SFD, duplex or coach house), per the matrix "Applies to" column (BP-SFD, BP-CH, BP-SFD-ALT). Decks, pools, solar, retaining walls and accessory buildings on a house lot follow their own rows (BP-ACC-003 survey only when protected trees are cut; BP-RW-003 site plan). |
| 15 | PRE-ENV creek branch (code review S3, open) | Kept narrower than the matrix's literal trigger (`creek_on_site OR within_15m_top_of_bank`): when `within_15m_top_of_bank == 'no'` the creek branch does not fire, because the bylaw test is development within 15 m. This is the one place the engine is less strict than the matrix text; it is to be confirmed with staff under Q-DP-8. |
| 16 | Interior-only work (workflow audit M12) | Policy question for staff: do BP-ALL-023, BP-ALL-024, PRE-ENV, BP-SFD-032, BP-SFD-023/024 and BP-ALL-009 apply to work entirely inside a building? Not decided by a rule: the form asks `interior_only` ("Is all of the work inside the building, with no change to the outside, the lot or the floor area?", with "Not sure"). `no` and `unknown` keep asking every site, tree, creek and variance question (stricter reading); only an explicit `yes` skips them, and then warning `interior-only-work` (flagged) tells staff to confirm. PRE-ENV's own OCP NE13 exemption lists interior renovations, so no requirement the matrix applies is dropped. `street_occupancy` is still asked. |
| 17 | Architect for one residential strata unit (workflow audit M13) | BP-MFC-006 and BP-TI-008 are written for MFC and TI scopes. For the interior of a single residential strata unit (`D.strataKind == unit`, interior alteration or repair) the rows are applied as written (stricter reading) and flagged for staff. The code part is pre-filled from the parcel as a suggestion the applicant confirms; "Not sure" keeps the §2.4 Part 3 default with `code_part` in `unsureAnswers`. |
| 18 | Homeowner permits (workflow audit C5) | `homeowner_doing_own_work` is asked only under `homeownerAllowed` (EL-007 "own home"; S05 s.14.9, s.15.4). A stale `yes` elsewhere no longer removes the contractor. Duplex, coach house and bare-land strata stay offered (less strict would be to refuse them) but warning `homeowner-permit-check` is flagged for staff. |
| 19 | Owner authorization on trade permits (workflow audit m7) | No change: BP-ALL-003 already applies to EL only, flagged ("EL?" in the matrix); MECH and SPR do not ask for it. |
| 20 | Registered Professionals question on small SFD works (workflow audit m11) | Not narrowed: BP-SFD-011 (Schedule B for every engaged professional) applies to any SFD scope, so the optional `registered_professionals` question stays on every BP. |
| 21 | District application forms (applicant walkthrough C1) | The online form is the application: the four District application forms are `when: 'generated'`, written into the package and never required uploads (§4.1). Flagged: staff may still ask for a signed paper form (open question for staff). |
| 22 | Several types of work (C2) | `additional_works` with per-work evaluation and merge (§2.5). `work` keeps its meaning (primary work), so every existing rule and answer stays valid. |
| 23 | EL-011 for trade work (M6) | The matrix row says "renovation work" and is NEEDS-STAFF. The trade permit asks `trade_opens_building` (pre-1990 renovation): `no` = no survey; `unknown` or unanswered = survey, flagged with the note that staff will confirm. |
| 24 | Building envelope RP for Part 3 interior work (M1) | BP-SFD-012's Part 3 branch is narrowed: it needs a chosen work and not `TI` (the row's "Applies to" excludes BP-TI). For an MFC interior alteration or an interior-only repair the matrix is unclear, so the stricter reading is kept and flagged with a note. |
| 25 | Architect, Schedule A, CFSP and Part 3 final package for interior work (M1) | Architect for one strata unit stays item 17, now with a note. Schedule A is flagged when every `rp:*` it coordinates is flagged. The construction fire safety plan (Q-FIRE-2) and `final-package-part3` are flagged with a note for TI and MFC alterations. The contacts step shows the same "Staff to confirm" and reason as the documents step (`staffNotes`). |
| 26 | Related electrical and plumbing permits (M7) | EL-001 (S05 s.15.1): an electrical permit is listed as related for a new building (not accessory), when `trade_work` includes electrical, and (flagged) for a new pool; BP-TI-004 contributions are flagged for TI. MECH-001: related plumbing permit when `trade_work` includes plumbing or `mech_scope`/the TI has a grease interceptor; SPR-001 when `trade_work` includes sprinklers. `trade_work` is asked on renovation building permits. |
| 27 | Home warranty (M8) | `home_warranty_route` (licensed builder, owner-builder, exempt, not sure) replaces the yes/no question; BP-ALL-016 fires for every route, with a route-specific document name, flagged when not sure. Older drafts' "Not sure" maps to "not sure". |
| 28 | Deck and pool drawings (M9) | BP-SFD-003 (site plan), BP-SFD-004 (floor/roof plans, deck) and BP-SFD-006 (cross-sections) are applied to decks and pools as the stricter reading and flagged with a note: item 14 kept them on `SFD_SCOPE` because the matrix rows name other scopes. `deck_height_m`, `deck_area_m2` and `pool_type` are asked. |
| 29 | Interior-only inferred from the work (M10) | `interior_only` is not asked for `alteration_interior` (it is implied); it is asked for TI, repair and suite work. Lot questions (ocean boundary, awning, variance, creek and similar) are not asked when `SITE` is false. The PRE-ENV interior warning needs an explicit `interior_only == yes`. |
| 30 | Bylaw climatic data and site disclosure (m4) | `climatic-data` only when `SITE`; `site-disclosure-may-apply` only for new buildings or additions under Part 3. |
| 31 | BC Hydro service (m13) | `bc-hydro-service` next step is `beforeIssuance`. |
| 32 | Minor demolition year (m15) | For a garage, accessory building, wall or other structure the record year is the house's, so `pre1990` reads `built_pre_1990` (asked). The DEMO-004 to -008 deposit tier stays as coded (Q-FEE-4 open). |
| 33 | Trade permit for a building under construction (M13) | `related_bp_number` (optional) is asked on trade permits for a new building and printed on the generated trade form. |
| 34 | "Staff to confirm" documents never block (applicant walkthrough 2, P2-1, critical) | Design rule: an `application` document with `staffToConfirm` and no valid upload is in `CompletenessResult.pendingStaffConfirmation`, never in `missing`, and never makes `ok` false; the manifest lists it in `pendingStaffConfirmation` and keeps `complete: true` when only those are missing (§11, §12). The documents step shows them as "Staff may ask for these", with the plain reason, upload optional. A file uploaded there is still validated. Documents the matrix requires firmly still block. Flow-dependency test: `tests/unit/applicant-walkthrough-2.test.ts`. |
| 35 | One strata unit: envelope and architect (P2-1) | BP-SFD-012 is about the building envelope; interior-only work in one strata unit (`D.strataKind == unit`, "Alteration: interior only", or repair with `interior_only == yes`) does not touch it, so no `rp:building_envelope`. BP-MFC-006 / BP-TI-008 are about common egress and fire separations (S05 s.9.3(b),(d)): for one unit the form asks `unit_affects_fire_separations`; `no` = no architect, `yes` = firm, `unknown` or unanswered = flagged (item 17). Schedule A follows the RPs (§4.2), so it goes when they go. The construction fire safety plan (BP-ALL-026, Q-FIRE-2) stays listed and flagged, so it no longer blocks (item 34). |
| 36 | Radio amplification (P3-1) | Checked against BP-MFC-009 / S24 s.4.3: exempt when ≤ 3 storeys and ≤ 400 m², or when every wood-frame condition holds; the question is asked only outside the size exemption and "Yes" means exempt. Not inverted, so the trigger is unchanged. A house over 400 m² that fails the wood-frame test is caught by the bylaw as written (the matrix note says so); it stays flagged Q-FIRE-3, now with a plain note, and no longer blocks (item 34). Multi-family and commercial buildings stay firm. |
| 37 | Arborist report (P3-2) | BP-ALL-024: the tree cutting permit comes "with an ISA-certified arborist report", so `arborist-report` (beforeIssuance, environment) is listed when `yes(protected_trees_to_cut)`, except for multi-family/commercial, which get BP-MFC-046's Tree Management Plan and arborist report. Trees within 3 m (BP-ALL-023): the matrix asks for barriers and a District Arborist inspection, not a document, so the next step `tree-protection-barriers` now names both; no tree protection plan document is invented. |
| 38 | EV charger / equipment site plan (P1-1) | EL-004's trigger is `heat_pump_generator_ac_ev` with no indoor/outdoor qualifier (the matrix does not say "outdoor"). The form asks `equipment_outdoors`: `yes` or unanswered = firm; `no` (all indoors, e.g. a charger on a garage wall) = flagged with a note; `unknown` = unsure. Flagged means it does not block (item 34). Dropping it outright for indoor equipment would be less strict than the matrix and is left to staff. |
| 39 | Plumbing quantities and pool (P6-1, n14) | UI only: the quantities a ticked scope needs for the fee (fixtures, hot water input, re-pipe units) are required and the section is labelled so; the others say "(optional)". `mech_scope` gains `pool_hot_tub`, which sets `mech.pool_hot_tub` (F-PL-4). |
| 40 | Unit or suite (P4-1, n14) | `unit_number` (optional text) for multi-unit buildings, TI, strata units and duplexes, pre-filled from `P.unit`. Read by no rule; in the summary of work and the package. |
