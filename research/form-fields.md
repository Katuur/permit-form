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
