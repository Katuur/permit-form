# Applicant walkthrough review

Reviewer: applicant-walkthrough agent, 2026-12-07. Build: `npm run build`, served with `vite preview --base /permit-form/`, driven with Playwright (Chromium, 1280 px). I captured the visible text of every step, plus the "Your document checklist / Reviewed by / Fees" side panel. I judged the form from the screen first, then checked flagged items against `research/requirements-matrix.md` and `research/form-fields.md`. No source files were changed.

Severity:
- **critical**: a real applicant cannot finish honestly, or the form defeats its own purpose.
- **major**: wrong or missing permits or documents, redundant re-entry, or a review that contradicts the answers.
- **minor**: wording, jargon, noise, or small inconsistencies.

Where a District source supports a surprising requirement, I say so. In those cases the finding is about how the requirement is presented or scoped.

---

## Persona walkthroughs

### 1. Homeowner, 2586 Nelson Avenue, hires an electrician for an EV charger (electrical permit)

**Path:** property card (RS4, built 1922, house) → Electrical → "In the existing building" → value $3,500 + "estimate only?" → confirm suite = No → step 3: EV charger → step 4: Owner, "doing the work yourself?" No, owner block, electrical contractor + FSR → step 5 → review.

**Findings**
- Step 2 asks for the **value of the electrical work before the scope**. The scope ("What does the electrical work include?") comes on step 3. Both belong together.
- Step 5 requires an upload of the **"Electrical Permit Application"**, which is the paper form this online form replaces. It blocks the download (see C1).
- **Hazardous materials survey** for an EV charger (because the house is pre-1990), plus "What happens next: if the survey finds asbestos… before any demolition or renovation work". An EV charger is neither. Matrix EL-011 is NEEDS-STAFF (see M6).
- **"Site plan showing equipment location: Outdoor equipment such as heat pumps, generators and chargers…"** is required, but the form never asks whether the charger is indoors (garage) or outdoors.
- Step 4: applying as Owner does **not pre-fill Owner 1**. The homeowner types their name twice (see M3).
- Review omits the **EC licence number and FSR details** entered on step 4 (see M5).
- Declaration: "Owners still sign the authorization letters themselves" is shown although the owner is the applicant and no letter is required.

### 2. Electrician applying for a panel upgrade, 4230 Rockridge Crescent

**Path:** RS3, built 1979, wildfire DPA → Electrical → existing building → $4,800 → confirm suite → New or upgraded main service, Overhead → Contractor, "Me (the applicant)" → owner name, licence, FSR → documents → review.

**Findings**
- With the role "Contractor", **"The contractor is" defaults to "Someone else"**. The electrician has to notice this and switch it, or type their own details twice (see M3).
- The electrician is told **every owner must sign a Registered Owner's Authorization Letter**, and it is a required upload for an electrical permit. BC electrical contractors normally take out permits without one. The matrix marks EL as "EL?" on BP-ALL-003, so this needs staff confirmation before it hard-blocks (see M2).
- Hazmat survey again for a service upgrade (see M6).
- No service size (amps), voltage or phase question. These are not on S46, so this is acceptable; the load calculation form covers them.
- "What happens next → After the permit is issued: Arrange the new or relocated service with BC Hydro." BC Hydro coordination happens before installation, not after issuance (EL-008 timing is "before work").
- On step 2, the pre-filled "No suite (from District records)" still raised the error **"Answer: Does the house have… a secondary suite?"** on Continue until "Yes, that's right" was pressed. The applicant sees an answer on screen and is told it is missing.

### 3. Condo owner, kitchen renovation, 201-475 13th Street (strata, RM2)

**Path:** strata lot card → Building permit → (building type, Part 3 and use pre-filled, each needing confirmation) → Alteration: interior only → change of use No → "Is all of the work inside…" Yes → built before 1990 Yes + hazmat acknowledgement → $45,000 → step 3 (street use, RPs, alternative solution, gas, fireplace) → Owner → required Architect and Building envelope RP blocks → documents → review.

