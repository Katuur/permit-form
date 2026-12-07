# Contract issues found while writing the acceptance tests

These are places where `research/requirements-matrix.md` and
`docs/RULES-CONTRACT.md` disagree, or where the contract leaves the result
open. In every case the tests follow the contract, or they make no assertion
where the contract is ambiguous. Each item names the tests involved.

1. **EL-011 scope (hazmat on trade permits).** The matrix trigger is
   "`builtPre1990` and renovation work". Contract §13.6 fires for
   `(isEL || isMECH || isSPR) && pre1990` with no work condition, so an EV
   charger in a 1989 house asks for a hazmat survey. Tests follow the
   contract (`trade-permits.test.ts`, EL-011). Decide whether to add a work
   condition.

2. **BP-MFC-019 scope (strata approval letter).** The matrix trigger is
   `parcel.is_strata_unit && ans.work in {tenant_improvement, alteration_interior}`.
   The contract fires for any BP work except `demolition_only`, on any
   building type (including S01 types). Tests follow the contract
   (`bp-mfc-ti.test.ts`: "strata unit, SFD-type interior alteration"). With
   the matrix reading, the letter would be needed for an exterior repair only
   under a different row.

3. **F-LD-1 on a separate demolition permit.** The matrix says the land
   development review fees are "collected at BP application". Contract §6.1
   emits `F-LD-1:ESC` whenever `esc-plan` is emitted, and DEMO-006 emits
   `esc-plan` on a separate DEMO. So a DEMO-only application would get a $565
   ESC review fee. No test asserts either reading
   (`scenarios-real-parcels.test.ts`, scenario 3, does not check
   `feeSummary.application`). Say explicitly whether F-LD-1 lines need `isBP`.

4. **Rock-removal volume caps and the 885 m² lot-area boundary are not
   coded.** The matrix (PRE-ROCK notes, Bylaw 5130 s.6.1.1) gives caps of
   400 m³ (lot < 885 m²), 600 m³ (≥ 885 m²) and 800 m³ (consolidated lot), and
   blasting windows of 10 or 15 working days by lot size. The contract's
   `rock-removal-limits` warning ignores `lot_area_m2` and `rock_volume_m3`.
   The test lead asked for 885 m² boundary tests. The only test that can be
   written from the contract checks that a real 884 m² lot and a real 885 m²
   lot give the same outputs (`scenarios-real-parcels.test.ts`, "885 m² cap is
   not coded"). If the caps are to be shown (for example a `warning` when
   `rock_volume_m3` exceeds the cap for the lot), the contract needs a rule
   and a severity. That test will then need to change.

5. **PRE-ROCK as a prerequisite or a next step.** The matrix says that because
   the blasting or rock-breaking permit needs an issued BP, "show it as a
   next step". The contract makes it a prerequisite with `gate: beforeWork`,
   `blocks: []`. This works, but it is a choice the matrix did not make. Tests
   follow the contract.

6. **`geothermal-schedules` / `ocean-geothermal-approval` on a BP.** MECH-011
   fires for `isBP || isMECH`, but §4 fixes the documents' `permit` as `MECH`.
   On a BP with no related MECH permit (for example an addition with no
   drainage work), the document would belong to a permit that is not in
   `permits`. Tests check `permit: 'MECH'` only when `isMECH`. Consider "BP
   (MECH when isMECH)", as for `infiltration-design` and `dry-well-design`.

7. **Duplicate `not-pdf` in `checkCompleteness`.** §11 says a failed signature
   "adds a `not-pdf` error ... after any `validateUpload` errors". When
   `validateUpload` has already reported `not-pdf` (wrong extension or MIME
   type), this gives two `not-pdf` entries. The tests avoid that case: they
   use `bad-name` + bad bytes and expect `['bad-name', 'not-pdf']`. State
   whether to de-duplicate.

8. **Flags on fee lines that list requirement rows.** §6 says every fee line's
   `rowIds` starts with its fee row, "followed by the requirement rows". It
   does not say whether those requirement rows are **contributions**, whose
   flags count under §2.3, or **context** rows. Examples:
   - `F-MISC-1` is "–" in §6.1, but BP-ALL-015 is Q-AS-1.
   - `F-LD-1:TMP` is Q-FEE-6, but BP-SFD-022 is Q-LD-2 for a house under $500k.

   Tests assert amounts and row membership on these lines, never their flags.

