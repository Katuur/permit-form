# Fields on the District's paper forms

Researcher, 2026-12-06. Use this to make sure the online form asks everything the District's paper forms ask. The requirement rules (which documents are needed, and when) are in `requirements-matrix.md`. This file covers only the **fields** a person fills in.

**Forms covered.** Codes are from `sources.md`:
- **S32**: Building Permit Application Form – Commercial & Multi-Family, Jan 2024. Page 1 is the form; page 2 is a document checklist.
- **S33**: Registered Owner's Authorization Letter, Aug 2022.
- **S34**: Owner's Acknowledgement for Part 3 Buildings, Jun 2019.
- **S35**: Confirmation of Commitment Letter – Hazardous Materials, Jan 2024.
- **S01**: Building Permit Application Form – Single Family & Duplex, Jan 2026. Already in the matrix; it is included here so the two application forms can be compared.

**How fields were found.** Each form's text was read with pdftotext. For S32, S33 and S34, the fillable AcroForm fields were also listed with pypdf. S35 is a flat PDF with no fillable fields. Page 1 of S32 was also rendered as an image to check the layout.

**Required or optional.** None of the paper forms marks fields as required. Only two kinds of wording carry signals: "(if applicable)" and "Enter email if different". In the tables below:
- **Required** means the field is part of the form's core and has no such qualifier. This is my judgement, not a District rule.
- **Conditional** gives the condition.
- **Optional** is used only where the form itself signals it.

Treat every Required/Optional status as an implementation choice to confirm with staff.

**Matrix trigger names.** Names like `ans.*` and `parcel.*` refer to the trigger vocabulary in `requirements-matrix.md`.

---

## 1. Application form – Commercial & Multi-Family (S32 p.1)