**Findings**
- After choosing **"Alteration: interior only"**, the form asks **"Is all of the work inside the building, with no change to the outside…?"** This repeats the question just answered (see M10).
- The **side panel shows 8 to 13 documents before any work is chosen**, including Building envelope RP, Architectural RP, Schedule A and Construction Fire Safety Plan.
- For an interior-only kitchen, the form requires a **Building envelope Registered Professional** (sealed drawings, Schedule B, insurance; not even "staff to confirm") and a **registered Architect ("Required")**. It also requires Schedule A, a Construction Fire Safety Plan, a Fire & Rescue review fee, a $2,500 damage deposit, and later "Submit the Part 3 final documentation package". The matrix (BP-SFD-012, BP-TI-008) triggers these on `code_part == 3` regardless of scope. A condo owner would abandon the form here (see M1).
- On step 4 the Architect is **"Required"**, but on step 5 the same requirement is **"Staff to confirm"** (see M1).
- **No question about plumbing**. Moving a sink or adding fixtures needs a separate plumbing permit, and the "Plumbing, gas and sprinklers" section asks only about gas and fireplaces (see M7).
- **No structural question.** "Does the work change the structure?" is asked for a house interior alteration but not for this Part 3 unit, even though removing a wall is common in a kitchen job.
- Jargon: "What will the space be used for? **C Residential**" (BCBC group letter). "Building Code Classification Summary Sheet – **TI**" and "**Tenant improvement** / interior alteration drawings" are shown to an owner-occupier.
- Review: **"Which Registered Professionals are on the project? None"** sits directly above "Architect: Arch Al" and "Building envelope Registered Professional: Not given" (see M4).
- Property card says "Buildings on the lot: **A house or other main building**" for a high-rise strata unit.
- Irrelevant notes for a 2nd-floor condo: "Snow and wind loads are higher on the upper slopes" and "A provincial Site Disclosure Statement may be needed if the site had industrial or commercial uses".
- Grammar: "This project needs **a architectural** Registered Professional".

### 4. Plumber adding a bathroom in a duplex, 6330 Argyle Avenue (RG-2)

**Path:** duplex card → Plumbing permit → existing building → "Plumbing fixtures" → 4 fixtures → gas No → Contractor (Me) + TQ → documents → review.

**Findings**
- Step 4 tells the plumber "every owner must sign a Registered Owner's Authorization Letter. **You will upload it on the Documents step.**" The Documents step **does not list it**. Either the message or the list is wrong (see M2).
- Contractor role again defaults to "Someone else" (see M3).
- Upload of the "**Mechanical Permit Application**" (the paper form) is required (see C1). The side panel calls it "Mechanical" although the applicant chose "Plumbing, drainage and hot water heating". The explanation ("The District form calls it a Mechanical Permit") appears only on step 5.
- Fixtures are a **single total**, while the District form S51 asks per type (toilets, basins, tubs, showers, …). The quantities block ("Only the parts of the work you chose above") lists every quantity before any part is chosen. "Pool, spa or hot tub" sits under plumbing fixtures. "Grease interceptor" is offered for a duplex.
- No question on **which side/unit of the duplex**.
- Hazmat survey for adding fixtures (see M6).
- Review omits the TQ number (see M5).
- Property card: zone RG-2 is labelled "· **Single Family Residential**"; community plan designation is truncated, "Ground-oriented Dwelling **Zon**".

### 5. Architect: demolish 1954 house, new house with suite, 1891 27th Street (RS3, wildfire DPA)

**Path:** card → Building permit → New construction → "Will an existing building be demolished first? Yes (from District records)" → What is being demolished? → value $1.8M, 2 storeys, 420 m², suite Yes → long step 3 → Architect or designer → documents (35 items) → review.

