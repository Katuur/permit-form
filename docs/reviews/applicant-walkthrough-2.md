# Applicant walkthrough review, pass 2 (confirmation)

Reviewer: applicant-walkthrough agent (confirmation pass), 2026-12-07. Branch `claude/project-thread-ctl2q3`.
Build: `npm run build`, served with `npx vite preview --port 4173 --base /permit-form/`, driven with Playwright (Chromium, 1280 px).
I captured the visible text and controls of every step and took screenshots. I judged from the screen only and did not read `src/`. I read the first review (`applicant-walkthrough.md`) only after finishing my own walk. No source files were changed.

Severity:
- **critical**: a real applicant cannot finish honestly, or the form defeats its purpose.
- **major**: wrong, missing or stale permits, documents or answers that would mislead the applicant or staff, or a block on a common path.
- **minor**: wording, jargon, noise, or small inconsistencies.

---

## Persona walkthroughs

### 1. Homeowner, 2586 Nelson Avenue, electrician installs an EV charger (electrical permit)

**Path:** card (RS4, 1922 house) → Electrical → "In the existing building" → "Will the work open walls…?" No → confirm suite = No → step 3: EV charger, $2,500, estimate Yes → step 4: Owner, "doing the work yourself?" No, Owner 1 = Me (default), electrical contractor, licence and FSR → step 5 → review.

Most of this path feels right. The property card is clear. The hazmat survey disappears once you answer "No" to opening walls. Owner 1 defaults to "Me". The review shows the contractor licence and FSR. The fees are split into "with the application" ($373.50) and "at issuance" ($0). The description reads "Electrical: EV charger, work in the existing building, single family house, 2586 Nelson Avenue; electrical value $2,500."

**Findings**
- **A "Site plan showing equipment location" upload is required and blocks the download**, but the form never asks where the charger goes. Most chargers go on a garage wall. The reason reads "Shows where the heat pump, air conditioner, generator or EV charger will be, indoors or outdoors." For the product owner's own test case this is the one thing that feels wrong. (Major, P1-1.)
- Step 2 puts the suite question under the heading **"Size and value"**, and it is the only item there. Asking about a suite for an EV charger is also not obviously relevant. (Minor.)
- Before the "open walls" question is answered, the side panel already lists the "Hazardous materials (hazmat) survey · later". It clears once the applicant answers No. (Minor, cosmetic.)
- A homeowner doing the work themselves ("Yes") still uploads the "**Electrical contractor** authorization and declaration". Only the help text says "(or homeowner)". "Inspection notices… other than the applicant **and contractor**" also appears when there is no contractor. (Minor.)
- The load calculation form is a sensible requirement for an EV charger.

### 2. Condo owner, kitchen renovation, 201-475 13th Street (strata, RM2)

**Path:** strata card → Building permit → Multi-family (records) → Alteration: interior only → confirm Part 3 and "Homes and apartments (C)" → change of use No → built before 1990 Yes + acknowledgement → $45,000 → step 3: electrical + plumbing trade work, street No, no RPs, gas No → Owner (Me) → documents → review.

**Findings**
- **The download is blocked until the condo owner uploads sealed drawings and Schedule B from a Building envelope Registered Professional, sealed drawings and Schedule B from an Architectural Registered Professional, a Schedule A, and a Construction Fire Safety Plan.** Each one is marked "Staff to confirm". Step 4 even says "The work is inside the building and does not change its outside walls, roof or windows. Staff will confirm whether a building envelope professional is needed." Even so, all four sit under "These must be uploaded before you can download" and raise errors on Continue. An owner redoing a kitchen cannot finish honestly without hiring an architect and an envelope engineer. (Critical, P2-1.)
- On the same job: a Fire & Rescue review fee ($150), a $2,500 damage deposit for interior work with no street use, "Submit the Part 3 final documentation package", and a "Building Code Classification Summary Sheet – **TI**" and "**Tenant improvement** / interior alteration drawings" shown to an owner-occupier. (Minor; they compound P2-1.)
- "Part 3 — **From District records** (BC Assessment use: 'Strata-lot res. (condo)')". A condo use code does not establish Part 3, and the year built is unknown. The prefill is presented as fact. (Minor.)
- The form never asks what the work is (kitchen, bathroom, wall removal). The generated description is "Alteration: interior only – multi-family, 201-475 13th Street. Construction value $45,000." It does not mention the kitchen or the electrical and plumbing trade work the owner ticked. (Minor.)
- Good: the strata approval letter is listed, the "interior only" work type is not asked again, and the electrical and plumbing permits are listed as separate permits.
- Review: "Is any other work part of this project? **Not answered**". The question is optional and was left blank on purpose, so "None" would be correct. (Minor.)

