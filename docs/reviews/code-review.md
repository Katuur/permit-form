# Code review: `claude/project-thread-ctl2q3` since `3b69465`

Reviewer: code-review agent (read-only). Date: 2026-12-06.
Scope: every change since `3b69465` except the content of `research/*.md` and `data/*.json`.

## State of the branch

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 14 files, 854 tests, all pass |
| `npm run build` | pass (`dist/` JS 201 kB, 63 kB gzip) |
| e2e (Playwright) | not run in this review (CI runs it) |
| Working tree | clean |

**Counts: 0 blockers, 8 should-fix, 13 nits.**

## Axis 1: spec (contract and matrix)

### Method

I compared each rule module in `src/rules/` with its rows in `docs/RULES-CONTRACT.md` §3–§13. For thresholds, I also checked the matrix trigger column in `research/requirements-matrix.md`. I spot-checked about 150 rows, well over the 40 asked for:

- **common.ts**: BP-ALL-001…004, 008…012, 014…016, 018, 019, 025, 026, 028, 029, plus the next steps for 020…023, 027 and 030.
- **sfd.ts**: BP-SFD-001…007, 010, 014…028, 033, 034, 036 and 037; BP-ALT-001…003, 007 and 008; BP-CH-001, 003…005; BP-SS-001…007.
- **rp.ts**: BP-SFD-007, 008, 009, 011…013, 017 and 035; BP-ALT-004…006; BP-RW-002; BP-SOL-004; BP-MFC-003, 006, 007 and 024; BP-TI-008 and 010; BP-ACC-005; BP-POOL-005; SPR-002; the Schedule A rules (S43 two-Schedule-B rule and the flagged fallback).
- **small-works.ts**: BP-ACC-001 and 003; BP-RW-001 and 003; BP-POOL-001…004, 006 and 008; BP-SOL-001…005; BP-OTH-001…003.
- **demolition.ts**: DEMO-001, 003…007, 009, 011…013, 015…017, and BP-SFD-031.
- **mfc-ti.ts**: BP-MFC-002…005, 008…011, 014, 015, 017…023, 025…049; BP-TI-002, 004…007 and 009.
- **trades.ts**: EL-001, 003…005, 007, 008, 010, 011 and 013; MECH-001…004, 006…008, 010…013; SPR-001 and 003…005; GAS-001 and 002.
- **prerequisites.ts**: every PRE-* row, every flag branch (Q-DP-2/9, Q-DP-7, Q-DP-8, Q-DP-5, Q-HER-1, the PRE-CH storeys and basement branches), the PRE-TREE substitution and context rows, and the rock caps (885 m², 400 and 600 m³).
- **questions.ts**: all of §10.
- **fees.ts**: every line in §6.1–§6.4 and the §6.5 summary.

**Result.** The modules match the contract row for row: triggers, thresholds (55 m², 46 m², 1.2 m, 10 m², more than 20 sprinkler heads, $500k / 20 units, 3 storeys / 400 m², 885 m²), staffToConfirm and Q ids, context rows, and the permit, department and gate assignments. The fee formulas match the matrix "Fees" section:

- I checked F(V) and E(v) by hand at every tier boundary. Both are continuous and agree with the contract's worked examples: F(250k) = 3,751.50, F(300k) = 4,451.50, F(1M) = 13,339, E(5k) = 490, E(20k) = 1,295, E(300k) = 8,585.
- The deposit clamps, LD-1 tiers, PL/DR/HW/SP formulas, the PRE fee tiers and the rounding are correct.
- Worked example A works out: F-BP-1 = 12,179, F-BP-2 = 6,089.50, F-DEP-2 = 6,750.

All 21 excluded rows in §14, including **EL-012 (UNSUPPORTED)**, are absent from `src/`: a grep finds no emit naming them. Every NEEDS-STAFF row in the matrix (BP-ALT-007, BP-RW-005, BP-POOL-008, DEMO-011, EL-011, EL-013, GAS-002) is coded with its flag.