**Findings**
- **"Will an existing building be demolished first? Yes — From District records"**. District records cannot know the applicant's plan. The review repeats it: "Yes (from District records, confirmed by you)".
- **"What is being demolished?"** is then asked blank, although the card says "Single family house (built 1954)". For a demolition-only permit the same question *is* pre-filled. This is inconsistent (see M14).
- Applying as "Architect or designer" opens a **separate required "Architect" block with no "Me (the applicant)" option**. The architect re-types name, email and phone, and the company is lost in the review ("Anna Architect · email · phone") (see M3).
- **Permits you need** lists the demolition, plumbing, fire sprinkler and street occupancy permits and the TSBC gas permit, but **no electrical permit** for a new house (see M7).
- Step 3 asks things the form already knows or can infer. "Will there be excavation or re-grading?" and "Is there new or replaced drainage?" are asked for a new house after demolition. "Is this a new home covered by the Homeowner Protection Act?" is asked although the work is a new house (see M8 for its wording).
- "Does the building meet all of these: all wood frame; no metal cladding; **no Low-E glass**; no floor below ground…?" Almost every new house answers No, so a Radio Amplification Letter of Intent appears. Matrix Q-FIRE-3 is open for houses over 400 m²; the question also hides the simpler "≤ 3 storeys and ≤ 400 m²" exemption.
- "Is the building designed **without roof overhangs**?" has no explanation of why it matters.
- Fees: the side panel says **"$38,864.50 estimated permit fees"**. That adds the application fee ($11,309.50, 50 %) to the full permit fee ($22,619). The table itself says crediting is unconfirmed (Q-FEE-1). A $11k swing in the headline number is alarming (see M15).
- Good: the wildfire DP is correctly gated, the tree permit appears once trees are cut, the demolition Housing Form and the capping note are present, and the gas permit is routed to TSBC.

### 6. Owner of vacant lot, 7255 Arbutus Place, building a new house

**Path:** vacant RS3 card → Building permit → Single family house → New construction → values → step 3 → HPA question "No" → Owner.

**Findings**
- With "**Is this a new home covered by the Homeowner Protection Act (home warranty)?**" answered **No** (as an owner-builder would), the "New home warranty registration **or owner-builder authorization**" document disappears entirely. An owner-builder still needs BC Housing's Owner Builder Authorization before issuance. The question's wording leads them to the wrong answer (see M8).
- No electrical permit in "Permits you need" (see M7).
- The building type list offers **Coach house** on a vacant lot, and Multi-family, Commercial, Institutional and Industrial on an RS3 lot as "expected" options. Only "Show other options" signals unexpected ones.
- Step 4 for a house shows "Architect or designer — If one is engaged. **Practically always for multi-family and commercial projects.**" This is irrelevant for a single-family house.
- Error summary went stale: after a failed Continue as a non-owner, switching to Owner still listed "Enter the applicant's mailing address. The Registered Owner's Authorization Letter needs it." (reproduced separately).

### 7. Commercial tenant improvement for a café, 105-1425 Marine Drive (C2, 1966, foreshore DPA)

**Path:** card → Building permit → Tenant improvement → Part 3/9 "Not sure" → occupancy "A2" → business name + "Café" → change of use Yes → interior only Yes → hazmat acknowledgement → step 3 → Tenant → company owner → architect → documents → review.

