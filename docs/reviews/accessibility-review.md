# Accessibility and plain-language review

Branch `claude/project-thread-ctl2q3`, production build (`vite build` + `vite preview`, base `/permit-form/`), reviewed 2026-12-06.
Standard: WCAG 2.1 AA. Reading-level target: grade 8.

## How it was tested

- Playwright (Chromium) drove all 6 steps in 3 scenarios, mostly using the keyboard (Tab, arrows, Enter, Escape):
  1. **4230 Rockridge Crescent**: new single family house, replacing a 1979 house, wildfire DPA. Owner applies. Viewport 1280 px.
  2. **107-575 16th Street**: commercial strata unit, tenant improvement (dental office). Tenant applies, owner is a company. Viewport **320 px**.
  3. **672 11th Street**: demolition permit for a 1927 house. Demolition contractor applies. Viewport 640 px (the same as 200% zoom on a 1280 px screen) with the WCAG 1.4.12 **text-spacing** override applied.
- `@axe-core/playwright` ran on every step, with tags wcag2a/aa, wcag21a/aa and best-practice, both before and after the step had errors and before and after fields were filled.
- Contrast ratios were calculated from the custom properties in `src/styles.css`.
- Each step was checked for reflow: no element ends past the viewport, and `scrollWidth` equals `clientWidth`. Labels, pills and buttons were checked for clipping under text spacing.
- Screenshots (deviceScaleFactor 1): `/tmp/a11y-shots/staff-tooltip-stuck-open.png` and `/tmp/a11y-shots/staff-tooltip-mobile-375.png`.

## Summary

| Severity | Count |
|---|---|
| Blocker | 0 |
| Should-fix | 12 (7 accessibility, 5 plain-language/content) |
| Nit | 12 |

Nothing stops a keyboard or screen-reader user from finishing an application. The basics are solid. The main problems are:
- noisy or repeated screen-reader announcements;
- a "Staff to confirm" tooltip that cannot be closed;
- fields marked "(optional)" that are actually required;
- internal rule IDs and bylaw language shown to applicants.

### What already works (checked, no action needed)

- **axe**: no serious or critical violations on any step in any scenario. The only results were moderate best-practice ones: `region` and `landmark-unique` (see N1 and N2).
- **Keyboard**: every control can be reached and used, including the combobox, radio pills, file uploads, staff badges, the rail, Remove, and Download. There are no keyboard traps. The skip link works.
- **Focus**: the outline is 3 px `#1b55d6`, which is 6.3:1 on white, 5.9:1 on the canvas and 5.5:1 on the error background. Changing step moves focus to the `h1`. A failed Continue moves focus to the error summary, and its links move focus to the field (including the hidden file input, whose label gets the ring). Add owner, Remove owner, Remove file and the manual-address switch all put focus somewhere sensible.
- **Combobox**: follows the ARIA 1.2 pattern. It has `role=combobox`, `aria-expanded`, `aria-controls`, `aria-autocomplete=list` and `aria-activedescendant`; options have `role=option` with `aria-selected`; the result count goes to a polite status. Arrow keys, Enter and Escape work.
- **Contrast**: every text pair is ≥ 5.6:1. Lowest pairs: `--good` on `--good-soft` 5.65, `--bad` on `--bad-soft` 5.79, `--ink-2` on `--accent-soft` 6.65. Input and pill borders (`--line-strong`) are 4.44:1 on white and 3.98:1 on `--surface-2`, which passes 1.4.11. Hard-coded light borders (`--line`, the banner border) are decorative only.
- **Not colour alone**: flags have a glyph and text; document state uses the words "Missing" / "✓ 1 file added"; rail status is in the sr text and shown with ✓ / ! glyphs; the error state has a 2 px border plus a text message.
- **Reflow at 320 px and 200% zoom / text spacing**: no horizontal scrolling on any step in any scenario. The fee table scrolls inside a focusable region, which is allowed for data tables. Nothing clips under text spacing.
- **Page titles**: the title changes on each step ("Step 3 of 6: Project – …").
- **File inputs**: the accessible name is "Upload PDF for <document name>", the description is the "why" text plus any errors, and a status message is announced after each upload or rejection.
- **Download**: it is a real button. If the declaration is missing, the error summary gets focus. The result goes to `role=status` and focus stays on the button.