9. **`F-PRE-*` flag inheritance.** §6.4 says "as PRE-WF" for F-PRE-WF but "–"
   for F-PRE-HER-LC, while the amount cell says F-PRE-HER-LC is "flagged
   Q-HER-2" for new work. If F-PRE-HER-LC also inherits PRE-HER-LC's Q-HER-1
   (the HCA taken from the applicant's answer), the exact `questionIds` set
   is unclear. Tests use "includes Q-HER-2" (`qIncl`) only.

10. **Related SPR permit rowIds.** §3 lists rows "BP-SFD-029, SPR-001" for the
    related SPR item. Tests assume both rows appear for a new SFD
    (`bp-sfd.test.ts`, BP-SFD-029). For a new commercial building they assert
    only `SPR-001`. Confirm that SPR-001 is always a contribution to the
    related SPR item, not only to the primary one.

11. **Question rowIds when one condition lists several rows.** For example,
    `building_type` lists BP-ALL-001, EL-001 and MECH-002 under one condition.
    §10 says `rowIds` is "the union of the rows of the conditions that hold".
    It is unclear whether all listed rows are cited, or only those relevant to
    `A.permit`. Tests assert only the relevant row (MECH-002 on a MECH permit,
    EL-001 for `contractor` on an EL permit).

12. **BP-ACC-001 extended.** The matrix trigger is
    `ans.building_type == accessory && floor_area_m2 < 10`. The contract also
    fires on `work == accessory_structure` for any building type. This
    extension is harmless and the tests follow it.

13. **Test wiring.** `vitest.config.ts` did not include `tests/acceptance`.
    The test writer added `'tests/acceptance/**/*.test.ts'` to `include`. This
    means `npm test` fails until the rules engine exists: every
    `evaluate`/`validateUpload`/`buildPackage` test throws "not implemented".
    Only `coverage.test.ts` and the constants and parcel-fact tests pass today.

## Resolution

Decided by the engineer implementing `src/rules/` (2026-12-06), under the
rule that the verified matrix is the source of truth and the interim policy
that open or medium/low-confidence items take the stricter documented reading
and are flagged with their question ids. The contract changes are in
`docs/RULES-CONTRACT.md` (summary table in §16) and `src/rules/contract.ts`.

**Contract changed to match the matrix (items 1–5)**

1. **EL-011**: trigger is now `(isEL || isMECH || isSPR) && pre1990 && A.work in RENO`
   (matrix: "builtPre1990 and renovation work"), still flagged Q-HAZ-2. `work`
   is asked on trade permits while the building may be pre-1990.
   *Tests changed* (`trade-permits.test.ts`): the three `[+EL-011]` tests now
   pass `work: 'alteration_interior'`; the `[-EL-011]` 1990 test passes it too
   so it still isolates the age boundary. *Test added*: `[-EL-011]` EV charger
   in a 1989 building without renovation work → no survey, `work` asked.
2. **BP-MFC-019**: trigger is now the matrix trigger,
   `isBP && P.is_strata_unit && A.work in {tenant_improvement, alteration_interior}`
   (any building type), Q-MFC-5. *No test change*: the existing tests use
   interior alterations (including "SFD-type interior alteration", which
   still fires under the matrix reading) and `demolition_only` (silent).
3. **F-LD-1 on a DEMO**: every `F-LD-1:*` line needs `isBP` (matrix: "collected
   at BP application"). *Test strengthened* (`scenarios-real-parcels.test.ts`,
   scenario 3): the comment saying the point was open is replaced by
   assertions that the DEMO has no `F-LD-1:ESC` and `feeSummary.application`
   = 2,015 + 96.
4. **Rock volume caps**: the matrix gives them precisely (s.6.1.1: 400 m³ below
   885 m², 600 m³ at or above), so they are coded as new warning
   `rock-volume-cap` (severity `warning`, RS/RD zones, lot area known, volume
   over the cap), flagged Q-SOIL-1 because the 800 m³ consolidated-lot cap
   and the +15 % variance cannot be read from the data (stricter cap used).
   *Test changed* (`scenarios-real-parcels.test.ts`): "885 m² cap is not
   coded" became "885 m² cap": 420 m³ warns on the 884 m² lot and not on the
   885 m² lot; all other ids are equal; 600 / 601 m³ boundary on the 885 m² lot.
5. **PRE-ROCK**: per the matrix ("show it as a next step"), it is next step
   `rock-removal-permit` (`afterIssuance`, row PRE-ROCK) and no longer a
   prerequisite (`PREREQUISITE_IDS` drops it). `F-PRE-ROCK`, `F-DEP-9` and
   `rock-removal-limits` now follow the next step. *Tests changed*
   (`prerequisites.test.ts`, 4 tests): `hasPre('PRE-ROCK', …)` →
   `hasNext('rock-removal-permit', { when: 'afterIssuance', flag: false, rows: ['PRE-ROCK'] })`
   and `noPre('PRE-ROCK')` → `noNext('rock-removal-permit')`; fee, deposit
   and warning assertions unchanged.

**Ambiguities (items 6–12)**: readings chosen, documented in
`docs/RULES-CONTRACT.md` §16; no test asserted them, and no test was changed.

6. Geothermal documents: `permit` is `MECH` when the project has a MECH permit
   item (primary or related), else `BP`.
7. `not-pdf` is de-duplicated (at most one per file).
8. Fee lines: the fee row is the only contribution; requirement rows are
   context rows and never change the flag.
9. Only "as PRE-x" fee lines inherit the prerequisite's flags; `F-PRE-HER-LC`
   is Q-HER-2 for new work, firm otherwise.
10. `SPR-001` is always a contribution to the related SPR item; `BP-SFD-029`
    too for SFD/duplex/coach house (both carry Q-FIRE-1 for a coach house).
11. Question `rowIds` cite only the rows of the permit applied for.
12. BP-ACC-001's `accessory_structure` extension is kept (same S05 s.4.3(b)
    exemption).