| # | Field | Form(s) | Status | Type / values | Notes |
|---|---|---|---|---|---|
| A1 | Address (of the project) | S32, S01 | Required | text | Pre-fill from GIS address lookup. |
| A2 | Application Date | S32 ("Application Date"), S01 ("Date") | System | date | Set on submission. |
| A3 | Proposed Work – category | S32 | Required | tick-boxes: Commercial, Multi-Family, Temporary Use Permit, Other (+ text) | Each option is a separate checkbox in the PDF, so more than one can be ticked (e.g. mixed-use commercial + multi-family). Implement as multi-select. Maps to `ans.building_type`. "Temporary Use Permit" is unexplained (Q-MFC-2). S01 instead asks Building Type: Single Family / Duplex / Detached Secondary Suite (Coach House). |
| A4 | Proposed Work – scope | S32 | Required | tick-boxes: New Construction, Addition, Tenant Improvement, Alteration, Repair, Other (+ text) | Separate checkboxes, so multi-select. Maps to `ans.work`. |
| A5 | Demolish existing building? | S32, S01 | Conditional: New Construction ticked | Yes / No | Maps to `ans.demolish_existing`. S32 has an office "Demo Folder: BP" box, so demolition can ride on the BP. |
| A6 | Alteration – Interior Only? | S32 | Conditional: Alteration ticked | Yes / No | Maps to `alteration_interior` vs exterior. S01 asks Interior Only / Exterior Only / Interior + Exterior instead. |
| A7 | BCBC Occupancy Class | S32 only | Required (inferred) | multi-select: A1, A2, A3, A4, B1, B2, B3, C, D, E, F1, F2, F3 | `ans.occupancy_classes`. Thirteen separate checkboxes, so more than one can be ticked. Not on S01. |
| A8 | Hazmat acknowledgement: "I understand a hazmat survey is required for renovations in pre-1990 buildings and I will submit this before permit issuance." | S32 only | Conditional: `builtPre1990` and renovation work (inferred) | checkbox | `ans.hazmat_acknowledged`. S01 asks a question instead: "Is the existing building pre 1990? Yes/No". |
| A9 | Description of Work | S32, S01 ("Description") | Required | long text | Reused as "Description" (S34) and "Project Description" (S35). |
| A10 | Name of Business on Premises | S32 only | Optional ("if applicable") | text | `ans.business_name`. Relevant to TI and business licence (BP-TI-005). |
| A11 | Type of Operation on Premises | S32 only | Optional ("if applicable") | text | `ans.operation_type`. Could also drive `ans.vch_regulated_use` (food, recreation, personal service, daycare) and `ans.grease_interceptor`. |
| A12 | Property Owner(s) **or** Tenant: print name | S32 (tick Owner or Tenant); S01 (Owner only) | Required | tick-box + text | On S32 this one block is either the owner or the tenant. Online, collect the **registered owner(s)** in every case, because S33 needs them, and add a separate optional **tenant** block. |
| A13 | Owner/Tenant: Address, Postal code | S32, S01 | Required | text | |
| A14 | Owner/Tenant: Phone, Cell, E-mail | S32, S01 | Required (at least one phone and the email, inferred) | tel, tel, email | |
| A15 | Architect/Designer: name | S32, S01 | Conditional: one is engaged (practically always for MF/commercial) | text | |
| A16 | Architect/Designer: Address, Postal code, Phone, Cell, E-mail | S32, S01 | Conditional, as A15 | | |
| A17 | Contractor: name | S32, S01 | Optional (may not be known at application; inferred) | text | |
| A18 | Contractor: Address, Postal code, Phone, Cell, E-mail | S32, S01 | Conditional, as A17 | | |
| A19 | Project Site Contact: Name, Cell, Phone, E-mail | S32, S01 | Required (inferred) | text, tel, tel, email | |
| A20 | Email for inspection notices, if different | S32, S01 | Optional ("Enter email if different to above") | email | "Inspection Notices will be sent via email." |
| A21 | MyDistrict Access Code | S32 only | Required (inferred) | 4–6 digits | "Access Code allows applicants to view permit status and book inspections online at www.westvancouver.ca/mydistrict". It works like a PIN: validate `^\d{4,6}$`, do not echo it back in confirmations, and ask staff whether a MyDistrict account replaces it online. Not on S01. |
| A22 | Construction Value $ | S32, S01 | Required | currency | "Subject to correction after plan review". Maps to `ans.construction_value`. |
| A23 | Applicant role | S32, S01 | Required | one of: Owner, Architect/Designer, Contractor, Tenant, Agent | Tenant is on S32 only. Any role except Owner triggers S33 (BP-ALL-003). S01 adds: "only the 'applicant' can submit the Demolition Material Recycling and Disposal Report". |
| A24 | Applicant (Print Name) | S32, S01 | Required | text | |
| A25 | Applicant Phone, Cell, E-mail | S32, S01 | Required | tel, tel, email | |
| A26 | Applicant Signature | S32, S01 | Required | signature | The S32 PDF has a digital-signature field. Online: typed name + checkbox + timestamp, unless staff require more. |
| A27 | Statements the applicant signs under | S32, S01 | Display | text | "THE PERMIT APPLICATION FEE IS NON-REFUNDABLE"; "THIS APPLICATION IS VOID IF A PERMIT IS NOT OBTAINED WITHIN 6 MONTHS OF THE DATE OF APPLICATION"; the FOIPPA collection notice (Legislative Services 604-921-3497). |
| A28 | Office use: Folder BP, Demo Folder BP, Zoning, Heritage, LUC/DVP/DP/EDP/WDP, Received by | S32 | Staff only | – | **Do not ask the applicant.** These show that on MF/commercial applications, staff, not the applicant, determine zoning, heritage and the DP/variance status. |

### Fields on S01 (SFD/duplex) that S32 does not have

If the online form shares one flow, ask these only for S01-type buildings, or decide with staff whether to ask them for MF/commercial too.

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| A29 | Addition/Alteration: Interior Only / Exterior Only / Interior + Exterior | S01 | Conditional | one of 3 | |
| A30 | Pool/Hot Tub: New / Decommission / Repair | S01 | Conditional | one of 3 | |
| A31 | Other: Secondary Suite, Garage/Carport, Accessory Building/Structure, Retaining Wall, Solar Panels, Power Pole, Deck, Repair | S01 | Conditional | multi-select | |
| A32 | Variance required? BOV Yes/No; DVP Yes/No | S01 | Required on S01 | Y/N ×2 | Yes → Summary of Zoning Variances form. |
| A33 | Grinder pump on site? | S01 (and S02) | Required on S01 | Y/N | |
| A34 | Is the existing building pre 1990? | S01 | Required on S01 | Y/N | Pre-fill from `parcel.year_built`. |
| A35 | Creek or watercourse on property? / Within 15 m of top of bank? | S01 | Required on S01 | Y/N ×2 | |
| A36 | Within Foreshore DPA? / Within Wildfire Hazard DPA? | S01 | Required on S01 | Y/N ×2 | Pre-fill from GIS. |
| A37 | Landscape Security $ (soft landscaping for new dwellings, per estimate) | S01 | Conditional: new dwelling | currency | |