---

## Accessibility findings

### Should-fix

**A1. The "Staff to confirm" tooltip can't be dismissed after a click or tap, and it covers other content.** WCAG 1.4.13 Content on Hover or Focus, 4.1.2 Name, Role, Value.
*Where:* `staffBadge()` in `src/ui/views.ts`; the `tip` case and the `Escape` handling in `src/ui/app.ts`; `.tt` / `.tip` in `src/styles.css`.
*What happens:*
- Clicking or tapping the badge adds `.open`. Clicking elsewhere removes focus but leaves `.open`, so the tooltip stays on screen. It covers the next warning's badge and spills into the side panel (screenshot `staff-tooltip-stuck-open.png`).
- Escape only works while focus is inside `.tt`.
- A second tap on a focused badge removes `.open`, but `:focus-within` keeps the tip showing, so it looks like the tap did nothing.
- The button has no `aria-expanded`.
*Fix:*
- Treat it as a disclosure ("toggletip"): `<button aria-expanded>` controls a sibling panel that is shown only while `aria-expanded=true`.
- Close it on a document `Escape` keydown, an outside click and `focusout`.
- Drop the `:hover` and `:focus-within` display rules, or keep hover only as a preview that also respects `.closed`.
- On narrow screens the static (inline) panel is fine.

**A2. The error summary re-announces itself on every fix.** WCAG 4.1.3 Status Messages (and usability).
*Where:* `errorSummary()` (`role="alert"`) in `src/ui/views.ts`, which is re-rendered by `render()` on every `input` event.
*What happens:* After a failed Continue, each keystroke that fixes a problem changes the summary text ("There are 4 problems…" → "There are 3 problems…"). Because the region is `role=alert`, screen readers interrupt the user's typing with it.
*Fix:* The summary already gets focus, so remove `role="alert"`. Better still, freeze the list until the next Continue (GOV.UK pattern) and only update the inline messages live.

**A3. Too many polite announcements while answering.** WCAG 4.1.3 (and 2.2.4-style interruption).
*Where:* `render()` → `announce('Requirements updated: …')` in `app.ts`; the `aria-live="polite"` wrappers `#project-warnings` and `#scope-warnings` in `views.ts`; `#address-status` (live) plus `#live` on address selection.
*What happens:*
- Arrowing through the 20-option "What type of work is it?" group selects each option in turn. Every press re-evaluates the rules and sends a new "Requirements updated: 30 documents… / 12 documents…" message. Six arrow presses gave six announcements in testing.
- The warnings wrappers re-read the whole warning list, buttons included, whenever it changes.
- Choosing an address announces twice: "Selected 4230 Rockridge Crescent." in `#address-status` and "Selected … Zone RS3 …" in `#live`.
*Fix:*
- Debounce the requirements announcement by about 1.5 s after the last change, and announce the change itself ("2 more documents needed") rather than the totals.
- Remove `aria-live` from the warnings wrappers. Instead, include a count in the debounced message ("1 new warning").
- On address selection, write to only one live region.

**A4. Fields marked "(optional)" are actually required.** WCAG 3.3.2 Labels or Instructions.
*Where:* `personFields('applicant', …)` in `views.ts` and the people checks in `validate.ts`.
*What happens:*
- Applicant **Phone** and **Cell** are both marked "(optional)", but you must enter one of them ("Enter a phone or cell number for the applicant").
- Applicant **Mailing address** is marked "(optional)", but it is required when you are not the owner (scenarios 2 and 3 both hit this error).
*Fix:*
- Group Phone and Cell under a hint "Enter at least one phone number" and remove "(optional)" from both.
- Make the mailing address show as required, without "(optional)", when `applicant_role !== 'owner'`, and give the reason in a hint.