### 3. Architect: demolish the 1979 house and build a new house with a suite, 4230 Rockridge Crescent (RS3, wildfire DPA)

**Path:** card (wildfire flag, built 1979) → Building permit → New construction → "Will the building now on the lot be demolished?" Yes → "What is being demolished? Single family house (records)" → $2.5M, 2 storeys, 450 m², suite Yes → long step 3 (3 protected trees cut, trees within 3 m, excavation, driveway, boulevard, infiltration, Step Code, licensed builder, RPs: architectural, structural, geotechnical; gas Yes) → Architect or designer, architect = Me (default) → documents → review.

**Findings**
- **"Does the building meet all of these: all wood frame; no metal cladding; no Low-E glass; no floor below ground; under 5,000 m²; under 12 m tall?"** Almost every new house has Low-E glass or a basement, so the answer is No. That adds a **required, blocking "Radio amplification Letter of Intent"** (Fire & Rescue) for a single-family house. (Major, P3-1.)
- **No arborist report or tree protection plan** is listed, although the applicant said 3 protected trees will be cut and protected trees or boulevard trees are within 3 m of the work. Only the tree cutting permit and "Install tree protection barriers" in "What happens next" appear. (Major, P3-2.)
- "**Fire sprinkler permit — Also needed**" appears for the new house without any sprinkler question, and the reason is circular: "Sprinkler work needs a sprinkler permit." If sprinklers are required for new houses in West Vancouver, the reason should say so. (Minor.)
- Step 4 says "Architect — **Required for this project**: a registered architect must seal the drawings". It is only required because the applicant ticked "Architectural". A single-family house does not legally need one. The review's "Registered Professionals this project needs" then leaves the architect out. (Minor.)
- The Building envelope and Civil/stormwater RPs show up as "This project needs…" without saying why, although the step promises "each one says why it is asked". (Minor.)
- "Is any of the work within 15 m of the top edge of a creek?" is still asked after "Is there a creek… on or next to the property? **No**". (Minor.)
- "Is there any gas piping or gas appliance work?" and "Are you installing or changing a fuel-fired appliance…?" overlap for most applicants, since a gas appliance is a fuel-fired appliance. (Minor.)
- Good: the wildfire DP is listed as "Must be approved before the permit is issued", there is a "Who will build the new home?" question with matching documents, the demolition form and housing forms are generated or listed, capping is in "What happens next", gas is routed to TSBC, and the electrical permit is listed. The fee table keeps "with application", "at issuance", deposits and separate approvals apart.

### 4. Café tenant improvement, 1403 Marine Drive (C2, 1927, foreshore DPA)

**Path:** card → Building permit → Tenant improvement → Part "Not sure" → "Restaurant, café… (A2)" → business name and "Café" → change of use Yes → all work inside Yes → hazmat acknowledgement → $180,000 → step 3: electrical + plumbing trades, street No, RPs architectural + mechanical, VCH Yes, grease interceptor Yes, gas Yes → Tenant → company owner → documents → review.

**Findings**
- **There is no unit or suite number.** The persona rents one unit in a multi-tenant Marine Drive building, and the address search offers only "1403 Marine Drive". Nothing on the form says which unit is being improved. (Major, P4-1.)
- The applicant picks "Restaurant, café… (A2)" and types "Café", and is then asked "**Is the use regulated by Vancouver Coastal Health (food…)**?" They are also asked Part 3 or Part 9, although the form's own help text says assembly uses are Part 3. (Minor; earlier m17 reproduces.)
- "What happens next → Get the electrical, plumbing **and sprinkler** permits…" appears although sprinkler work was not ticked. (Minor.)
- "Vancouver Coastal Health approval" is a required upload *with* the application. VCH plan review usually runs in parallel, so "before issuance" would be the expected timing. (Minor.)
- There is still no seat count, occupant load or unit floor area, which a café TI reviewer would expect. (Minor; earlier m17 reproduces.)
- The generated description reads "For Bean There Café, Café." (awkward). (Minor.)
- Good: the Tenant role works, and the separate Tenant contact block disappears when the tenant is the applicant. A company owner gets "Company name" and an automatic corporate search document. The Building envelope RP is not listed for the TI. The electrical and plumbing permits are listed, the grease interceptor letter is listed, and gas is routed to TSBC.