## 2. Document checklist (S32 p.2)

Page 2 of S32 has tick-boxes the applicant uses to mark the documents enclosed. They are **document uploads, not data fields**, and are itemised as requirements in `requirements-matrix.md`: BP-ALL-001/002/003/016, BP-MFC-021 to -041, BP-TI-007 to -010, BP-MFC-019 and BP-ALL-028. *Verifier (2026-12-06):* §2(c) and §2(e) items also live in BP-MFC-007 (insurance), BP-ALL-004 (Owner's Acknowledgement), BP-ALL-015 (Alternative Solutions forms), BP-ALL-019 (hazmat survey) and BP-ALL-026 (C-FSP); §1(c) is fees. In the online form, generate the upload list from the matrix triggers rather than copying the tick-boxes. Items carrying a count or format: the title search ("2 sets"), the drawings ("4 sets", at most 24"×36"), the Vancouver Coastal Health stamped plans ("2 sets", §2(e)) and the Architect's DCC floor plans ("11" x 17"", §2(e)). *Verifier: the VCH and DCC items were missing.* See Q-MFC-1.

## 3. Registered Owner's Authorization Letter (S33)

Needed when the applicant is not the owner (BP-ALL-003). Most fields can be filled from data the main form already collected. The owners' signatures cannot.

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| B1 | Subject Property Address | Required | text | Same as A1. |
| B2 | Legal Description | Required | text | **Not asked on S32 or S01.** Pre-fill from the title search or GIS (PID, lot, block, plan). |
| B3 | Agent Name or Company Name (print) | Required | text | The applicant from A23/A24 when the role is not Owner. |
| B4 | Agent Phone | Required | tel | *Verifier:* printed blank only; the S33 PDF has no fillable field for agent phone or email. |
| B5 | Agent Address | Required | text | **Not asked for the applicant on S32 or S01**, which collect only phone, cell and email. Add an applicant address field when the role is not Owner. |
| B6 | Agent Email | Required | email | |
| B7 | Powers granted, each initialled: (1) act on the owner's behalf for all purposes relative to the application and issuance of a Building Permit; (2) obtain copies of all plans (needs a House Plan Request Form; plans supplied as .pdf); (3) request a Comfort Letter (property search); (4) request an address change (needs an Owner Request for Property Address Change Form) | Item 1 required for a BP; items 2–4 optional | checkbox per item | The paper form has one initial box per item. Online: checkboxes acknowledged by each owner. |
| B8 | Registered Owner (1): printed name and signature | Required | text + signature | |
| B9 | Owner (1): date signed, phone, email | Required | date, tel, email | |
| B10 | Registered Owner (2): printed name and signature, date signed, phone, email | Conditional: a second registered owner | as B8–B9 | "All Registered Owners must sign." The form has two blocks; online, make the owner list repeatable (N owners). |
| B11 | Corporate Search showing proof of signing authority | Conditional: `ans.owner_is_corporation` | upload | |
| B12 | AGM minutes identifying elected Council Members | Conditional: `ans.owner_is_strata_corporation`, and council members are signing | upload | |

## 4. Owner's Acknowledgement for Part 3 Buildings (S34)

Needed for Part 3 new buildings and additions (BP-ALL-004).

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| C1 | Re: Building Permit No. | System | text | Assigned by the District. Fill it after the number is issued, or leave it blank at application. |
| C2 | Description | Required | text | Same as A9. |
| C3 | Address (two lines) | Required | text | Same as A1. |
| C4 | Owner's Name (print), Tel | Required | text, tel | |
| C5 | Agent Name (print), Tel | Conditional: corporate owner signing through an officer | text, tel | "(must be a signing officer of a company)". This is **not** the S33 agent, so do not pre-fill it from the applicant. |
| C6 | Acknowledgement text | Display + accept | – | The District will not perform inspections related to the construction; its role is restricted to monitoring; sole responsibility for construction and compliance rests with the owner, the builder and their professional consultants; the owner has advised them of their responsibilities. |
| C7 | Date | Required | date | |
| C8 | Signature | Required | signature | The PDF has a digital-signature field. |
| C9 | FOIPPA collection notice | Display | text | *Verifier: added.* Same notice as S32 (Legislative Services 604-921-3497); S33 carries it too. |

## 5. Confirmation of Commitment Letter – Hazardous Materials (S35)

Needed for pre-1990 renovation, addition and alteration projects; listed for TI and interior alterations (BP-ALL-028). The PDF has no fillable fields; these are its blanks.

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| D1 | Date | Required | date | |
| D2 | Subject Property Address | Required | text | Same as A1. |
| D3 | Project Description | Required | text | Same as A9. |
| D4 | "I, ___, confirm": name of the subject property Owner or Owner's Agent | Required | text | An agent needs S33 authorization (footnote on S35). Record which of the two signs. |
| D5 | Confirmation text | Display + accept | – | The project includes buildings or structures built before 1990. A licensed asbestos abatement contractor will prepare a hazmat survey and submit it to Permits & Inspections before any site inspection is scheduled. If hazardous materials are found, remedial work and a post-abatement clearance letter (WorkSafeBC) will follow. Inspection requests may be declined until the site is cleared. **Timing conflicts with S11 and S32 p.1, which require the survey before issuance (Q-HAZ-3).** |
| D6 | Signature; Print name | Required | signature, text | |

---

## 6. Consolidated data model: ask once, reuse everywhere

| Data item | Feeds | Gap vs. today's online prototype / notes |
|---|---|---|
| Property address | A1, B1, C3, D2 | GIS lookup |
| Legal description (PID, lot, plan) | B2 | Not on either application form; pre-fill from title or GIS |
| Project description | A9, C2, D3 | |
| Building category (Commercial / Multi-Family / TUP / Other; or SFD / Duplex / Coach House) | A3 | Multi-select for mixed use |
| Scope of work, demolish Y/N, interior-only Y/N | A4–A6 | |
| BCBC occupancy class(es) | A7 | New for MF/commercial |
| Business name, type of operation | A10–A11 | New for MF/commercial |
| Registered owners (name, address, postal, phone, cell, email; repeatable), corporate? strata? signing officer | A12–A14, B8–B12, C4–C5, D4 | Repeatable list; corporate and strata flags |
| Tenant (name, address, phone, cell, email) | A12–A14 | S32 only |
| Architect/designer, contractor, site contact (name, address, postal, phone, cell, email) | A15–A19 | |
| Applicant role, name, **address**, phone, cell, email | A23–A25, B3–B6 | Address needed for S33 |
| Inspection-notice email | A20 | |
| MyDistrict access code | A21 | Handle as a PIN |
| Construction value | A22 | |
| Pre-1990 flag and hazmat acknowledgement | A8, A34, D5 | |
| Signatures and acceptances: application (applicant); S33 (every registered owner); S34 (owner or corporate officer); S35 (owner or authorized agent) | A26, B8–B10, C8, D6 | Different signers per form. The applicant's own signature does not satisfy S33 or S34. |

---

# Batch 2 forms (provided by Jac, 2026-12-06)

Sections 7 onward cover the further District forms in `sources.md` S36 onward. Same conventions as above: Required/Optional is my judgement unless the form says so. Forms completed and sealed by a professional (letters of assurance, energy letters, load calculations) are listed briefly: the online form should usually take them as **uploads** and ask only the few data items that drive triggers or fees.

## 7. Summary of Zoning Variances (S38)

Trigger: BP-ALL-009 (`ans.variance in {bov, dvp}`).

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| E1 | Owner's name | Required | text | Same as A12 owner; pre-fill |
| E2 | Mailing address, postal code | Required | text | Pre-fill from owner block |
| E3 | Email, residence phone | Required | email, phone | Pre-fill |
| E4 | Zone | Required | text | Pre-fill `parcel.zone` |
| E5 | Date | Required | date | Auto |
| E6 | Subject property address | Required | text | GIS |
| E7 | Project description | Required | long text | Example on form: "Proposed Dwelling does not meet the required front yard setback of 9.1m…" |
| E8 | Variance lines (repeatable): regulation; variance for (structure, e.g. principal dwelling, shed, power pole); Zoning Bylaw requirement; proposed; variance; Zoning Bylaw section | Required (at least one line) | table | Pre-printed regulations: front yard, rear yard, minimum side yard, combined side yard setbacks (m); building/structure height (m); highest building face envelope (m); permitted HBF exemption (% of face); number of storeys; distance between principal and accessory buildings (m); accessory building height (m); site coverage (%); Other ×3. Compute variance = requirement − proposed. The form example also references a drawing sheet ("See Page A1.0"): add an optional "drawing reference" column. |

## 8. Housing Forms (S36 new SFD/duplex/suite/coach house; S37 multi-family demolition)

S03 (SFD/duplex demolition) and S04 (new MF) were covered in the matrix already; S36 and S37 complete the set.

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| F1 | Address; application date | S36, S37 | Required | text, date | Pre-fill |
| F2 | Proposed new construction: Single Family (§A) / Duplex (§B) / Secondary Suite Only (§C) / Detached Secondary Suite Only (§C) | S36 | Required | one or more | Derive from `ans.building_type` and `ans.work` |
| F3 | Bedroom count for each unit: studio, 1, 2, 3, 4+ — SFD: principal dwelling, secondary suite (or N/A), detached secondary suite (or N/A); duplex: principal dwelling 1 and 2, secondary suite 1 and 2 (or N/A); suite-only: secondary suite and/or detached secondary suite | S36 | Required | one of 5 per unit | One selector per dwelling unit |
| F4 | Units to be demolished, by tenure (owned / market rental / non-market rental / below-market rental / below-market rental with on-site supports / co-op) × structure type (ground-oriented / apartment) × bedroom size (studio, 1, 2, 3, 4+); total | S37 | Required | integer grid + total | Same grid as S04 (new MF). Show the definitions printed on the form as help text. |
| F5 | Consent: information may be made available to the public and provincial government for housing tracking (Housing Supply Act) | S36, S37 | Required | checkbox | |
| F6 | Undertaking to update the form if revisions materially change it (send to housing@westvancouver.ca) | S36 (and S04) | Required | checkbox | Not on S37 |
| F7 | Applicant role (Owner / Architect-Designer / Contractor / Agent) | S36 | Required | one of 4 | Same as A23 |
| F8 | Applicant printed name; signature | S36, S37 | Required | text, signature | |

## 9. Part 3 energy forms (S41 Design Intent Letter; S42 Design Verification Report)

Completed and sealed by professionals; take as uploads (BP-MFC-034). Data items worth capturing in the online form, because they drive other rows:

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| G1 | Energy standard: NECB / ASHRAE 90.1 / Energy Step Code / Other | S42 §A | Required (Part 3 new) | one of 4 | Editions printed on the forms are stale (Q-EN-1) |
| G2 | Energy Step pursued | S41 p.2, S42 §D | Required if Step Code | text/enum | Compare with the BP-SFD-016 targets |
| G3 | Low Carbon Energy System: Yes / No | S41 p.2 | Required if Step Code | Y/N | Same as `ans.energy_lces` (BP-MFC-035) |
| G4 | Compliance pathway (Table 10.2.3.3.A / 10.2.3.3.B / Sentence 10.2.3.3.(3) Passive House); design TEUI and TEDI (kWh/m²·yr) | S41 p.2, S42 §D | Required if Step Code | enum + numbers | |
| G5 | Responsible Registered Professional of Record per NECB Part / ASHRAE Section, and "Design Intent Letter attached?" | S42 §B/§C/§D | Required | repeatable | One S41 letter per RP |
| G6 | Coordinating Registered Professional name; signer name, date, phone, email, company and address; seal | S41, S42 | Required | text | |
| G7 | Building Permit # | S41, S42 | Optional at application | text | Not known at application (Q-EN-1) |

## 10. Demolition: Scope of Work (S45) and Recycling and Disposal Report (S44)

S45 is part of the separate-demolition application (DEMO-007). S44 is filed **after** demolition (DEMO-012); the application form only needs to collect the contractor details it reuses.

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| H1 | Date; subject property address; project description | S45 | Required | date, text | Pre-fill |
| H2 | Owner(s) or Owner's Agent: printed name, signature (two lines on paper) | S45 | Required | repeatable | Agent needs S33 |
| H3 | Demolition contractor: printed name, signature | S45 | Required | text, signature | Same contractor as the S02 "Demolition Contractor" block |
| H4 | Acknowledgements (6 items; see DEMO-007) | S45 | Required | checkbox(es) | One "I agree" per item or one for all |
| H5 | Additional notes/comments | S45 | Optional ("if applicable") | long text | |
| H6 | Building type demolished: single family / duplex / other (text) | S44 | Required | enum | Reuse S02 structure type |
| H7 | Storeys demolished (1/2/3, excl. basement); total area (ft² or m²); construction type (concrete / wood frame / steel / other); foundation type (slab on grade / crawlspace / walkout / full basement) | S44 | Required | enums, number + unit | Could be asked at application to estimate debris |
| H8 | Per material, quantity (kg) and licensed facility name or explanation: wood/plywood/OSB; cement/concrete; metals/wires; gypsum (no asbestos); windows; trees/brush; other (recycled); gypsum (asbestos); other (hazardous); garbage (landfill) | S44 | Required ("Fill out all fields … use N/A and provide an explanation") | table | Post-demolition |
| H9 | Receipts attached | S44 | Required | upload | |
| H10 | Demolition contractor: name, **business licence #**, address, postal code, phone, cell, email | S44 (and S02 without licence #) | Required | text | Add business licence # to the application's contractor block |
| H11 | Property owner(s): name, address, postal, phone, cell, email | S44 | Required | text | Reuse |
| H12 | Declarant name; Demolition Permit number; signature; date (solemn declaration) | S44 | Required | text, signature | Signer conflict Q-DEMO-1. *Verifier:* the declarant is "the Builder/Contractor named on West Vancouver Demolition Permit Number ___" |

## 11. Electrical permit forms (S46 general, Aug 2024; S47/S48 load calculations; S49 filming/events; S50 annual operating)

S46 supersedes S07. Fields marked "new" are not on S07.

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| J1 | Construction address; application date; owner's name; description of work | S46 | Required | text | Reuse BP data |
| J2 | Building type: Single Family / Multi Family / **Commercial** (new) | S46 | Required | one of 3 | Derive from `ans.building_type` |
| J3 | MyDistrict access code (4–6 digits) | S46 | Optional | PIN | Same as A21 |
| J4 | Electrical contractor: name, address, postal, phone, cell, EC licence #, email; inspection-notice email if different | S46 | Required (not homeowner) | text | |
| J5 | Contractor **Business Licence #** (new); inter-municipal licence: City of North Vancouver / District of North Vancouver (new) | S46 | Required (not homeowner) | text + optional enum | EL-002 |
| J6 | FSR name, FSR registration #, FSR class | S46, S49, S50 | Required (S50: "in full") | text | |
| J7 | Service / scope: main service (overhead/underground); temporary service (overhead/underground); heat pump / generator / AC unit / EV charger; low voltage | S46 | Required (at least one) | multi-select | Heat pump etc. → site plan (EL-004); EV charger → load calculation (EL-005) |
| J8 | Electrical construction value ($, incl. material, fixtures, labour); "Is this an estimate only?" | S46 | Required | currency, Y/N | Default 4% of BP value; low voltage 0.25–0.50% (EL-006) |
| J9 | Applicant name, signature; inspector's approval for homeowner permit (office) | S46 | Required | text, signature | |
| J10 | Load calculation (SFD, S47): Electrical Permit #, Building Permit #, contractor, service type (overhead/underground), service amps/voltage/phase, primary dwelling area (m²) and loads (range, A/C, tankless or pool heater, EV charging, other), secondary suite area and loads, electric space heating, total watts, total amps | S47 | Required if EV charger | numbers | Calculable in the browser; upload the signed form |
| J11 | Load calculation (row/townhouse, S48): as J10 plus number of meters with amps and phase; loads for the three largest units; service-conductor demand factors; house loads at 75%; voltage | S48 | Required if EV charger (townhouse) | numbers | |
| J12 | Filming/events: production title or event; production company; on-site contact and cell; business licence; email; generator operator and cell; generator location(s) and dates; applicant name, job title, phone, signature; permit period (14 or 30 days on form) | S49 | Required | text, dates | Separate flow (EL-014) |
| J13 | Annual operating permit: job address; owner name, phone, email, address; contractor block; FSR block; total kVA of site; brief job description; applicant name and signature | S50 | Required | text, number | Separate flow (EL-010) |

## 12. Mechanical Permit Application Form (S51, Dec 2019)

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| K1 | Construction address; application date; owner's name; description of work | Required | text | Reuse |
| K2 | Contractor: name, address, postal, phone, cell, **TQ#**, email; inspection-report email if different | Required (not homeowner) | text | Add business licence # (MECH-005; not a field on S51) |
| K3 | MyDistrict access code (4–6 digits) | Optional | PIN | |
| K4 | Plumbing fixture counts: toilets, wash basins, bath tubs, showers, roof/deck drains, kitchen/bar sinks, dishwashers, clothes washers, laundry tubs, hot water tanks, backflow preventers, floor drains, pool/hot tub, sump/stand pipe, water service, lawn sprinkler, multifamily re-pipe (# of units) | Conditional: plumbing | integers | Drives the plumbing fee |
| K5 | Plumbing (commercial): grease interceptors | Conditional | integer | Ties to `ans.grease_interceptor` (BP-MFC-039) |
| K6 | Fire sprinkler: new heads; relocated heads; backflow preventers | Conditional: sprinkler | integers | > 20 new, or new + relocated → P.Eng + Schedule B (SPR-002) |
| K7 | Radiant hot water heating: input (,000 BTU); documents boiler layout, heat loss calculation, Certificate of Design, Project Reference Sheet | Conditional | number + uploads | MECH-004 |
| K8 | Geothermal: P.Eng Schedules B & C, insurance declaration; ocean system → Environmental Coordinator approval | Conditional | uploads | MECH-011; new `ans.geothermal` |
| K9 | Drainage (SFD/duplex): tick drain tile, rain water leader, water service, sanitary sewer line, storm sewer line; # catch basins, manholes or sumps | Conditional: drainage | checkboxes + integer | |
| K10 | Drainage (commercial/MF): metres of drain tile, water service, sanitary sewer, storm sewer; # catch basins or sumps; # rain water leaders | Conditional: drainage | numbers | |
| K11 | Applicant name, signature; inspector's approval for homeowner permit (office) | Required | text, signature | |

## 13. Land development questions from batch 2 (S55 soil/blasting bylaw; S16 TMP form; S54 drainage)

S16 (TMP form, June 2025) was a source in batch 1 but its fields were not listed; they are added here because BP-SFD-022 makes the TMP part of almost every new-house application.

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| L1 | Will soil be removed or deposited outside what the BP drawings show, or deeper than 1.2 m, or with slopes steeper than 2H:1V, walls over 1.2 m, or fill on ground steeper than 15%? | S55 s.5.1 | Required for BP with site work | Y/N (+ max depth) | Yes → PRE-SOIL |
| L2 | Is blasting or rock-breaking planned? None / blasting / rock-breaking; estimated rock volume (m³); purpose (house, garage, coach house, driveway/parking, utilities, pool, accessory, landscaping) | S55 s.5.2, 6.1–6.2 | Required for new construction | enum + number | → PRE-ROCK; compare with cap from `parcel.lot_area_m2` (400/600/800 m³) |
| L3 | TMP project activity and address | S16 Part B | Required (TMP) | text | Pre-fill |
| L4 | Contractor (name, company, address, cell, phone, email); alternate/site supervisor (name, company if different, cell); owner (name, cell, phone, email). *Verifier:* corrected from rendered S16 p.1; the alternate has no phone or email line | S16 Part B | Required (TMP) | text | Reuse contacts |
| L5 | Approximate construction start and end (month/year) | S16 Part B | Required (TMP) | month/year ×2 | |
| L6 | Peak-period parking spaces needed; parking plan map (8.5×11) | S16 Part C.1 | Required (TMP) | integer + upload | |
| L7 | Road/lane closure over 10 minutes needed? (No / Yes + reason) | S16 Part C.2 | Required (TMP) | Y/N + text | Yes → closure request 10 days ahead; Street Occupancy Permit (BP-ALL-018) |
| L8 | Truck access route map (8.5×11) incl. marshalling | S16 Part C.3 | Required (TMP) | upload | |
| L9 | Usual curbside collection day; how conflicts will be managed; copy of the recycling & garbage schedule | S16 Part C.4 | Required (TMP) | weekday + text + upload | |
| L10 | Applicant name, signature, project role, date | S16 | Required (TMP) | text, signature | |
| L11 | Storm drainage outlet: municipal storm sewer / ditch / stream / ocean (indirect) / dry well; gravity or pumped | S54 §5 | Required for new building | enum + Y/N | Dry well → MECH-013; pumped → BP-SFD-018 |
| L12 | Geothermal system: none / ground-source / ocean-source | S51 | Conditional (MECH) | enum | → MECH-011 |

## 14. CP Program Building Permit Application (S61, April 2021)

Used instead of S32 when the owner elects the Certified Professional Program (BP-MFC-008). Fields that S32 does not have are marked **new**.

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| M1 | Civic address; application date | Required | text, date | |
| M2 | Proposed work: Commercial / Multi-Family / Institutional (**new**; S32 has only "Other") / Other; New Building(s) Part 3 only / Tenant Improvement / Other | Required | multi-select | |
| M3 | Demolishing an existing building? | Required | Y/N | As S32 |
| M4 | **Aware of any contaminated soils on the property?** | Required | Y/N | **new**; Q-CP-1; Site Disclosure Statement (BP-MFC-004) |
| M5 | Within a Wildfire Hazard DPA? | Required | Y/N | Pre-fill `parcel.wildfire_dpa` (S01 asks this; S32 does not) |
| M6 | BCBC occupancy classes A1–F3 | Required | multi-select | As S32 |
| M7 | Construction value (subject to correction) | Required | currency | |
| M8 | Description of work; business name on premises; business operation (if applicable) | Required / optional | text | |
| M9 | **Certified Professional**: name, business name, address, postal, phone, email | Required | text | **new** |
| M10 | Registered property owner(s): name, address, postal, phone, email | Required | repeatable | |
| M11 | Authorized agent for owner (if applicable): name, business, address, postal, phone, email | Conditional | text | Needs S33 |
| M12 | Contractor (site contact): name, business, address, postal, phone, email | Required | text | |
| M13 | Applicant acknowledgement (information true; made with full knowledge and consent of all owners); applicant name, business, signature, email, phone | Required | checkbox, text, signature | Stronger wording than S32 |
| M14 | Office use: zone, BP number, demolition permit, DP/DVP/LUC, Environment DP, Wildfire Hazard DP, received by | – | – | Not applicant fields; "Zone" could be pre-filled from GIS |

## 15. Development Cost Charges – Calculations for BP Issuance (S66)

| # | Field | Status | Type | Notes |
|---|---|---|---|---|
| N1 | Project name; site address; applicant; zoning; municipal area; date of application | Required | text | Pre-fill zoning from `parcel.zone` |
| N2 | DWV DCC & GVS&DD: # townhouse units (4+ units, direct exterior entrance); # apartment units (4+, common lobby); m² non-residential floor area (excluding parking) | Required (new MF/commercial) | integers, m² | |
| N3 | TransLink DCC: # townhouse units (3+); # apartment units (3+); m² retail/service; m² office; m² institutional; m² industrial | Required | integers, m² | Definitions in the Regional Transportation DCC Bylaw |
| N4 | Demolition credits: m² non-residential to be demolished (with sealed RP letter); residential units to be demolished | Conditional | m², integer + upload | Cross-check with the MF demolition Housing Form (S37) |

## 16. Alternative Solution forms (S64 application; S65 completion letter)

| # | Field | Form | Status | Type | Notes |
|---|---|---|---|---|---|
| P1 | Date; BP number | S64, S65 | Required | date, text | BP number may not exist yet at application |
| P2 | Project address; project name; legal description (lot, block, D/L, plan) | S64, S65 | Required | text | Pre-fill from title/GIS |
| P3 | Alternative solution title and reference number; report date | S64, S65 | Required | text, date | One S64 per alternative solution (repeatable) |
| P4 | Specific Building Code references | S64, S65 | Required | text | |
| P5 | Author name, signature, professional seal (if applicable), company, address, phone, email | S64, S65 | Required | text, signature | |
| P6 | Report (4 copies on paper) with contents (a)–(g) | S63 | Required | upload | BP-ALL-015 |