**A5. Applicant fields turn autocomplete off.** WCAG 1.3.5 Identify Input Purpose (AA).
*Where:* `textInput()` defaults to `autocomplete="off"`, and `personFields()` passes `'off'` for the name.
*What happens:* The applicant's own name, email, phone, address and postal code can't be autofilled. This is a 1.3.5 failure, and it costs people with motor or memory impairments the most.
*Fix:*
- For the applicant, use `name`, `organization`, `email`, `tel`, `tel` (cell; or `mobile tel`), `street-address` and `postal-code`.
- For other people (owners, designer, contractor, site contact), use section tokens (`section-owner1 name`, …) or leave autocomplete off. 1.3.5 only requires it for data about the user.
- If autocomplete was turned off on purpose because this is a test build, note that in the code and turn it back on for production.

**A6. The applicant-role hint isn't linked to the group and comes after the options.** WCAG 1.3.1, 3.3.2.
*Where:* `vPeople()`. The "Tenants can apply for commercial and multi-family buildings only." hint has no id and sits after `.opts`.
*Fix:* Move it under the legend, give it `id="applicant_role-hint"` and add that id to the fieldset's `aria-describedby`. The same hint also disagrees with the validation, which also allows institutional, industrial and any tenant improvement (see P-table).

**A7. "Not sure" is promised everywhere but not always offered, and choosing it can force a guess.** WCAG 3.3.2.
*Where:* the `vScope` lede ("Choose 'Not sure' if you don't know"); `questionControl()` choice kind; the rules engine's `yesB()`.
*What happens:*
- Choice questions (variance, rock removal, energy path, geothermal, stormwater outlet, building type) have no "Not sure" option.
- Answering "Not sure" to "Will any protected trees be cut?" adds a **required** "How many protected trees will be cut?" with a minimum of 1. You can only continue by inventing a number. Excavation → 1:1 line and soil → maximum depth work the same way.
*Fix:*
- Add a "Not sure" option to choice questions, or change the lede to "Where you see 'Not sure'…".
- Don't ask a required count after "Not sure": make it optional, or skip it.

### Nits

**N1. The test banner is outside every landmark** (axe `region`, best practice). Move it inside `<header>`, or give it `role="region" aria-label="Test build notice"`.

**N2. Two landmarks have the same name** (axe `landmark-unique`, which relates to 1.3.1 and 2.4.6):
- On step 5, the main `section#documents-list` ("Documents") and the side panel section ("Documents") both become region landmarks with the same name.
- On step 6, `section#fees` and the table wrapper `div[role=region]` are both labelled by `#fees-h`.

*Fix:* Rename the side panel to "Your document checklist". Give the table wrapper `aria-label="Fee table (scrolls sideways)"`.

**N3. Heading order.** The error summary `h2` and the rail `h2` come before the step's `h1`. Put the error summary after the `h1` (GOV.UK places it above the h1, which is fine too), or demote the rail heading to a non-heading label. This is a low-impact best-practice issue.

**N4. The page title doesn't change when the step has errors.** Prefix "Error: " to `document.title` while the error summary is shown (a common, well-understood pattern).

**N5. The rail button name says "current step" twice.** Its name includes ", current step" and it also has `aria-current="step"`, so screen readers hear it twice. Drop the sr text when `aria-current` is set.

**N6. CSS `::before { content: "! " }` on `.errmsg`** is read out as "exclamation" before the sr "Error:". Wrap it in an `aria-hidden` span instead of using generated content.

**N7. Mouse users get no visible focus after clicking an error link.** The link moves focus to the hidden file input (`.sr-file`), but after a pointer click `:focus-visible` doesn't match, so the "Upload PDF" label shows no ring. Add `.sr-file:focus + .up` to the outline rule.

**N8. In the side panel, "missing" and "later" look almost the same** (1.4.1, borderline). The only visible difference is a red ring versus a grey ring; "(missing)" is sr-only. Later items do have visible text, but a visible "Missing" word for required items would make this clear for everyone.