**Item 13**: unchanged (acceptance tests stay in `vitest.config.ts`).

**Other test changes**: `tests/unit/contract-coverage.test.ts` "contract
stubs" asserted that the functions throw "not implemented"; it now asserts
they are implemented (2 tests). No test was changed because it looked wrong
against the matrix beyond items 1–5: count **0**.

**Totals**: 10 existing tests modified (4 EL-011, 4 PRE-ROCK, 2 real-parcel
scenarios), 1 acceptance test added, 2 unit stub tests updated.

## Code review follow-up (2026-12-06)

The code review (`docs/reviews/code-review.md`, spec items S1 and S2) found two
places where the contract was broader than the matrix "Applies to" column. The
matrix is the source of truth, so the contract (§4.2, §13.2, §16 items 13–14)
and the code were changed.

14. **BP-SFD-035 (Schedules C) on a sprinkler permit (S1).** The matrix
    applies the row to "Part 9 BP". `schedules-c` now needs `isBP`.
    *Tests*: no existing test asserted the old reading, so none was changed.
    *Test added* (`bp-sfd.test.ts`): `[+SPR-002] [-BP-SFD-035]` sprinkler-only
    permit with 30 heads gets `rp:fire_suppression` and no `schedules-c`.
15. **BP-SFD-002/003 (survey and site plan) for any work on a house lot
    (S2).** The matrix "Applies to" is BP-SFD, BP-CH, BP-SFD-ALT, so both rows
    now fire on `SFD_SCOPE` instead of `isBP && SFDTYPE`. A deck, pool, solar,
    retaining-wall or accessory job follows its own rows (BP-ACC-003,
    BP-RW-003, S43). *Tests*: no existing test asserted the old reading, so
    none was changed. *Tests added* (`bp-sfd.test.ts`): deck and solar on an
    SFD lot → no `site-survey`, BP-SFD-002/003 silent; new coach house →
    survey and site plan still fire.

## Workflow audit (2026-12-07)

`docs/reviews/workflow-audit.md` asked the form to use what the parcel record
says. The contract changes are in RULES-CONTRACT.md §2.1 (what the record
says), §2.2 (scope multi-selects), §2.4 (new predicates), §4.2 (architect for
a strata unit), §8 (7 new warnings), §10 (question conditions) and §16 items
16–20 (staff-policy decisions).