### 5. Homeowner adding an in-ground pool and a deck, 2586 Nelson Avenue

**Path:** Building permit → New pool or hot tub + other work: Deck → $120,000, deck 1.2 m high and 25 m², in-ground pool → step 3 (excavation, soil, street use, gas heater) → Owner → documents → review.

**Findings**
- Multi-work works (fixes C2). The deck and pool questions appear under the heading "**Special scopes**", which is jargon. The deck questions come before the pool questions, although the pool is the main work. (Minor.)
- Among the documents: "**Floor and roof plans**" (flagged) and a "Construction Fire Safety Plan" (flagged) for a pool and deck. In "What happens next", the heading "**Before you move in or open**" doesn't fit a pool. (Minor.)
- There is no question about pool drainage or backwash discharge, or about where the pool equipment goes (noise). (Minor.)
- "Snow and wind loads are higher on the upper slopes…" is shown for a low-elevation Dundarave lot. (Minor; earlier m4 partly reproduces.)
- Good: the engineer's pool letter, the site plan, cross sections, ESC plan, the pool fence note, and electrical (flagged) and plumbing permits are all present.

### 6. Plumber adding a bathroom in a duplex, 2521 Marine Drive (RD1, up/down duplex, 1919)

**Path:** card → Plumbing → existing building → open walls Yes → Plumbing fixtures → count 4 → gas No → Contractor (Me) + TQ → documents → review ($96 + $150).

**Findings**
- **"Quantities for the fee estimate (optional)" blocks Continue** with "Enter the number of plumbing fixtures." The section is labelled optional, but the field is required. (Major, P6-1.)
- **The form does not ask which unit of the duplex** (upper or lower). (Minor; earlier m9 reproduces.)
- On step 4, as Contractor, the mailing address is "Needed because you are not the owner: the **owners' authorization letter** names you". The Documents step does not list that letter for a plumbing permit. The electrical path says "District staff will tell you if every owner must sign". The two trades are inconsistent. (Minor; earlier M2 partly reproduces.)
- "Pool, spa or hot tub supply and drainage" sits under bathroom fixture quantities. (Minor; earlier m9 reproduces.)
- The form gives no hint that adding a bathroom (new walls, new room) may also need a building permit. (Minor.)
- Good: the hazmat survey is listed only because the walls will be opened, "Me (the applicant)" is the default for the contractor, and the review shows the TQ number.

### Back and change tests

1. **Electrical → plumbing midway (persona 1, after completing contacts).** **Stale data:** the electrical contractor carries over as the plumbing contractor, and the electrical contractor licence "LEL0012345" is now shown as "**Trade qualification (TQ) number** LEL0012345". The review still shows "**Field Safety Representative: Eddie Sparks · registration FSR-123456**", although no FSR field appears on the plumbing contacts step, so the applicant cannot see or clear it. (Major, B-1.)
2. **On arriving at a step after a change, errors show before the applicant has touched anything.** Examples: "Choose at least one answer: What does the work include?" on plumbing step 3, and "Enter the floor area of the addition" as soon as Addition is chosen. (Minor.)
3. **New house → Addition from the review's "Change" link (persona 3).** Demolition, suite, Housing Forms, radio amplification and home-warranty items all disappear. Uploaded files carry over for documents that are still listed. **Good.** But on this wildfire-DPA lot, the Wildfire DP, the wildfire covenant question and every wildfire mention disappear with no explanation. "Does the work change the structure?" is asked for an addition, where the answer is always Yes. The old $2.5M value is kept (expected, it is the applicant's number). (Minor.)
4. **Edited description, then removed the deck.** The warning "You changed some answers after editing this description…" with "Use the summary written from my answers" appears. **Good** (M11 fixed).
5. **Address changed from Nelson Ave to the condo after choosing pool + deck.** The new card loads, and step 2 shows "District records describe this property differently from the work you chose… Staff will check it." The pool and deck answers stay. This is acceptable, though a pool on a strata unit is still offered as an expected work type with no "(staff will confirm)". (Minor.)

---

## Consolidated findings