**Findings**
- Occupancy question: "What will the space be used for?" lists **A1–F3 code groups with no everyday examples**. A café owner would likely pick E Mercantile or D, not A2 (see M12). The help text with examples is on the *optional* "Type of operation" box beneath it.
- Having said "all work inside", the applicant is still asked **"Will an awning or canopy project over public property?"** and about the ocean natural boundary.
- "Is the use regulated by Vancouver Coastal Health (food…)?" is asked although the applicant just typed "Café". Neither the business name nor the café use goes into the generated description.
- Grease interceptor = Yes and food service, yet **no plumbing permit and no electrical permit** in "Permits you need". There is only a vague later line "Get the trade permits the tenant improvement needs" (see M7).
- **Building envelope RP** is listed for an interior-only TI. The Architect is **"Required"** on step 4 but "Staff to confirm" on step 5, and the applicant chose Part "Not sure" (see M1).
- Company owner: the owner block still says "Full name" with "**Company (optional)**".
- Review: "Which Registered Professionals… None" while an Architect is listed (see M4).
- No seats or occupant load, and no unit floor area. A café TI reviewer would expect these, and so would washroom and parking checks.
- "Snow and wind loads are higher on the upper slopes" is shown for a sea-level Marine Drive unit.

### 8. Demolition contractor: demolition permit for a garage only, 2586 Nelson Avenue

**Path:** card → Demolition permit → "What is being demolished? Single family house (from District records)" → Change → Garage or carport → $8,000 → creek, trees, grinder pump → Demolition contractor (Me) → documents → review.

**Findings**
- The demolition question is pre-filled with "**Single family house**" from the card. After changing it to garage, the form says "**You chose something different, so staff will check it**" and the review says "(you changed this; District records say: Single family house)". This implies the applicant is wrong, when a garage is simply a second structure on the lot (see M14).
- Role "Demolition contractor" again defaults "The contractor is" to **Someone else** (see M3).
- The generated description says "Demolition of garage or carport…; **built 1922**". It attributes the house's year to the garage. The hazmat reason "The building was built before 1990" has the same problem.
- For an $8,000 garage demolition: a **$25,000 damage deposit**, a BC land surveyor's survey, an ESC plan, a Construction Fire Safety Plan and the Scope of Work form. The matrix supports these (DEMO-004 to -008, "separate demolition", no size tier), but Q-FEE-4 asks which tier applies to garages. Worth confirming before showing $25k for a shed-size job.
- Upload of the paper "Demolition Permit Application" is required (see C1).

### 9. Homeowner adding a deck and a pool, 4230 Rockridge Crescent

**Path:** Building permit → "What type of work is it?" → Deck … then tried Pool.

**Findings**
- **"What type of work is it?" accepts only one answer (radio buttons).** Deck + pool, and also addition + suite, garage + retaining wall, or solar + reroof, cannot be described in one application. "My project isn't listed" only reveals more single-choice options. The District's S01 form lets the applicant tick several (A31) (see C2).
- **Deck**: no deck questions (height above grade, area, attached or freestanding, guard). Documents are only the application form, title search, owner's acknowledgement, Code compliance summary and Construction Fire Safety Plan. There is **no site plan and no deck drawings** (see M9).
- **Pool**: no pool questions (in-ground or above-ground, size, location), **no site plan and no drawings**. There is a "Registered Professional's opinion on the pool" (jargon: say what it is about) and no plumbing or electrical permit (see M7, M9).
- Neither deck nor pool gets a wildfire question on a wildfire-DPA lot. The matrix PRE-WF limits the DP to new dwellings, so this is consistent, but the property card's red wildfire flag invites the question.

### 10. Sprinkler contractor: sprinkler permit for a new multi-family building, 1350 Marine Drive (CD50)

**Path:** Fire sprinkler permit → Multi-family → "In a new building being built under a building permit" → new system?, heads, devices → Contractor (Me) + TQ → documents.

**Findings**
- **No field for the Building Permit number** of the building under construction, although the applicant just said the work is in a new building under a building permit (see M13).
- "**Is this a new sprinkler system?**" is asked right after "new building". New and relocated heads are combined in one number, while S51 asks for them separately and also for backflow preventers.
- Documents include "**Plumbing schematic drawings**: Multi-family and commercial plumbing needs schematic drawings" on a sprinkler permit. The matrix applies MECH-002 to SPR, but the label confuses a sprinkler fitter. "**Letter of assurance (Part 3)**" is listed in addition to the fire suppression RP's "Schedule B", which *is* the letter of assurance. Part 3/9 was never asked on this path.
- Step 4 says the owners' authorization letter will be uploaded on Documents. It is not listed there (see M2).
- Review omits the TQ number (see M5).