**N9. The source tags become part of labels.** With "Show where each question comes from" turned on, "DWV form" / "New" are added to every label and legend, so they become part of the accessible name. They also use `title` tooltips, which keyboard and touch users can't reach. Mark them `aria-hidden="true"` and put the meaning in the legend panel, or add an sr-only "(on the paper form)".

**N10. Extra fieldset around the address box.** On step 1, a "Property" fieldset wraps a single combobox, so screen readers announce a redundant group. Remove it, or make it a plain heading.

**N11. The combobox repeats its instructions.** "Use the up and down arrow keys to choose, then press Enter" is announced on every keystroke, because the status is both live and in `aria-describedby`. Announce only the count after the first time.

**N12. The staff badge is a small touch target.** It is 26 px tall, which passes 2.5.8 (WCAG 2.2) but is below the 44 px recommendation, and it sits inside running text. Consider a 44 px hit area (padding or a pseudo-element).

---

## Plain-language findings

Most of the text is already clear (about grade 5–8). The problems are concentrated in four places: bylaw and code terms, internal IDs, the declaration, and inconsistent names for the same thing.

### Should-fix

**P1. Internal rule and question IDs are shown to applicants.** Each "Staff to confirm" tooltip says, for example, "Open staff questions: Q-ZON-1. Rows: BP-SFD-036." (screenshot `staff-tooltip-mobile-375.png`). Screen readers read this on every badge focus.
Rewrite: "District staff will check whether this applies to your project. You don't need to do anything now." If any answers were "Not sure", add: "You answered 'Not sure' to: …". Move the row and question IDs into the downloaded manifest only.

**P2. The tree-protection sizes contradict each other.** The question hint says "Protected trees are generally **75 cm** or more in diameter…", but the warning says "Trees of **20 cm** diameter or more are protected; show them on the plans." Check both against the Tree Bylaw with the rules owner, then use one number and say how to measure it (for example, "trunk width measured 1.4 m above the ground").

**P3. The same permit or document has different names.**
- "Plumbing, drainage and hot water heating permit" (label) vs "…needs a **mechanical permit**" (why text) vs "Mechanical Permit Application" (document).
- "Registered Owner's Authorization letter" / "owner's authorization" / "authorization letters" / "Owner's Acknowledgement of Responsibility". These are different documents but easy to confuse.
- The step is "Review and submit" in the rail but "Check and download" as the heading, and nothing is submitted.

Pick one name for each and use it everywhere. Rename the rail step "Review and download".

**P4. The fee panel shows "$0.00 estimated permit fees" before a permit is chosen.** This reads as "free". Show "Choose a permit to see an estimate" until the fee list has rows.

**P5. The demolition permit asks for "Construction value ($)".** For demolition, ask "Cost of the demolition work ($)", with the hint "Your best estimate, including labour, disposal and equipment."

### Proposed rewrites