| # | Sev. | Where | What the applicant sees | Suggested fix |
|---|---|---|---|---|
| P2-1 | critical | Step 5, condo interior alteration (Part 3 from records) | Building envelope RP and Architectural RP sealed drawings + Schedule B, Schedule A, and a Construction Fire Safety Plan are **blocking uploads**, although each is "Staff to confirm" and step 4 says the envelope is not touched. The owner cannot download without them. | Treat "Staff to confirm" items as *non-blocking* (list them under "Staff will tell you if needed" or "before issuance"), or drop the envelope RP for interior-only work outright. Ask "Does the work change structure, exits or fire separations?" before requiring RPs for a single unit. |
| B-1 | major | Back/change permit type → step 4 / review | The previous electrical contractor's licence is relabelled as the plumber's TQ number, and the FSR (electrical only) stays in the review with no field on screen to clear it. | Clear permit-specific contact sub-fields (licence type, FSR, TQ) when the permit changes, or at least do not show hidden fields in the review or the package. |
| P3-1 | major | Step 3 radio-amplification question, new house | The "all of: wood frame, no Low-E glass, no basement…" test fails for nearly every new house, adding a required, blocking Radio amplification Letter of Intent. | Exempt Part 9 houses (or ask size and storeys first), and do not block on a "Staff to confirm" item. |
| P3-2 | major | Step 5, new house with protected trees cut and trees within 3 m | No arborist report or tree protection plan is listed. | Add the arborist report and tree protection plan when trees are cut or are within 3 m of the work. |
| P1-1 | major | Step 5, EV charger (product owner's test case) | A blocking "Site plan showing equipment location" upload with no indoor/outdoor question. | Ask "Is the charger or equipment outdoors?" and require the site plan only if it is (or only for heat pumps, AC and generators). |
| P6-1 | major | Step 3 plumbing quantities | The section is headed "(optional)", but the fixture count is required to continue. | Make the label match: either truly optional or drop "(optional)" and say it sets the fee. |
| P4-1 | major | Step 1/2, commercial or multi-tenant buildings without unit addresses | There is no way to say which unit or suite the TI is in. | Add an optional "Unit or suite number" field when the address has no unit and the building is commercial or multi-family. |
| n1 | minor | Electrical step 2 | The suite question is the only item under the heading "Size and value", and its relevance to an EV charger is unclear. | Rename the heading or move the question, and explain why it is asked. |
| n2 | minor | Side panel | The hazmat survey is shown as "later" before the open-walls question is answered. | List it only after Yes or Not sure. |
| n3 | minor | Homeowner electrical | The document is still called "Electrical contractor authorization and declaration", and inspection notices text says "applicant and contractor". | Name it for the homeowner when there is no contractor. |
| n4 | minor | Condo prefill | "Part 3 — From District records", derived from a condo use code. | Say "Likely Part 3 (condo building); confirm". |
| n5 | minor | Condo description | The description never says what the work is (kitchen) or mentions the trade work ticked. | Prompt "Briefly describe the work" or add the trades to the summary. |
| n6 | minor | Condo fees/notes | Fire & Rescue review fee, a $2,500 damage deposit, "TI" document names and "Part 3 final documentation package" for a kitchen. | Scope these to work that affects the building or the street, and rename for owner-occupiers. |
| n7 | minor | Review | Optional checkboxes left blank show "Not answered" ("Is any other work…", "Does the work include any of these?"). | Show "None". |
| n8 | minor | New house | "Fire sprinkler permit — Also needed" with a circular reason and no question. | Give the bylaw reason (e.g. new houses must be sprinklered) or ask. |
| n9 | minor | Step 4 architect | "Required for this project: a registered architect must seal the drawings" on a single-family house, only because "Architectural" was ticked. The review's "needs" list omits the architect. | Say "You told us an architect is engaged", and keep the review lists consistent. |
| n10 | minor | Step 4 RPs | The envelope and civil RPs are listed with no reason. | Give the trigger (e.g. "new house: stormwater plan by an engineer"). |
| n11 | minor | Step 3 | The 15 m creek question is still asked after "no creek on or next to the property". The gas and fuel-fired appliance questions overlap. | Hide the 15 m question on No. Merge or clarify the gas and fuel-fired appliance questions. |
| n12 | minor | Café | The VCH question is asked after choosing "café"; Part 3/9 is asked after choosing A2. No seats, occupant load or unit area. VCH approval is required *with* the application. "…and sprinkler permits" appears in What happens next without sprinkler work. Description "For Bean There Café, Café." | Infer VCH and Part 3 from A2. Add seats and area. Move VCH to before issuance. Condition the trade list. Tidy the description. |
| n13 | minor | Pool/deck | "Special scopes" heading. Floor and roof plans and Construction Fire Safety Plan for a pool. "Before you move in or open" heading. No pool drainage or equipment-location question. Snow/wind note at low elevation. | Rename, scope the documents, ask about drainage, and gate the climate note by elevation. |
| n14 | minor | Plumbing duplex | No question on which unit of the duplex. Pool supply sits under bathroom fixtures. The address hint mentions an owners' authorization letter that is not listed. No hint that adding a bathroom may need a building permit. | Ask the unit, filter quantity rows, align the hint with the document list, and add a note. |
| n15 | minor | Back/change | Validation errors show as soon as a step or new field appears after a change. | Show errors only after Continue on that step. |
| n16 | minor | Addition on a wildfire-DPA lot | The wildfire DP and covenant question vanish with no explanation. "Does the work change the structure?" is asked for an addition. | Add a "Good to know" line explaining why no wildfire DP is needed (or flag it for staff). Infer structural change from Addition. |
| n17 | minor | Address change mid-application | A pool is offered as an ordinary work type on a strata unit (only a general mismatch note). | Mark it "(staff will confirm)" as for deck and exterior work. |

**Counts:** 1 critical, 6 major, 17 minor.

**Working well:** the property card and its prefill, multi-work ("other work on the same permit"), the generated application forms (no paper-form upload), "Me (the applicant)" defaults, contact sub-fields in the review, hazmat gating for trade permits, "Who will build the new home?", wildfire DP and tree-permit gating for new houses, trade permits derived from the trade-work question, split fee totals, and the stale-description warning.

---

## Earlier findings (`applicant-walkthrough.md`): do they still reproduce?

| Earlier # | Still reproduces? | Notes |
|---|---|---|
| C1 paper form upload | No | Forms are generated, "Included in your package". |
| C2 single work type | No | Multi-work works (pool + deck). |
| M1 Part 3 interior over-requirement | **Yes, partly, and worse in effect** | The café TI no longer gets the envelope RP. The condo kitchen still gets the envelope RP, architect, Schedule A and fire safety plan. They are now labelled "Staff to confirm" consistently on steps 4 and 5, but they **block the download** (P2-1). |
| M2 owner authorization notice vs list | Partly | The plumbing contractor's address hint still cites an owners' authorization letter that is not listed (n14). |
| M3 contacts re-entry | No | "Me (the applicant)" is the default for owner, architect and contractor. |
| M4 RPs "None" | No | Separate "engaged" and "needs" lists. Small inconsistency remains: the architect is missing from "needs" (n9). |
| M5 licence/FSR missing in review | No (fixed), but see B-1 | The review now shows them, including stale ones after a permit switch. |
| M6 hazmat for trade work | No | Gated on "open walls". |
| M7 missing trade permits | No | Electrical and plumbing are listed for the condo, café, new house and pool. |
| M8 HPA wording | No | "Who will build the new home?" |
| M9 deck/pool drawings | No | Site plan, sections and deck questions are present. Over-scoped instead (n13). |
| M10 interior-only repeat | No | |
| M11 stale edited description | No | Warning shown. |
| M12 occupancy jargon | No | Plain examples lead. |
| M13 BP number for trade in new building | No | "Building permit number of the new building (optional)" is shown. |
| M14 demolition prefill | No (for the BP + demolition path tested) | |
| M15 fee headline | No | Split totals. |
| m4 climate note | Partly | Still shown for low-elevation outdoor work (n13). |
| m9 plumbing quantities / duplex unit | Yes | No unit question; pool supply under fixtures (n14). |
| m11 radio amplification question | **Yes, and escalated** | Now a blocking document for houses (P3-1). |
| m16 EV charger indoor/outdoor | **Yes** | The site plan is still required with no location question (P1-1). |
| m17 café VCH / seats / area | Yes | n12. |
| m1, m2, m3 (condo/commercial labels), m5, m6, m7, m8, m12, m13, m14 | No | Not seen in this pass. m10 and m15 were not re-tested. |

---

## Resolution (software engineer, 2026-12-07)

Decisions are recorded in `docs/RULES-CONTRACT.md` §11, §12 and §16 items 34–40, and in `tests/acceptance/CONTRACT-ISSUES.md`.

| # | Status | What changed |
|---|---|---|
| P2-1 (critical) | Fixed | Design rule: an application document marked "Staff to confirm" never blocks the download. It moves to a separate "Staff may ask for these" group with the plain reason and an optional upload, is listed in the manifest as `pendingStaffConfirmation`, and the manifest keeps `complete: true` when only those are missing. Documents the matrix requires firmly still block. For one strata unit, rows narrowed where the row text allows: no envelope professional for interior-only work (BP-SFD-012 is about the envelope); the architect (BP-MFC-006/BP-TI-008, common egress and fire separations) depends on a new question, "Does the work change the exits, the walls to the corridor, or the fire separations…?" (No = none, Yes = required, Not sure = staff to confirm). Schedule A follows the professionals. The construction fire safety plan stays listed as staff to confirm (Q-FIRE-2), so it no longer blocks. Flow-dependency test: "no staffToConfirm document ever blocks download". |
| B-1 | Fixed | Changing the permit clears the contractor's licence/TQ number and FSR (name, contact details and business licence stay). The application only carries contractor fields that are on screen: no FSR except on an electrical permit, and no trade licence on a building permit. |
| P3-1 | Fixed | The logic was checked against the bylaw (S24 s.4.3) and is not inverted: the question is asked only for buildings over 3 storeys or 400 m², and "Yes" means exempt. A 450 m² house that fails the wood-frame test is caught by the bylaw as written. Its Letter of Intent stays "staff to confirm" (Q-FIRE-3) with a plain note and no longer blocks. The question's hint now explains why it is asked. |
| P3-2 | Fixed | Arborist report for the tree cutting permit (BP-ALL-024) when protected trees are cut (multi-family and commercial projects get the Tree Management Plan, BP-MFC-046). For trees within 3 m, the next step now names the barriers (Tree Bylaw Schedule A) and the District Arborist inspection (BP-ALL-023). The matrix specifies no tree protection plan document, so none is added. |
| P1-1 | Fixed | New question: "Will any of the … equipment be outdoors?" Outdoors (or unanswered): the site plan is required. All indoors (a charger on a garage wall): the site plan stays listed as staff to confirm with the reason, so it does not block. EL-004 has no indoor exception in the matrix, so it is not dropped; this is a question for staff. Tested with 2586 Nelson Avenue. |
| P6-1 | Fixed | The section reads "Quantities for the permit fee" and is not marked optional when a fee-setting count is needed; each other quantity says "(optional)". Labels and validation share one list. |
| P4-1 | Fixed | "Unit or suite number" (optional) for multi-unit buildings, tenant improvements, strata units and duplexes, pre-filled from the address unit. It appears in the summary of work. |
| n1 | Deferred | |
| n2 | Deferred | The hazmat survey before the open-walls answer is the stricter reading for unanswered (§16 item 23). |
| n3 | Deferred | |
| n4 | Deferred | |
| n5 | Partly fixed | The summary now lists the trade work ticked ("Includes electrical and plumbing work (separate permits)"). No free-text prompt was added. |
| n6 | Partly fixed | The fire safety plan and professionals no longer block. The fees, deposit and TI document names are unchanged. |
| n7 | Fixed | Optional tick lists left blank show "None". |
| n8 | Fixed | The sprinkler permit reason cites the Fire Rescue Bylaw, Part 13 (new buildings fully sprinklered). |
| n9, n10 | Deferred | |
| n11 | Partly fixed | The 15 m question is hidden after "no creek on or next to the property". The gas and fuel-fired questions are unchanged. |
| n12 | Partly fixed | For a food, personal-service, pool or daycare business, VCH "Yes" is suggested for the applicant to confirm, labelled "Suggested from your answers". The description reads "For Bean There Café." VCH timing stays "with the application", as in matrix BP-MFC-038. There is still no seat count, occupant load or sprinkler wording. |
| n13 | Partly fixed | The climatic note is reworded and not shown for a pool on its own. The other pool items are unchanged. |
| n14 | Fixed | Duplex unit question; pool, spa or hot tub is a plumbing scope tick (not under the fixtures); the address hint cites the owners' authorization letter only when it is listed. No building-permit hint was added. |
| n15, n16, n17 | Deferred | |

**Tests:** 1,682 unit and acceptance tests, including 558 new in `tests/unit/applicant-walkthrough-2.test.ts`. 34 Playwright tests pass. Two acceptance assertions in `upload-package.test.ts` changed to follow §16 item 34 (see CONTRACT-ISSUES). The screenshots were recaptured, including the new `07-staff-may-ask.png`.