**Acceptance tests changed**: **0**. Every existing acceptance test passes
unchanged. The new inputs are optional: with no `el_scope`, `mech_scope`,
`interior_only` or `existing_building` the engine asks the same questions and
applies the same rows as before.

**Acceptance tests added**: `tests/acceptance/workflow-audit.test.ts` (40
tests) on real parcels (2586 Nelson Ave, 7255 Arbutus Pl, 201-475 13th St,
1460 Esquimalt Ave, 1403 Marine Dr and others). One warning was first written
to cite MECH-002; the existing `[-MECH-002]` test caught it, and the warning
now cites MECH-001 (the row that applies). The test was not changed.

**Unit tests changed** (each because the UI moved, not to relax a check):

- `tests/unit/review-fixes.test.ts`: the "unknown version" fixture used
  version 3, which is now the current draft version; it uses 4.
- `tests/unit/step-order.test.ts`: the saved version is `DRAFT_VERSION`
  instead of the literal 2; the EL contractor case adds the FSR name and number
  (now required on electrical permits, M15/S46); the "who is applying" check
  moved from the Project step to the contacts step (M16).

**Unit tests added**: `tests/unit/derive.test.ts` (43, including "every current
use in public/data is mapped") and `tests/unit/workflow-ui.test.ts` (20:
pre-fill, trade mapping, generated summary, contractor as applicant, roles,
version-2 draft migration).

**End-to-end tests changed** (the flow changed; every check kept where the
behaviour still exists):

- Who is applying is chosen on the contacts step (M16): `choosePermit` keeps
  the role and `fillApplicant` chooses it. The role-hint, tenant-rule,
  mailing-address and old-draft tests check the role on the contacts step.
  The keyboard test no longer arrows through the role radios on Project (they
  are not there); it still arrows through the permit radios.
- The description is no longer typed on Project (C4). Journeys rely on the
  generated summary; the draft-reload test edits `#description` on Project
  details and checks it survives the reload there.
- The error-summary test (A2, N4) uses the permit radio instead of the
  description to show that the summary stays frozen while fixing.
- Trade journeys answer "Where is the work?" (C2) and the scope lists (M8,
  M10); the homeowner question is answered on the contacts step (M14, M16).
- A District-records card replaces the building-type radios until "Change" is
  pressed: `answer()` presses it first. `answerRest()` accepts "Is that
  right?" record values.

**End-to-end tests added**: `tests/e2e/workflow-audit.spec.ts` (5): the owner's
report (2586 Nelson Ave + Electrical: "Single family house" pre-filled, no
"New construction", no description on Project), vacant lot, strata unit
interior, commercial tenant improvement, demolition.

## Applicant walkthrough (2026-12-07)

`docs/reviews/applicant-walkthrough.md` walked the form as applicants. The
contract changes are in RULES-CONTRACT.md §2.4 (new predicates, `staffNotes`),
§2.5 (several types of work), §4.1 (generated application forms), §12
(`forms/` in the package) and §16 items 21–33.

**Acceptance tests changed** (each to follow a decision recorded in §16, none
to relax a check):

- `bp-common`, `bp-mfc-ti` (BP-ALL-001 / BP-MFC-001), `demolition` (DEMO-001),
  `trade-permits` (EL-001, MECH-001): the District application form is
  `when: 'generated'` and flagged, not a firm `application` upload (C1, §16
  item 21). The online form is the application; staff may still ask for a
  signed paper form, which is the open question the flag carries.
- `bp-mfc-ti` awning (BP-MFC-020): the TI fixture adds `interior_only: 'no'`.
  Interior-only work no longer asks about awnings over public property (M10,
  item 29), so the test states that the work is outside too.
- `bp-sfd`: deck site plan `[-BP-SFD-003]` → `[+BP-SFD-003]` flagged; pool
  cross-sections `[-BP-SFD-006]` → `[+BP-SFD-006]` flagged; deck
  `[-BP-SFD-006]` → `[+BP-SFD-004] [+BP-SFD-006]` flagged (M9, item 28: stricter
  reading, flagged because the rows' "Applies to" may not cover decks and
  pools). The `[-BP-SFD-006]` check moved to solar panels, which still get no
  cross-sections. The climatic-data test uses an addition (m4, item 30).