Every spec finding below is a place where the contract itself is silent or questionable. The code follows the contract in each case.

### S1. should-fix: `schedules-c` (a BP document) is emitted on a sprinkler-only application

- **Where:** `src/rules/rp.ts:90`, `src/rules/evaluate.ts:224-267` (`documentPermit` defaults to `BP`).
- **What's wrong:** `evaluate(null, { permit: 'SPR', sprinkler_heads_new_or_relocated: 30 })` returns `schedules-c` with `permit: 'BP'`. `rp:fire_suppression` (SPR-002) counts as an `rp:*` document, and `codePart` defaults to 9 when `building_type` is absent. So an SPR applicant is told they need Building Permit Schedules C-A/C-B. Contract §4.2 literally allows this, but BP-SFD-035 applies to "Part 9 BP" in the matrix.
- **Suggested fix:** emit `schedules-c` only when `c.isBP`. Change §4.2 of the contract to match, and add an acceptance case for SPR.

### S2. should-fix: BP-SFD-002/003 require a site survey for every BP whose `building_type` is a house, including a deck, pool, solar or retaining-wall job

- **Where:** `src/rules/sfd.ts:27-28` (contract §13.2 "every S01 application, any work").
- **What's wrong:** an SFD-lot deck (`building_type: 'sfd', work: 'deck'`) gets `site-survey` from BP-SFD-002 as a firm requirement. The accessory-specific row BP-ACC-003 requires a survey only when protected trees are cut. The same applies to solar: the S43 list has no topographic survey. The contract's "any work" reading is broader than the matrix "Applies to" column for BP-SFD-002 (BP-SFD, BP-CH, BP-SFD-ALT).
- **Suggested fix:** limit BP-SFD-002/003 to `SFD_SCOPE`, or flag them with a Q id when the work is not in `SFD_SCOPE`. Record the decision in the contract.

### S3. nit: PRE-ENV is narrower than the matrix's literal trigger

- **Where:** `src/rules/prerequisites.ts:82-93` (contract §5).
- **What's wrong:** the matrix gives `creek_on_site OR within_15m_top_of_bank`. The contract and the code drop the creek branch when `within_15m_top_of_bank == 'no'`. This is defensible, because the bylaw test is development within 15 m. It is the one place the code is less strict than the matrix text, against the §16 interim policy ("stricter documented reading").
- **Suggested fix:** confirm with staff (add it to Q-DP-8), or note the deviation in contract §16.

### S4. nit: `contractor_business_licence` fallback is computed but never used

- **Where:** `src/rules/engine.ts:158, 266`; contract §2.2.
- **What's wrong:** `Ctx.contractorBusinessLicence` implements the §2.2 rule "read from `contractor.business_licence` when absent", but no rule reads it. The question's `answered` flag stays false even when the licence was typed in the contractor block.
- **Suggested fix:** either use it for `answered` in `questions.ts`, or delete the field and drop the sentence from §2.2.

## Axis 2: correctness and quality

### C1. should-fix: the signed declaration is not in the application package

- **Where:** `src/ui/app.ts:458`, `src/rules/package.ts` (whole `renderSummary`); contract §12.
- **What's wrong:** the Review step requires the "true and complete" tick and a typed signature (`validate.ts:140-141`). `buildPackage` only receives `{ parcel, answers, uploads }`, so neither `manifest.json` nor `summary.html` records the declaration, who signed it, or when. The District copy cannot show that the applicant declared anything.
- **Suggested fix:** add an optional `declaration: { truthful, signature, signedAt }` to `PackageState` and the manifest. Render it in the summary, escaped. Update contract §12 and add one package test.

### C2. should-fix: a malformed saved draft can crash the app on every load

