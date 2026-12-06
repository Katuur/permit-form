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