### Back/change test (EV charger → deck; addition → interior alteration)

- Electrical answers (scope, value, estimate flag) and electrical documents do **not** linger in the checklist or review after switching to a building permit. Uploaded files for documents that are still required (the authorization letter) carry over. **Good.**
- Switching an addition (with protected trees to cut) to "interior only" removes the tree permit and tree questions. **Good.**
- **An edited "Description of work" is kept unchanged** ("two-storey rear addition…") after the work type changes to interior alteration. There is only a quiet "Use the summary written from my answers" link, and the stale text goes on the application (see M11).
- The error summary is not refreshed when the applicant role changes (see persona 6).

---

## Consolidated findings

| # | Sev. | Where | What the applicant sees | Suggested fix |
|---|---|---|---|---|
| C1 | critical | Step 5, every permit type | A **required** upload of the District's own paper application form ("Building permit application form", "Electrical Permit Application", "Mechanical Permit Application", "Demolition Permit Application"). It blocks the download. The applicant has just filled in the online version. | Generate the form (or an equivalent summary signed through the declaration) in the package. Drop the upload, or make it "only if you filled in the paper form instead". |
| C2 | critical | Step 2 "What type of work is it?" | Single choice. Deck + pool, addition + suite, garage + retaining wall and similar cannot be entered. The paper S01 allows several. | Make it multi-select (with mutually exclusive combinations blocked), or add "Add another type of work". |
| M1 | major | Steps 2–5, Part 3 interior-only work (condo kitchen, café TI) | Building envelope RP (not "staff to confirm"), registered Architect "Required", Schedule A, Construction Fire Safety Plan, Fire review, "Part 3 final documentation package". Step 4 says Architect "Required" while step 5 says "Staff to confirm". | Scope envelope RP to work that touches the envelope (`interior_only` → off or staff-to-confirm). Ask "Does the work change structure, exits, fire separations or the building envelope?" for Part 3 interiors. Make step 4 "Required" match step 5 confidence. |
| M2 | major | Step 4 notice vs step 5 list (trade permits) | "Every owner must sign a Registered Owner's Authorization Letter… upload it on the Documents step". Not listed for plumbing or sprinkler, but required for an electrical contractor (EL?, unconfirmed). | Only show the notice when the document is actually listed. Confirm with staff whether trade contractors need S33 at all. |
| M3 | major | Step 4 contacts | Owner applying: Owner 1 not pre-filled. Contractor or demolition contractor applying: "The contractor is" defaults to "Someone else". Architect applying: separate required Architect block with no "Me" option, and the company is dropped. | Pre-fill or default to "Me / same as applicant" when the role matches. Add "Same as applicant" to the owner and architect blocks. |
| M4 | major | Review | "Which Registered Professionals are on the project? **None**" next to a required Architect / Building envelope RP. | Show the required RPs in that answer, or reword it as "RPs you told us you have engaged" and list the required ones separately. |
| M5 | major | Review | EC licence #, FSR name/number/class and TQ # entered on step 4 do not appear in the review. | Show all contact sub-fields in the review. |
| M6 | major | Electrical / plumbing in pre-1990 buildings | Hazmat survey ("staff to confirm") for an EV charger, a panel upgrade or plumbing fixtures, plus "before any demolition or renovation work touches it". | Gate on trade work that disturbs building materials (ask "Will walls, ceilings or floors be opened?"). Matrix EL-011 is NEEDS-STAFF. |
| M7 | major | "Permits you need" | New house, café TI and pool: no electrical permit. Café with grease interceptor, condo kitchen moving a sink, pool: no plumbing permit. Only a vague later line. | Add the electrical permit for new buildings, additions, TI and pools. Ask "Will plumbing fixtures be added or moved?" for alterations and TI. Derive the plumbing permit from grease interceptor and pool answers. |
| M8 | major | Step 3 HPA question | "Is this a new home covered by the Homeowner Protection Act (home warranty)?" An owner-builder answers No, and the owner-builder authorization requirement vanishes. | Ask "Who is building it? Licensed residential builder / Owner-builder / Exempt (explain)" and keep a document for each of the first two. |
| M9 | major | Deck, pool | No site plan, no drawings, no deck or pool questions. | Add a site plan and plans/sections for deck and pool, plus basic questions (deck height above grade and area; pool type and size). |
| M10 | major | Step 2, "Alteration: interior only" | Immediately asked "Is all of the work inside the building…?" Then awning and ocean-boundary questions follow for an interior-only café. | Infer `interior_only` from the work type. Hide exterior questions when it is Yes. |
| M11 | major | Step 3 description after Back/change | A user-edited description keeps describing the old work. | Warn when the work type changes after an edit ("Your description may be out of date"), or show both versions. |
| M12 | major | Step 2 occupancy | A1–F3 code letters with no examples. "C Residential" shown to a condo owner. | Lead with plain examples ("Restaurant, café, bar (A2)"; "Shop (E)"; "Office, salon (D)") or derive from "Type of operation". |
| M13 | major | Trade permits "in a new building under a building permit" | No field for the related Building Permit number. | Ask for the BP number (optional if not yet issued). |
| M14 | major | Demolition structure | Asked blank with a BP+demolition although the card knows the house. Pre-filled "Single family house" for a garage demolition, then "you chose something different, staff will check". | Pre-fill consistently. For accessory structures, do not frame the choice as contradicting records. Make "What is being demolished" multi-select (house + garage). |
| M15 | major | Side panel fee headline | Total adds the 50 % application fee to the full permit fee (e.g. $38,864.50 for the new house), although crediting is unconfirmed. | Show "due now" and "due at issuance" separately in the panel, or a range, until Q-FEE-1 is answered. |
| m1 | minor | Step 2 electrical | Value asked before scope. | Move the value to step 3 after the scope, or move the scope up. |
| m2 | minor | Pre-filled facts | A visible pre-filled answer still errors "Answer: …" until "Yes, that's right" is pressed. | Accept the record value on Continue, or make the error say "Confirm this answer". |
| m3 | minor | Property card | "Buildings on the lot: A house or other main building" for condo and commercial units. RG-2 labelled "Single Family Residential". OCP designation truncated ("…Dwelling Zon"). | Fix the labels and lookup data. |
| m4 | minor | Step 3 "Good to know" | Snow/wind upper-slopes note on every project, including sea level. Site Disclosure Statement note on a condo kitchen. | Gate on elevation and on site/soil work. |
| m5 | minor | Step 5 | "a architectural Registered Professional". | "an". |
| m6 | minor | Step 4 | Tenant restriction sentence placed above the role options. Architect block text "Practically always for multi-family and commercial" shown for houses and decks. | Move or condition the text. |
| m7 | minor | Step 4 owner "A company" | Still "Full name" + "Company (optional)". | For a company owner, require the company name and ask for the signing officer. |
| m8 | minor | Error summary | Stays stale after a role change. | Re-validate or clear the summary on change. |
| m9 | minor | Plumbing quantities | Single fixture total (S51 asks per type). All quantity fields shown before choosing parts. Pool under fixtures. Grease interceptor offered for a duplex. No duplex unit/side question. | Per-type counts. Show only the chosen parts. Filter options by building type. Ask which unit. |
| m10 | minor | Sprinkler | "Is this a new sprinkler system?" after "new building". New and relocated heads combined. No backflow count. "Plumbing schematic drawings" label. LoA (Part 3) duplicates Schedule B. | Infer, split the fields, relabel, and merge the duplicates. |
| m11 | minor | Step 3 design questions | Radio-amplification question shows only one exemption path. "Designed without roof overhangs?" unexplained. | Ask size and storeys first. Add a one-line "why". |
| m12 | minor | Demolition with BP | "Will an existing building be demolished first? Yes — From District records". | Say "There is a house on the lot (District records). Will it be demolished?" |
| m13 | minor | What happens next | "Arrange service with BC Hydro" listed after issuance. "Owners still sign the authorization letters" shown when the owner applies. Hazmat abatement text shown for EV chargers. | Fix timing and conditions. |
| m14 | minor | Building type on vacant RS lot | Coach house, commercial and industrial offered as expected. | Treat these as "other options" for RS zones and vacant lots. |
| m15 | minor | Garage demolition | Description says "built 1922" (the house's year). The hazmat reason assumes the garage age. A $25,000 deposit, BCLS survey and ESC plan for an $8k garage (per DEMO-004 to -008; tier unclear, Q-FEE-4). | Drop the year for accessory structures. Confirm the deposit tier with staff. |
| m16 | minor | Electrical EV charger | Site plan says "outdoor equipment", but the form never asks indoor or outdoor. | Ask the location; require the site plan only if outdoors. |
| m17 | minor | Café TI | Business name and use not in the description. VCH question asked after typing "Café". No seats or unit area. | Feed the operation type into the description and VCH default. Add seats and area. |

**Counts:** 2 critical, 15 major, 17 minor.

**Working well:** the property card's pre-fill, wildfire DP and tree-permit gating, gas routed to TSBC, demolition capping and housing-form handling, and no stale documents or answers after changing permit or work type (apart from the edited description).

---

## Resolution (2026-12-07)

Contract decisions are recorded in `docs/RULES-CONTRACT.md` §2.4, §2.5, §4.1,
§12 and §16 items 21–33; changed tests and why are in
`tests/acceptance/CONTRACT-ISSUES.md` ("Applicant walkthrough"). Where the
matrix is unclear the stricter reading is kept and marked "Staff to confirm"
with a plain reason (`staffNotes`), shown the same way on the contacts step,
the documents step and the review.

| # | Status | What changed |
|---|---|---|
| C1 | Fixed | The online form is the application. The District application forms (S01/S32, S02, S46, S51) are `when: 'generated'`: written from the answers into `forms/` in the package and into an "Application form" section of `summary.html`, shown as "Included in your package" with no upload, never blocking the download. Flagged: staff may still ask for a signed paper form (open question). |
| C2 | Fixed | "Other work on the same permit" (`additional_works`) offers only work that combines with the main work and that the property allows. Requirements are the union of each work's (merge rules in §2.5: one application fee, one damage deposit). `work` keeps its meaning. |
| M1 | Fixed | Envelope RP not for TI (row's "Applies to"); flagged with a reason for MFC interior alterations. Architect for a strata unit, Schedule A (when all its RPs are flagged), construction fire safety plan and Part 3 final package flagged with reasons. Step 4 shows "Staff to confirm" (not "Required") where step 5 does. |
| M2 | Fixed | The owner-authorization notice and the declaration hint appear only when the letter is listed, with "staff will tell you" wording when it is flagged (EL). Whether trade contractors need S33 stays an open staff question (§16 item 19). |
| M3 | Fixed | "Me (the applicant) / Someone else" for owner 1, the architect or designer and the contractor; "Me" is the default when the role matches. Older drafts keep their typed contacts (draft version 4). |
| M4 | Fixed | The review says "Registered Professionals you have engaged" and lists "Registered Professionals this project needs", with staff flags. |
| M5 | Fixed | The review shows the business licence, trade licence, FSR name, number and class, and who is the applicant. |
| M6 | Fixed | Trade permits in pre-1990 buildings ask "Will the work open walls, ceilings or floors?": No = no survey; Not sure = survey, flagged with a reason. |
| M7 | Fixed | Related electrical permit for new buildings, electrical trade work and (flagged) new pools; flagged for TI. "Which trades will work on this?" on renovation building permits adds the related electrical, plumbing or sprinkler permit; a grease interceptor adds the plumbing permit. |
| M8 | Fixed | "Who will build the new home?" (licensed builder, owner-builder, exempt, not sure), each with its own document; not sure is flagged. |
| M9 | Fixed | Decks and pools get a site plan, plans (deck) and cross-sections, flagged as the stricter reading; deck height and area, and pool type, are asked. |
| M10 | Fixed | `interior_only` is implied by "Alteration: interior only" and not asked; ocean-boundary, awning and other lot questions are hidden for interior-only work. |
| M11 | Fixed | An edited description remembers the summary it was written against; when answers change, a warning says to check it, next to "Use the summary written from my answers". |
| M12 | Fixed | Occupancy choices lead with plain examples ("Restaurant, café, bar, gym, church, school or community hall (A2)", "Homes and apartments (C)"). |
| M13 | Fixed | Trade permits for a new building ask for the building permit number (optional); it goes into the description and the generated form. |
| M14 | Partly fixed | The structure to demolish is pre-filled for a building permit with demolition too, and choosing a garage or shed on a lot with a house is not framed as contradicting records. Deferred: several structures in one demolition (multi-select) needs per-structure deposits and hazmat rules from staff. |
| M15 | Fixed | The side panel and the fee table show "due with the application" and "due at issuance" separately and never add them; both say the District has not confirmed whether the application fee is credited (Q-FEE-1). |
| m1 | Fixed | The electrical value is asked after the electrical scope. |
| m2 | Fixed | An unconfirmed record value now says "Confirm or change: …". |
| m3 | Partly fixed | "Buildings on the lot" names the building type for condo and commercial units (property step and review). Deferred: RG-2 zone label and truncated OCP text are in the source data. |
| m4 | Fixed | The climatic-data note needs work outside or in the structure; the site disclosure note needs a new Part 3 building or addition. |
| m5 | Fixed | "an architectural". |
| m6 | Fixed | The tenant sentence is under the role options; the architect "why" depends on the building. |
| m7 | Partly fixed | A company or strata owner is asked for the company or strata corporation name as on the title, with no separate "Company" field. Deferred: a separate signing-officer name field (the authorization letter is signed by the officer). |
| m8 | Fixed | Changing who is applying refreshes the error summary; other answers keep the frozen summary until Continue (A2, N4). |
| m9 | Partly fixed | Plumbing quantity fields appear only after choosing the parts of the work; grease interceptor is not offered for houses. Deferred: per-fixture-type counts and the duplex unit question (fee schedule counts fixtures in total). |
| m10 | Partly fixed | "Is this a new sprinkler system?" is not asked for a new building. Deferred: splitting new and relocated heads, backflow count, and merging the Part 3 LoA with Schedule B (needs staff). |
| m11 | Partly fixed | "Designed without roof overhangs?" has a one-line why. Deferred: asking size and storeys before the radio-amplification question. |
| m12 | Fixed | Demolition is no longer pre-filled from records; the question reads "Will the building now on the lot be demolished for this project?". |
| m13 | Fixed | BC Hydro service is before issuance; the owners-sign hint only when owner authorization is listed; abatement text is generic. |
| m14 | Fixed | On a vacant lot the building types follow new-building rules (no coach house; zone types first, others under "Show other options"). |
| m15 | Partly fixed | No house year in a garage or shed demolition description; the hazmat question asks the structure's own age. Deferred: deposit tier for small demolitions (Q-FEE-4). |
| m16 | Partly fixed | The electrical site plan's reason no longer says "outdoor equipment". Deferred: asking indoor/outdoor location. |
| m17 | Partly fixed | Business name and type of operation go into the description. Deferred: VCH default from the operation type, seats and unit area. |