- **Where:** `src/ui/state.ts:159-170` (`loadDraft`), `src/ui/app.ts:55, 140-163`.
- **What's wrong:** `loadDraft` checks only `version === 1` and then spreads the stored object over `blankDraft()`. Nothing checks the types inside it. `evaluate` throws on several non-array values, and I confirmed each one with a probe:
  - `registered_professionals: 5` throws "number 5 is not iterable" (`rp.ts:25`);
  - `occupancy_classes: 'A1'` throws "`.some` is not a function" (`mfc-ti.ts:102`);
  - `mech.utility_services_m: 30` throws "`.forEach` is not a function" (`fees.ts:297`).

  `d.owners` that is not an array also breaks `compile`. Because `render()` runs in `start()` and saves the same draft again, the page stays blank until the user clears site data by hand. A schema change in a later build would cause the same lock-out. Contract §1 also says `evaluate` "never throws for any `Answers` object".
- **Suggested fix:**
  - Validate the draft shape in `loadDraft` (arrays, strings, enum values), dropping bad fields or falling back to `blankDraft()`.
  - Wrap the first `render()` in try/catch so it resets to a blank draft.
  - In the engine, read the array fields through an `arr(x)` helper that returns `[]` for anything that is not an array.

### C3. should-fix: stale parcel snapshot kept in the draft after a data refresh

- **Where:** `src/ui/state.ts:34` (the `parcel` object is stored whole), `src/ui/app.ts:110` (`ensureCandidates` with stored `address.rows`).
- **What's wrong:** the draft stores the decoded `Parcel` and the `rows` indices from `parcels.json`. After `build-parcels.py` and `data:sync` publish a new snapshot, a returning user keeps the old zone, DPA and year-built facts. Their old `rows` indices may also point at different parcels, so the multi-parcel picker would show the wrong candidates.
- **Suggested fix:** on load, compare `draft.parcel.data_as_of` with the `dataAsOf` of the address index. If they differ, re-resolve the parcel by PID or folio, or clear the parcel and ask the user to pick the address again.

### C4. should-fix: zip entry directory is not sanitised (path traversal possible from tampered answers)

- **Where:** `src/rules/package.ts:77`.
- **What's wrong:** `dir = requirementId.replace(/:/g, '-')`. The `rp:<discipline>` ids come from `answers.registered_professionals`, which are not checked against `DISCIPLINES`. A probe with `registered_professionals: ['../../evil']` emits document `rp:../../evil`. An upload for it would be stored as `uploads/rp-../../evil/01-x.pdf`, and one more `../` escapes the extraction root (zip-slip). `safeName` is safe for the file part. The only way in today is a hand-edited localStorage draft, so the exposure is low, but the package builder should not trust its inputs.
- **Suggested fix:**
  - In `rp.ts`, keep only values that appear in `DISCIPLINES`.
  - In `package.ts`, build `dir` with the same `[a-z0-9._-]` cleaning as `safeName`, and reject `.` and `..` path segments.
  - Add a package test with a hostile `requirementId`.

### C5. should-fix: package size and file-count limits are bypassed by "download incomplete"

- **Where:** `src/rules/package.ts:65, 70-79, 114`.
- **What's wrong:** with `allowIncomplete`, every valid upload is zipped even when `completeness.tooLarge` (over 250 MiB) or `tooManyFiles` (over 10) is true. `zipSync` then holds the whole archive in memory on the main thread. The app also reads every accepted file fully into memory at upload time (`app.ts:411-433`) without checking the running total.
- **Suggested fix:**
  - Refuse to build when `tooLarge` is true, even with `allowIncomplete`.
  - Cap the files per requirement at `MAX_FILES_PER_REQUIREMENT` when building.
  - In `addFiles`, reject a file that would push the running total past `MAX_PACKAGE_BYTES`.

### C6. should-fix: the engine accepts negative and zero counts