| Where | Current | Proposed |
|---|---|---|
| Hazmat checkbox (`fields.ts` `hazmat_acknowledged`, grade ~13) | I understand a hazardous materials survey is required for renovations in pre-1990 buildings, and I will submit it before the permit is issued. | This building is older than 1990, so it may contain asbestos or lead. I will send a hazardous materials survey before the permit is issued. |
| Next step (`abatement-after-permit`, grade ~15) | Hazardous materials must be abated by a qualified contractor before demolition or renovation work disturbs them. | If the survey finds asbestos or lead, a qualified contractor must remove it safely before any demolition or renovation work touches it. |
| Fee label (`FEE_ESTIMATE_LABEL`) | Estimate only, based on Fees and Charges Bylaw 5383 (2026 schedule); final fees set by District staff. | This is an estimate based on the District's 2026 fees. Staff will confirm the actual fees. *(The bylaw number can go in the package or a "More about fees" link.)* |
| Declaration (grade ~11) | The information in this application is true and complete, and it is made with the knowledge and consent of all registered owners. | Everything in this application is true and complete. All registered owners know about this application and agree to it. |
| Declaration bullet (FOIPPA, grade ~16) | Personal information is collected under the Freedom of Information and Protection of Privacy Act to process this application. | We collect your personal information only to process this application, as allowed by BC's privacy law (FOIPPA). Questions: Legislative Services, 604-921-3497. |
| Declaration bullet | This application is void if a permit is not obtained within 6 months of the date of application. | If the permit is not issued within 6 months of applying, this application expires. |
| Applicant role hint | Tenants can apply for commercial and multi-family buildings only. | Tenants can apply only for work in commercial, multi-family, institutional or industrial buildings, or for a tenant improvement. *(Matches `validate.ts`.)* |
| Code part hint | Part 3 covers larger and complex buildings; Part 9 covers houses and small buildings. | Part 9 is for houses and small buildings (3 storeys or less and up to 600 m² footprint). Part 3 is for larger buildings and for uses like assembly, care or high-hazard industrial. Not sure? Your designer can tell you. *(Check the thresholds with the rules owner.)* |
| Occupancy classes label | BC Building Code major occupancy classes | What will the space be used for? *(Hint: "Choose all that apply. These are the BC Building Code use groups.")* |
| `envelope_nonprescriptive` | Does the building envelope use a non-prescriptive (engineered) design? | Is the outside of the building (walls, roof, windows) designed by an engineer instead of following the standard Building Code details? |
| `radio_exempt_wood_frame` | Does the building meet every wood-frame exemption condition for radio amplification? | Does the building meet **all** of these? (Then list the conditions as bullets: all wood frame; no metal cladding; no Low-E glass; no floor below ground; under 5,000 m²; under 12 m tall.) *Add the reason:* "If not, you may need equipment that lets firefighters' radios work inside." |
| `excavation_exceeds_1to1_to_property_line` | Will the excavation go below a 1:1 line drawn down from the property line? | Will you dig deeper than the distance from the property line? (For example, digging 3 m deep closer than 3 m to the line.) |
| `retaining_wall_steep_or_tiered` | Is the slope above steeper than 2 horizontal to 1 vertical, or are there tiered walls closer than that? | Is the ground above the wall steep (rising more than 1 m for every 2 m across), or is there another wall stacked above it? |
| `wildfire_covenant` | Is there a Wildland Fire Management covenant (section 219) registered on title? | Does your land title show a wildfire covenant? (Look under "Charges" on your title search for "Wildland Fire Management" or "Section 219".) |
| `within_15m_top_of_bank` | Is the work within 15 m of the top of bank of a watercourse? | Is any of the work within 15 m of the top edge of a creek or stream bank? |
| `common_egress_firewalls` | Does the building have common egress systems and firewalls? | Do units share exits (such as shared hallways or stairs), and are there fire walls between parts of the building? |
| `alternative_solution` | Does the design use an alternative solution to the Building Code? | Does any part of the design meet the Building Code in a different way than the Code describes (an "alternative solution")? |
| `energy_lces` | Will the building use a Low Carbon Energy System? | Will the building's heat and hot water come mainly from a low-carbon source (such as heat pumps)? |
| `cp_program` | Will the project use the Certified Professional (CP) program? | Will a Certified Professional review the Building Code for this project instead of District staff? |
| Warning `climatic-data` | Design to the climatic data for this elevation in West Vancouver. | Snow and wind loads are higher on the upper slopes. Your designer must use the weather data for your property's elevation. |
| Warning `works-and-services-security` | District staff may require off-site works and services, secured before the permit is issued. | Staff may ask you to pay for or build street, sidewalk or utility work next to your property, and to leave a deposit for it before the permit is issued. |
| Warning `heat-pump-dp-exemption` | …may need a DP exemption; the review fee is waived. | …may need a development permit exemption. There is no fee for this review. *(Don't use the acronym "DP".)* |
| Warning `change-of-use` | A change of use or occupancy can trigger Building Code upgrades and zoning review. | Changing how a space is used (for example, shop to restaurant) can mean upgrades to meet the Building Code and a zoning check. |
| Next step `contractor-list` | Give the District the list of contractors before final. | Before your final inspection, send the District a list of the contractors who worked on the project. |
| Next step `demolition-capping` | Arrange for services to be capped before the demolition permit is issued. | Before the demolition permit is issued, have the water, sewer and gas lines to the building shut off and sealed ("capped"). |
| "Who will review it" hint | Suggested from your answers; the permit clerk confirms the routing at pre-screen. | Based on your answers. A permit clerk will confirm which departments review it when they first check your application. |
| Manual-address callout | …staff will confirm the zoning and legal description at pre-screen… | …staff will confirm the zoning and legal description when they first check your application… |
| Property card labels | PID · OCP designation · Zone RS3 | Parcel ID (PID) · Community plan designation · Zone RS3 (link text: "RS3 zoning rules") |
| Download text | …a manifest of your answers and the requirements… | …a file listing your answers and what you need to provide… |
| Error messages (`validate.ts`) | Will an existing building be demolished first?: choose an answer. | Choose whether an existing building will be demolished first. *(Avoid "Question?: …". Write a short instruction for each question, or use "Answer: <question>".)* |
| Error message | Construction value ($): enter a number. | Enter the construction value in dollars, for example 250000. |
| Approvals hint | These are separate approvals. The building review waits for the ones marked "before you apply"… | You need these separate approvals too. We won't review your building plans until the ones marked "Must be approved before you apply" are done. The permit can't be issued until the others are done. *(The current text refers to a label, "before you apply", that doesn't appear exactly as written.)* |

### Terms to explain on first use, or to add to a short glossary

Setback, variance (Board of Variance vs Development Variance Permit), development permit area, top of bank, natural boundary, covenant / "on title" / "charges", boulevard, Registered Professional / Schedule A, B, C-A, C-B, letter of assurance, seismic Site Class, Step Code, Part 3 / Part 9, abatement, occupancy certificate, "final" (inspection), tenant improvement, grinder pump, infiltration system, backflow preventer, hydronic, Development Cost Charges.

The simplest fix is to add a one-line hint the first time each term appears; most hints already work this way.

---

## Suggested order of work

1. A1 and P1: fix the tooltip behaviour and remove the internal IDs (the same component).
2. A2 and A3: calm the announcements (error summary and requirements).
3. A4 and A7: make "optional" and "Not sure" truthful.
4. A5 and A6, then P2–P5.
5. The rewrites table and the nits.

## Resolution

Engineer follow-up, 2026-12-06. UI changes are in commit `76436d8`; catalogue
text is in `76436d8` (`src/rules/catalogue.ts`). Regression tests are in
`tests/e2e/review-fixes.spec.ts` and the updated `journeys.spec.ts` and
`a11y.spec.ts`. An ad-hoc axe run with `best-practice` added found no
violations on any step, including with a toggletip open.

### Accessibility

| Item | Status | Notes |
|---|---|---|
| A1 | Fixed | Toggletip: `<button aria-expanded aria-controls>` and a panel with `hidden`. Escape anywhere closes it and returns focus to the button. An outside click or focus leaving it also closes it. The hover and focus-within display rules are gone. |
| A2 | Fixed | No `role=alert`. The summary gets focus and is frozen until the next Continue or Download; inline messages update live. |
| A3 | Fixed | One announcement 1.5 s after answers settle, describing the change ("2 more documents needed, 1 new warning"). Warning wrappers are not live. An address pick is announced only in `#address-status`. |
| A4 | Fixed | Phone and Cell are one group, "Enter at least one phone number", with no "(optional)". The mailing address is required, with the reason, when the applicant is not the owner. |
| A5 | Fixed | Applicant fields: `name`, `organization`, `email`, `tel`, `mobile tel`, `street-address`, `postal-code` (manual address too). Other people: `off`. The code comment notes the test build. |
| A6 | Fixed | The hint is under the legend, `id="applicant_role-hint"`, in `aria-describedby`; its wording matches `validate.ts`. |
| A7 | Fixed | The lede says "Where you see 'Not sure'…". A count or depth that follows a "Not sure" answer (`protected_trees_count`, `soil_max_depth_m`) becomes optional with a hint. Choice questions did not get a "Not sure" option: their values are rules-engine enums. |

### Nits

| Item | Status | Notes |
|---|---|---|
| N1 | Fixed | The banner is `role="region" aria-label="Test build notice"`. |
| N2 | Fixed | The side panel is "Your document checklist"; the fee table wrapper is "Fee table (scrolls sideways)". |
| N3 | Fixed | The rail heading is now a plain label, not an `h2`. The error summary stays above the `h1` (GOV.UK pattern). |
| N4 | Fixed | The title is prefixed "Error: " while the summary shows. |
| N5 | Fixed | No sr status text on the current step (only `aria-current`). |
| N6 | Fixed | `::before` removed; an `aria-hidden` "!" span is used instead. |
| N7 | Fixed | `.sr-file:focus + .up` shows the ring. |
| N8 | Fixed | A visible "· missing" in red in the side panel. |
| N9 | Fixed | Source tags are `aria-hidden` with no `title`; the legend explains them. |
| N10 | Fixed | The Property fieldset is now a `div`. |
| N11 | Fixed | The live status gives only the count; the arrow-key instructions are in the static hint. |
| N12 | Fixed | A 44 px hit area via `::after`. |

### Plain language

| Item | Status | Notes |
|---|---|---|
| P1 | Fixed | "District staff will check whether this applies to your project. You don't need to do anything now." plus "You answered 'Not sure' to: …". Row and question ids are in `data-rows` / `data-questions` and the manifest only. |
| P2 | Fixed | The matrix is consistent (BP-ALL-024, BP-MFC-018): 75 cm DBH always, 20 cm DBH when a new residential or commercial building is going up, plus the other categories. The hint and the `tree-protection-20cm` warning now say both and how to measure (1.4 m above the ground). Not flagged; no open-question note was needed. |
| P3 | Fixed | MECH: "Plumbing, drainage and hot water heating permit" everywhere; the District form name "Mechanical Permit Application" is kept and explained. Owner documents: "Registered Owner's Authorization Letter" used consistently; the Acknowledgement says it is a separate form. The rail step is "Review and download". |
| P4 | Fixed | "Choose a permit and answer the project questions to see an estimate." until there are fee lines. |
| P5 | Fixed | DEMO: "Cost of the demolition work ($)" with the suggested hint. |

**Rewrites table.** Applied: hazmat checkbox; abatement next step;
declaration and its two bullets (FOIPPA named in brackets); applicant role
hint; code part hint (without thresholds: the matrix does not verify the
Part 9 limits, so no numbers were added); occupancy label and hint;
`envelope_nonprescriptive`; `radio_exempt_wood_frame` (conditions in the
question, reason in the hint); 1:1 excavation; retaining-wall slope;
wildfire covenant; top of bank; common egress; alternative solution; LCES;
CP program; the climatic-data, works-and-services, heat-pump and
change-of-use warnings; the contractor-list and demolition-capping next
steps; "who will review it"; the manual-address callout; property card
labels and the zone link text; download text; error messages (instructions:
"Enter the construction value in dollars, for example 250000.",
"Answer: <question>"); approvals hint. Where the plain label hides a
District term the applicant will see on District documents (1:1 line,
2H:1V, LCES, CP, "major occupancy classes", Schedule names), that term is
kept in the hint.

Not applied: the **fee label**. `FEE_ESTIMATE_LABEL` is the exact wording
the matrix ("Fees" section) and contract §6 require wherever fees are shown,
so it is unchanged. The **glossary** of terms was not added (not a
should-fix); most terms already have a hint where they first appear.