- `excluded-and-general`: asks `home_warranty_route` instead of
  `residential_hpa_applies` (M8, item 27).
- `scenarios-real-parcels`: new-house and new-building scenarios list
  `EL:related` (EL-001, M7, item 26); the restaurant TI with a grease
  interceptor lists `MECH:related`; the TI scenario expects no
  `site-disclosure-may-apply` (m4, item 30).
- `trade-permits`: `[-EL-001]` on a BP now uses an interior alteration with no
  electrical work, and a new `[+EL-001]` test covers the related electrical
  permit for a new house (item 26). `bc-hydro-service` is `beforeIssuance`
  (m13, item 31: EL-008 says before work).
- `upload-package`: the zip has `forms/S01-building-permit-application.html`
  (C1, §12).
- `workflow-audit`: `interior_only` is implied, not asked, for
  "Alteration: interior only" (M10, item 29).

**Tests added**: `tests/unit/applicant-walkthrough.test.ts` (114 tests):
no required upload of a District form for every permit, building type and
work (flow-dependency rule); multi-work unions (deck + pool, addition +
suite, one application fee and one damage deposit); the review shows every
contact entered (licences, FSR, owner 1 as applicant, required
professionals); draft version 3 → 4; contacts and documents agree on
"Staff to confirm"; trade hazmat survey; home-warranty routes; separate
fee lines in the side panel. Plus a `[+EL-001]` acceptance test.

**Unit and e2e tests changed**: `step-order` (a contractor applying is the
contractor by default, M3), `review-fixes` (unknown draft version is now 5),
`workflow-ui` (demolition is no longer pre-filled, m12; the structure is,
M14); e2e helpers choose "Someone else" for a named owner, the electrical
value is answered after the scope (m1), interior-only work skips the lot
questions (M10), new houses answer who builds them (M8).

## Applicant walkthrough, pass 2 (2026-12-07)

`docs/reviews/applicant-walkthrough-2.md` (1 critical, 6 major, 17 minor). The
decisions are RULES-CONTRACT.md §11, §12 and §16 items 34–40.

- **34 (P2-1, critical): design rule.** A document marked "Staff to confirm" never
  blocks the package: it is `pendingStaffConfirmation`, not `missing`; the
  manifest keeps `complete: true` when only those are missing. Documents the
  matrix requires firmly still block.
- **35 (P2-1):** interior-only work in one strata unit gets no envelope
  professional (BP-SFD-012 is about the envelope); the architect (BP-MFC-006,
  BP-TI-008) is gated by `unit_affects_fire_separations`. Open for staff: the
  CFSP for one unit (Q-FIRE-2) stays listed, flagged.
- **36 (P3-1):** radio amplification logic checked against S24 s.4.3; not
  inverted, unchanged. Houses stay flagged Q-FIRE-3 (now non-blocking).
- **37 (P3-2):** arborist report from BP-ALL-024. No tree protection plan
  document: BP-ALL-023 asks for barriers and an inspection, not a document.
- **38 (P1-1):** EL-004 has no indoor/outdoor qualifier in the matrix, so
  indoor equipment keeps the site plan as "staff to confirm" (non-blocking)
  rather than dropping it. **Question for staff:** is a site plan needed for an
  EV charger inside a garage?
- **39, 40:** plumbing quantities, pool scope, unit or suite (UI only).

**Acceptance tests changed** (both follow item 34, none relaxes a check):

- `upload-package` "bytes without the PDF signature" and "allowIncomplete":
  the fixture's SFD interior-alteration site plan is "staff to confirm", so without a valid upload it is now `pendingStaffConfirmation`
  instead of `missing`. The invalid file still makes `ok`/`complete` false; the
  tests assert both lists.

**Tests added**: `tests/unit/applicant-walkthrough-2.test.ts`: the flow-dependency
rule "no staffToConfirm document ever blocks download" over every permit,
building type and work on three parcels, with and without "Not sure"
answers; the condo kitchen (201-475 13th Street), radio amplification, trees,
the EV charger at 2586 Nelson Avenue, plumbing quantities, stale contractor
fields (B-1), unit or suite, VCH suggestion and minors. The screenshot spec
asserts and captures the "Staff may ask for these" group.