- **Where:** `src/rules/engine.ts:169-172` (`num`), `src/rules/fees.ts:188, 341, 364`.
- **What's wrong:** the UI's `parseNumber` rejects negatives, but `evaluate` does not:
  - `construction_value: -5` on a temporary building gives `F-DEP-8 = -0.50`.
  - `protected_trees_count: 0` gives `F-PRE-TREE = 210` and `F-DEP-7 = 0`.

  The second case can be seen in the live aside panel before Continue enforces `min: 1`. The contract says V ≥ 0 but never says what to do otherwise.
- **Suggested fix:** in `makeCtx`, treat negative numbers as absent. In the tree fees, use `Math.max(1, n)`. State both rules in contract §2.2.

### C7. should-fix: CI uses actions pinned by tag, and the deploy can be cancelled mid-flight

- **Where:** `.github/workflows/ci.yml:12-14, 22-23, 36, 60, 68-73`.
- **What's wrong:**
  1. The `actions/*@v4`, `@v5` and `@v3` tags can move. The deploy job has `pages: write` and `id-token: write`, so it should run only immutable code.
  2. The workflow-level `concurrency: ci-${{ github.ref }}` with `cancel-in-progress: true` also covers the deploy job. A second push to `main` cancels the first run, which can include a deploy already in progress. The `pages` group in the deploy job does not prevent this.
- **Suggested fix:**
  1. Pin each action to a commit SHA with a version comment.
  2. Set `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`.

Otherwise the workflow is correct: `npm ci` uses the lockfile, the steps run in the right order, the `dist` artifact passes from `check` to `deploy`, `base: '/permit-form/'` is set in `vite.config.ts`, `old-prototype/` is copied to `dist/old-prototype/` (it is tracked in git), `.nojekyll` is added, and the Pages actions are the right ones. `docs/DEPLOY.md` explains the one-time switch of the Pages source.

### C8. should-fix: the MyDistrict access code is collected and then silently discarded

- **Where:** `src/ui/views.ts:351-358`, `src/ui/state.ts:175`, `src/rules/package.ts:92`.
- **What's wrong:** removing the code from the draft and the package works as specified, and I verified it. The result is that the field does nothing: its hint says the code is "used to view permit status and book inspections online", but the code never reaches the District. It is also echoed back into the `value` attribute of a password input on every re-render (`views.ts:351`), so it sits in the DOM.
- **Suggested fix:** remove the field (the preferred fix). If it stays, say plainly that the code is not included in the package, and do not render `value=` for it.

### Nits

- **N1.** `src/ui/views.ts:234`: `zone_bylaw_url` goes into `href` with its scheme unchecked. It is escaped, and the data today is all `https://westvancouver.ca/...`. But a parcel object restored from localStorage could carry `javascript:`. Render the link only when the URL starts with `https://`.
- **N2.** `index.html`: no Content-Security-Policy. The app makes only same-origin `fetch` calls and has no inline script. `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'">` would harden it. Check that the Vite build output works under it.
- **N3.** `src/ui/state.ts:151`: `askedFields` is exported and never used (dead code).
- **N4.** `src/ui/validate.ts:135`: the message hard-codes "10 files". Use `MAX_FILES_PER_REQUIREMENT`.
- **N5.** `src/ui/app.ts:411-433`: `addFiles` counts existing files before an `await`. Two quick selections for the same document can pass the per-document limit; `checkCompleteness` catches it later.
- **N6.** `src/ui/app.ts:403-407` and `pickMatch`: if a parcel table load fails, the promise rejects with no handler, and a slower earlier pick can overwrite a later one. Add a `catch` and a request token.
- **N7.** `src/ui/app.ts:289-296` (`updateMech`, list kind): invalid entries are dropped without telling the user. `1,500` is read as `[1, 500]`.
- **N8.** `src/rules/package.ts` `renderSummary`: with a manually typed address (`site_address`), the Property section still says "No address matched", and the file name uses `no-address`. Show `site_address` there.
- **N9.** `src/rules/row-sources.ts` is generated from the matrix by `scripts/gen-row-sources.mjs`, but no test checks that it is current. The `public/data` copies have such a test (`parcels.test.ts:319`); add the same kind of test here.
- **N10.** `src/rules/questions.ts:125`: when a coach house is also a secondary-suite job (`CH && SS`), `suite_rented` cites only BP-CH-005 and drops BP-SS-006.
- **N11.** Fees UI and the package summary: "due with application" and "due at issuance" are summed separately. If the application fee is credited at issuance (Q-FEE-1, still open), the total is overstated. The matrix asks that F-BP-2 be labelled "credited? unconfirmed". The staff badge covers this only partly; add the words.
- **N12.** `old-prototype/index.html:40` (unchanged from main, still deployed) loads the Google Maps JS API with a placeholder key. That is a third-party request on page load, and it fails at runtime. Not new, but it is the one external call on the deployed site.
- **N13.** Repo hygiene: the 4 MB parcel snapshot is committed twice (`data/` and `public/data/`). A drift test guards against divergence, so this is acceptable for now. Consider generating `public/data/` at build time instead.

## Checked and fine

- **XSS.** `html` escapes every interpolated value (`& < > " '`). `raw()` is used only with constant markup, and every attribute interpolation is quoted. No `innerHTML` takes user text: `morphInto` parses only `html` output in an inert `<template>`. `summary.html` escapes every user and data value. File names are escaped in the views (`data-name`) and in the summary.
- **Privacy.**
  - No analytics, beacons or third-party requests in the new app. The only `fetch` calls are same-origin `data/*.json`.
  - The parcel data has no owner fields: `build-parcels.py` reduces heritage records to folio and status.
  - The MyDistrict code is stripped from the draft, the manifest and the summary.
  - Uploaded files are kept in memory only.
  - The test banner tells users not to enter real personal data. The draft, which includes names and contacts, is in localStorage until "Start over".
- **Upload validation** follows §11: PDF extension and MIME type, `%PDF-` within the first 1024 bytes, 25 MiB per file, a 150-character name, and no slashes or control characters. Zip file names are built by `safeName` (`[a-z0-9._-]`, prefixed `NN-`), so the file part cannot traverse (but see C4 for the directory part).
- **Strata, multi-parcel, null parcel and unknown answers:**
  - A multi-parcel address blocks Continue until one parcel is picked.
  - A null parcel falls back to the DPA questions and emits `no-parcel`.
  - `is_strata_unit` drives BP-MFC-019 only, as the contract requires.
  - An `'unknown'` answer fires the rule and is flagged.
  - An absent exemption input fires the rule and is flagged.
- **Dependency pinning.** Every dependency is pinned exactly in `package.json`, with a lockfile. The only runtime dependency is `fflate`. `engines` asks for Node 22.12 or later, which matches CI's Node 22.

## Resolution

Engineer follow-up, 2026-12-06. Commits on `claude/project-thread-ctl2q3`:
`95c8870` (S1, S2), `1d96f92` (rules and package), `bbb02c4` (CI),
`76436d8` (applicant form). Tests are named after the item in
`tests/unit/review-fixes.test.ts`, `tests/acceptance/bp-sfd.test.ts` and
`tests/e2e/review-fixes.spec.ts`.

### Spec

| Item | Status | Notes |
|---|---|---|
| S1 | Fixed (`95c8870`) | `schedules-c` needs `isBP` (matrix "Applies to": Part 9 BP). Contract §4.2 and §16 item 13; CONTRACT-ISSUES.md item 14; acceptance test for an SPR-only application. |
| S2 | Fixed (`95c8870`) | BP-SFD-002/003 fire on `SFD_SCOPE` (matrix "Applies to": BP-SFD, BP-CH, BP-SFD-ALT). Contract §13.2 and §16 item 14; CONTRACT-ISSUES.md item 15; tests for deck, solar and a new coach house. No existing test asserted the old reading, so none was changed. |
| S3 (nit) | Documented (`1d96f92`) | Kept as coded; recorded as contract §16 item 15, to be confirmed with staff under Q-DP-8. |
| S4 (nit) | Fixed (`1d96f92`) | The question's `answered` flag uses the `contractor.business_licence` fallback (§2.2). |

### Correctness and quality

| Item | Status | Notes |
|---|---|---|
| C1 | Fixed (`1d96f92`, `76436d8`) | `PackageState.declaration` → `manifest.declaration` (`truthful`, `signature`, `signedAt`) and a Declaration section in `summary.html` (escaped). The app passes it with the signing time. Contract §12. |
| C2 | Fixed (`1d96f92`, `76436d8`) | `src/rules/sanitize.ts` cleans answers in `evaluate` and `buildPackage` (lists, objects, negatives). `normalizeDraft` checks every draft field; the first render falls back to a blank form. |
| C3 | Fixed (`76436d8`) | The draft records the snapshot date of its address rows. If it differs from the address index, the address is looked up again (parcel picked again by PID for a multi-parcel address); if it is gone, the applicant is asked to search again. |
| C4 | Fixed (`1d96f92`) | `registered_professionals` keeps only `DISCIPLINES`; `safeDir` cleans zip directories (no `..`, no `/`). |
| C5 | Fixed (`1d96f92`, `76436d8`) | No build over 250 MiB even with `allowIncomplete`; at most 10 files per document zipped; `addFiles` refuses a file that would pass 250 MiB. |
| C6 | Fixed (`1d96f92`) | Negative numbers are absent; 0 trees counts as 1 in the tree fees. Contract §2.2. |
| C7 | Fixed (`bbb02c4`) | Actions pinned to commit SHAs (resolved with `git ls-remote`) with version comments; `cancel-in-progress` is false on `main`. |
| C8 | Fixed (`76436d8`) | Field removed. The Review step explains that the code is set when actually applying to the District. The draft and package still strip any stored code. |

### Nits

| Item | Status | Notes |
|---|---|---|
| N1 | Fixed (`76436d8`) | Zone link rendered only for `https://` URLs. |
| N2 | Fixed (`76436d8`) | CSP meta: `default-src 'self'`, `script-src 'self'`, no objects or form actions. `style-src` also allows `'unsafe-inline'` for the progress meter width and Vite's dev-server CSS. All e2e tests run against the built app with the policy in place. |
| N3 | Fixed (`76436d8`) | `askedFields` removed. |
| N4 | Fixed (`76436d8`) | The message uses `MAX_FILES_PER_REQUIREMENT`. |
| N5 | Fixed (`76436d8`) | Limits checked again after the file is read. |
| N6 | Fixed (`76436d8`) | Request token on address and parcel picks; load failures show a message. |
| N7 | Fixed (`76436d8`) | Unreadable plumbing quantities are kept as typed and reported on Continue. Lists are separated by semicolons or spaces, so "1,500" is read as 1500. |
| N8 | Fixed (`1d96f92`) | The summary shows `site_address`; the file name uses it when no parcel matched (e2e expectation updated). |
| N9 | Fixed (`76436d8`) | `gen-row-sources.mjs --check` plus a unit test. |
| N10 | Fixed (`1d96f92`) | `suite_rented` cites both BP-CH-005 and BP-SS-006. |
| N11 | Fixed (`76436d8`, `1d96f92`) | F-BP-2 is labelled "credited against the permit fee at issuance? Not confirmed", with a note under the totals in the UI and the summary. |
| N12 | Not fixed | `old-prototype/` is the unchanged legacy page, deployed on purpose for comparison. Removing its Maps script changes that page, so the owner should decide. |
| N13 | Not fixed | Acceptable per the review; the drift test still guards the two copies. |
