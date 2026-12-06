# District of West Vancouver: permit requirements matrix

Researcher draft, retrieved 2026-12-06. This is for the online building and trade permit form prototype.

**How it was built.** Every row cites a District of West Vancouver (DWV) PDF that was downloaded and read in full. The few rows that rely on something else say so. Those other sources are provincial rules that a District document points to, and a handful of web-search snippets of District HTML pages. The HTML pages themselves could not be fetched because Cloudflare returns 403. Rows from snippets have confidence set to low or medium, and the page is listed under "Documents Jac must download". Nothing in this file is invented. Where I inferred something, the row says "inferred", gives the reason, and has low confidence.

**Verification (2026-12-06).** Every row was checked by an independent verifier against the downloaded source text; the `Verified` column gives the verdict (CONFIRMED / CORRECTED / UNSUPPORTED / NEEDS-STAFF). CORRECTED fixes are applied in place and marked *Verifier*. Evidence and fixes are in `verification.md`.

**Provided forms (2026-12-06).** Jac provided four previously blocked District PDFs (S32–S35). Rows changed or added because of them were re-verified against S32–S35 on 2026-12-06 (verdicts in the `Verified` column and in `verification.md`, "Re-verification 2026-12-06"); see "Changes from provided forms (2026-12-06)". Every applicant-facing field on those forms is listed in `form-fields.md`.

**Source codes.** S01, S02 and so on refer to the documents in `sources.md`, which gives each one's title, URL, document date, retrieval date and sha256. The key below repeats the title, URL and date so this file can be read on its own. Page references are PDF page numbers, meaning the n-th page of the file. Where a bylaw prints its own page number, it is given as "printed p.N". Section numbers are given for bylaws.

## Source key (short form; full detail in sources.md)

| Code | Title | Doc date | URL |
|---|---|---|---|
| S01 | Building Permit Application Form & Checklist – Single Family & Duplex (p.1 form, p.2 checklist) | Jan 2026 | https://www.westvancouver.ca/sites/default/files/media/documents/single-family-dwelling-and-duplex-permit-application-and-checklist-jan-2026.pdf |
| S02 | Demolition Permit Application Form | Feb 2026 | https://www.westvancouver.ca/sites/default/files/media/documents/demolition-permit-application-form-2026.pdf |
| S03 | Housing Form – SFD & Duplex Demolition Permit Applications | 2024 (Mar 2024) | https://www.westvancouver.ca/sites/default/files/media/documents/Housing%20Form%20for%20SFD%20and%20Duplex%20Demolition%20Permit%20Applications%202024%20%28NEW%29.pdf |
| S04 | Housing Form – New Multi-Family Building Permit Applications | Aug 2024 | https://westvancouver.ca/sites/default/files/media/documents/Housing%20Form%20for%20Multi-Family%20Building%20Permit%20Applications%202024-08-22%20%28NEW%29_0.pdf |
| S05 | Building Bylaw No. 5340, 2025 | in force 2025-06-23 | https://www.westvancouver.ca/sites/default/files/media/documents/5340%20BUILDING%20BYLAW%205340%202024.pdf |
| S06 | Fees and Charges Bylaw No. 5383, 2025 (consolidated to Amendment 5467, 2026) | eff. 2026-01-01; consolidation to 2026-07-06 | https://www.westvancouver.ca/sites/default/files/media/documents/5383-fees-and-charges-bylaw-5383-2025-consolidated-to-amendment-5467-2026.pdf |
| S07 | Electrical Permit Application Form | Jun 2019 (file modified Aug 2023) | https://westvancouver.ca/sites/default/files/media/documents/Electrical%20Permit%20Application%20Form.pdf |
| S08 | Load Calculation Form – Single Family Dwellings | Aug 2023 (file date) | https://westvancouver.ca/sites/default/files/media/documents/Load%20Calculation%20Form%20for%20Single%20Family%20Dwellings_0.pdf |
| S09 | Complex Buildings – Required Documentation for Final Inspection (Commercial & Multi-Family) | Jul 2025 (doc no. 4226621, 2021) | https://www.westvancouver.ca/sites/default/files/media/documents/Commercial%20and%20Multi%20Family%20Final%20Inspection%20Documentation%20Checklist%20-%20July%202025.pdf |
| S10 | Step Code Checklist / Passive House Checklist | Nov 2023 | https://westvancouver.ca/sites/default/files/media/documents/Step%20Code%20Passive%20House%20Checklist%20-%20Nov%202023_0.pdf |
| S11 | Information Bulletin – Renovation Projects and Hazardous Materials | Mar 2026 | https://www.westvancouver.ca/sites/default/files/media/documents/hazmat-info-bulletin-hazardous-materials-mar-2026.pdf |
| S12 | Declaration of Insurance Coverage for Registered Professionals | Jun 2019 | https://www.westvancouver.ca/sites/default/files/media/documents/2019_declaration_of_insurance_coverage_for_registered_professionals.pdf |
| S13 | Stormwater Management Plan Submission Guidelines | 2016 | https://www.westvancouver.ca/sites/default/files/media/documents/Stormwater%20Management%20Plan%20Submission.pdf |
| S14 | Confirmation of Commitment by Erosion and Sediment Control Supervisor | Oct 2025 | https://westvancouver.ca/sites/default/files/media/documents/Confirmation%20of%20Commitment%20Letter%20-%20updated%20October%202025.pdf |
| S15 | Erosion and Sediment Control (ESC) Plan Checklist | Sep 2025 | https://westvancouver.ca/sites/default/files/media/documents/Erosion%20and%20Sediment%20Control%20Plan%20Checklist%20-%20Sep%202025.pdf |
| S16 | Traffic Management Plan Application Form | Jun 2025 | https://www.westvancouver.ca/sites/default/files/media/documents/Traffic%20Management%20Application%20Form%20-%20June%202025.pdf |
| S17 | Planning Department Submission Checklist | May 2026 | https://www.westvancouver.ca/sites/default/files/media/documents/planning-department-submission-checklist-may-2026.pdf |
| S18 | Development Permit (Delegated) – process guide | Feb 2025 | https://www.westvancouver.ca/sites/default/files/media/documents/Development%20Permit%20%28Delegated%29_2.pdf |
| S19 | Development Procedures Bylaw No. 4940, 2017 (consolidated to Amendment 5427, 2026) | Jul 2026 (file) | https://westvancouver.ca/sites/default/files/media/documents/4940-development-procedures-bylaw-4940-2017-consolidated-up-to-amendment-bylaw-5427-2026_0.pdf |
| S20 | Tree Bylaw No. 4892, 2016 (consolidated to Amendment 5373, 2025) | Dec 2025 | https://westvancouver.ca/sites/default/files/media/documents/4892-tree-bylaw-4892-2016-consolidated-up-to-amendment-bylaw-5373-2025_0.pdf |
| S21 | Heritage Alteration Permit – Lower Caulfeild Heritage Conservation Area (guide) | Jun 2025 | https://westvancouver.ca/sites/default/files/media/documents/Lower%20Caulfeild%20Heritage%20Alteration%20Permit%20-%20June%202025_0.pdf |
| S22 | Fire Rescue Bylaw No. 5163, 2021 (consolidated to Amendment 5268, 2023) | Dec 2023 (file) | https://www.westvancouver.ca/sites/default/files/media/documents/5163%20CONSOLIDATED%20FIRE%20RESCUE%20BYLAW%205163%202021%20%28CONSOLIDATED%20UP%20TO%20AMENDMENT%20BYLAW%205268%202023%29_0.pdf |
| S23 | DWV Fire & Rescue Services – Plan Check Comments (web bulletin) | Jun 2024 | https://westvancouver.ca/sites/default/files/media/documents/DWV-_5739540-v1-DWV_Fire___Rescue_Services_Plan_Check_Comments_-_Web_Bulletin_-_Updated_June_2024.pdf |
| S24 | Radio Amplification Bylaw No. 5164, 2021 | eff. 2021-12-13 | https://westvancouver.ca/sites/default/files/media/documents/5164%20RADIO%20AMPLIFICATION%20BYLAW.pdf |
| S25 | Radio Amplification Bylaw – Letter of Intent template | May 2023 (file) | https://westvancouver.ca/sites/default/files/media/documents/Radio%20Amplification%20Bylaw%20No%205164%202021%20Letter%20of%20Intent%20%28LOI%29%20Template.pdf |
| S26 | Business Licence Application – Secondary Suite (with Zoning Bylaw s.130.05 excerpt) | May 2026 | https://westvancouver.ca/sites/default/files/media/documents/business-licence-secondary-suite-application-and-declaration-may-2026.pdf |
| S27 | Business Licence Application – Detached Secondary Suite (with Zoning Bylaw s.130.051 excerpt) | 2025 (Nov 2025 file) | https://www.westvancouver.ca/sites/default/files/media/documents/2025%20-%20Detached%20Secondary%20Suite%20Application%20Form.pdf |
| S28 | Inspections for Commercial Tenant Improvements | Mar 2017 (file) | https://westvancouver.ca/sites/default/files/media/documents/INSPECTIONS_FOR_COMMERCIAL_TENANT_IMPROVEMENTS.pdf |
| S29 | Council Agenda, April 14, 2025 (item 7: OCP Amendment Bylaw 5375 – Wildfire DPA) | 2025-04-14 | https://www.westvancouver.ca/sites/default/files/media/documents/25apr14-Agenda-Web-Final.pdf |
| S30 | Council presentation – Amendment to the Wildfire Hazard DPA Designation | 2025-02-24 | https://westvancouver.ca/sites/default/files/media/documents/25feb24-5-Presentation.pdf |
| S31 | Creeks Bylaw No. 3013, 1982 (consolidated to Amendment 5305, 2024) | May 2024 (file) | https://westvancouver.ca/sites/default/files/media/documents/3013%20CREEKS%20BYLAW%203013%201982%20(CONSOLIDATED%20UP%20TO%20AMENDMENT%20BYLAW%205305%202024).pdf |
| S32 | Building Permit Application Form – Commercial & Multi-Family (p.1) and Checklist – Commercial & Multi-Family Buildings (p.2) | Jan 2024 (doc 4353174v2) | provided by Jac 2026-12-06 (likely westvancouver.ca/media/3470) |
| S33 | Registered Owner's Authorization Letter | Aug 2022 (doc 5552486v1; file modified May 2023) | provided by Jac 2026-12-06 (likely westvancouver.ca/media/1492) |
| S34 | Owner's Acknowledgement for Part 3 Buildings ("Schedule B of Building Bylaw No. 4400") | Jun 2019 (doc 3913261v1) | provided by Jac 2026-12-06 (likely westvancouver.ca/media/10290) |
| S35 | Confirmation of Commitment Letter – Hazardous Materials | Updated Jan 1, 2024 (doc 4345199v1) | provided by Jac 2026-12-06 (possibly westvancouver.ca/media/3472) |
| W-x | District HTML pages, known only from web-search snippets (not downloaded, Cloudflare 403) | – | see "Documents Jac must download" |

## Trigger vocabulary (for machine translation)

**Parcel attributes** come from GIS and are known for every address:
- `parcel.zone` (string, e.g. "RS3")
- `parcel.zoning_class`
- `parcel.lot_area_m2`
- `parcel.year_built` (integer or null)
- `parcel.ocp_designation`
- `parcel.actual_use`
- `parcel.is_strata_unit` (bool)
- `parcel.wildfire_dpa` (bool)
- `parcel.foreshore_dpa` (bool)
- `parcel.heritage_status`. The enum must separate `register` (on the Municipal Heritage Register), `lower_caulfeild_hca` and `none`. See Q-HER-1.
- `parcel.nesting_buffer` (bool)

**Applicant answers** use the `ans.` prefix:
- `ans.permit`: one of BP, DEMO, EL, MECH, SPR. MECH covers plumbing, drainage and hot water heating permits under Building Bylaw Part 14.
- `ans.building_type`: one of sfd, duplex, coach_house, multi_family, commercial, institutional, industrial, accessory.
- `ans.work`: one of new, addition, alteration_interior, alteration_exterior, alteration_both, repair, tenant_improvement, demolition_only, pool_new, pool_decommission, pool_repair, secondary_suite, garage_carport, accessory_structure, retaining_wall, solar, power_pole, deck, building_move, temporary_building.
- `ans.demolish_existing` (bool)
- `ans.construction_value` ($)
- `ans.applicant_role`: one of owner, architect_designer, contractor, agent, tenant, demolition_contractor. `tenant` is offered only on the MF/commercial form (S32 p.1).
- `ans.owner_is_corporation` (bool), `ans.owner_is_strata_corporation` (bool): drive the corporate-search and AGM-minutes attachments to the owner's authorization (S33)
- `ans.occupancy_classes`: multi-select of BCBC major occupancies A1, A2, A3, A4, B1, B2, B3, C, D, E, F1, F2, F3 (S32 p.1)
- `ans.business_name`, `ans.operation_type` (text, "if applicable"; S32 p.1)
- `ans.hazmat_acknowledged` (bool): the S32 p.1 pre-1990 hazmat checkbox
- `ans.dp_issued` (bool): a Development Permit applies to the project
- `ans.vch_regulated_use` (bool): food handling, recreational, personal service or daycare facility (S32)
- `ans.grease_interceptor` (bool)
- `ans.energy_lces` (bool): Part 3 Low Carbon Energy System option (S32)
- `ans.underpinning` (bool), `ans.tower_crane` (bool), `ans.flood_hazard` (bool)
- `ans.code_part`: 3 or 9 (BC Building Code Part). The applicant or their designer declares it.
- `ans.new_dwelling_units` (int)
- `ans.addition_area_m2`
- `ans.storeys`
- `ans.has_basement`
- `ans.variance`: one of none, bov, dvp.
- `ans.grinder_pump` (bool)
- `ans.creek_on_site` (bool)
- `ans.within_15m_top_of_bank` (bool). Not in GIS: ask the applicant, then staff confirm.
- `ans.within_15m_natural_boundary_ocean` (bool)
- `ans.form_character_dpa` (bool). Not in GIS: ask the applicant, then staff confirm.
- `ans.driveway_change` (bool)
- `ans.work_on_district_land` (bool), meaning boulevard or right of way
- `ans.excavation` (bool)
- `ans.excavation_exceeds_1to1_to_property_line` (bool)
- `ans.structural_change` (bool)
- `ans.retaining_wall_exposed_height_m`
- `ans.no_roof_overhangs` (bool)
- `ans.envelope_nonprescriptive` (bool)
- `ans.stormwater_pumped` (bool)
- `ans.infiltration_system` (bool)
- `ans.private_sewage` (bool), `ans.private_water` (bool), `ans.private_storm` (bool)
- `ans.protected_trees_to_cut` (bool)
- `ans.heat_pump_generator_ac_ev` (bool)
- `ans.ev_charger` (bool)
- `ans.sprinkler_heads_new_or_relocated` (int)
- `ans.solar_hot_water` (bool)
- `ans.homeowner_doing_own_work` (bool)
- `ans.residential_hpa_applies` (bool): Homeowner Protection Act new home coverage applies
- `ans.alternative_solution` (bool)
- `ans.is_heat_pump_only` (bool)

`MFC_NEW_ADD := ans.building_type in {multi_family, commercial, institutional, industrial} && ans.work in {new, addition}` (S32 p.2 §2 "New buildings and additions").

`MFC_TI := ans.building_type in {multi_family, commercial, institutional, industrial} && ans.work in {tenant_improvement, alteration_interior}` (S32 p.2 §3 "Tenant improvements and interior alterations"). Exterior alterations and repairs fall in neither list (Q-MFC-7).

`builtPre1990 := parcel.year_built != null && parcel.year_built < 1990`. If `year_built` is null, ask the applicant (S01 p.1 asks "Is the existing building pre 1990?").

**Permit-type codes** used in "Applies to":
- BP-SFD: new single family or duplex
- BP-SFD-ALT: addition, alteration or renovation to a single family dwelling or duplex
- BP-CH: coach house / detached secondary suite
- BP-SS: secondary suite
- BP-ACC: accessory building, garage, carport or deck
- BP-RW: retaining wall
- BP-POOL
- BP-SOLAR
- BP-MF: multi-family, new or alteration
- BP-COM: commercial or institutional, new or alteration
- BP-TI: tenant improvement
- BP-MOVE
- BP-TEMP
- DEMO
- EL: electrical
- MECH: plumbing, drainage or hot water heating
- SPR: fire sprinkler
- ALL-BP: every Building Permit type

---

## 1. Requirements common to all Building Permits

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-ALL-001 | Completed application form, signed by the Owner or by an applicant holding the Registered Owner's Authorization Letter (DWV form: S01 for SFD/duplex/coach house; S32 p.1 for commercial, multi-family and TI) | always | ALL-BP | application | S05 s.11.2(a), 11.4(a) (PDF p.30, p.34); S01 p.1; S32 p.1 | high | Submit through the DWV "Document Upload Centre" (S01 p.1, S02 p.1). The application is void if no permit is obtained within 6 months of application (S01 p.1; S32 p.1). The bylaw says application expiry is 180 days from a complete application (S05 s.17.8, PDF p.51). *2026-12-06:* S01 and S32 are both signed by the **Applicant**, who may be the owner or another role with the S33 letter (BP-ALL-003); the bylaw's "Owner" includes an authorized Agent (S05 s.2.1). Both forms state "THE PERMIT APPLICATION FEE IS NON-REFUNDABLE". MF/commercial form content: BP-MFC-001; every field: `form-fields.md`. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-002 | Land title search issued within the last 30 days, with copies of covenants, easements, rights of way and other encumbrances | always | ALL-BP, DEMO | application | S01 p.2 §1; S05 s.11.2(c), 11.4(c); S02 p.1; S32 p.2 §1(e) | high | Confirms the prototype's "title" rule. S02 (demolition) says "not more than 30 days old c/w all encumbrances". *2026-12-06:* the MF/commercial checklist asks for **2 sets** (S32 p.2 §1(e)); for an upload this is presumably one PDF (Q-MFC-1). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-003 | Registered Owner's Authorization Letter (DWV form S33), signed by **all** registered owners, appointing the applicant as their Agent. The owners initial the powers granted; item 1, "Act on my behalf for all purposes relative to the application and issuance of a Building Permit", is the one a BP needs. | `ans.applicant_role != owner` (roles: architect_designer, contractor, agent on S01 and S32; tenant on S32 only) | ALL-BP, DEMO, EL? | application | S01 p.1; S02 p.1; S32 p.1 ("Applicant other than owner must submit a Registered Owner's Authorization Letter"), p.2 §1(b); S33 p.1; S05 s.11.1(d) (PDF p.29–30); S04 p.1 | high | *2026-12-06, from S33 p.1:* "All Registered Owners must sign. For corporate ownership, a Corporate Search must be submitted showing proof of signing authority. Strata Council Members may submit AGM minutes identifying elected Council Members." So: if `ans.owner_is_corporation`, also require a **corporate search** showing signing authority; if the owner is a strata corporation, council members sign and attach **AGM minutes** naming them (answers Q-GEN-3). Each owner gives printed name, signature, date signed, phone and email; the paper form has two owner blocks, so the online form needs a repeatable owner list. Powers 2–4 on S33 (copies of plans with a House Plan Request Form; a Comfort Letter / property search; an address change with an Owner Request for Property Address Change Form) are outside a BP. S32 p.2 §1(b) lists the letter without a condition while S32 p.1 conditions it on applicant ≠ owner; implement the condition (Q-MFC-6). The bylaw definition of "Owner" includes an Agent authorized "in the form established by the Manager" (S05 s.2.1, PDF p.7). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-004 | Owner's Acknowledgement for Part 3 Buildings (DWV form S34). The owner acknowledges that the District will not perform inspections related to the construction, that its role is restricted to monitoring, and that sole responsibility for construction and compliance rests with the owner, the builder and their professional consultants; and confirms having advised them of their responsibilities. Signed by the Owner, or by an Agent who "must be a signing officer of a company". | **Part 3:** `ans.code_part == 3` (every Part 3 BP: S05 s.11.2(b) sets no work-type condition; S32 p.2 §2(e) lists it under "New buildings and additions", and §3 for TI and interior alterations omits it). *Verifier: was limited to `ans.work in {new, addition}`, which dropped the bylaw requirement for Part 3 TI and alterations.* **Part 9:** bylaw only; see notes. | BP-MF, BP-COM, BP-TI (Part 3); Part 9 NEEDS-STAFF | application (S32 p.2). S34 has a "Re: Building Permit No." field, so it may be completed once a BP number exists. | S32 p.2 §2(e) ("DWV Owner's Acknowledgement for Part 3 Buildings"); S34 p.1; S05 s.11.2(b), s.11.4(b) (PDF p.30, p.34); s.7.3(c) "where required by the Building Inspector" (PDF p.20) | high (Part 3 new or addition); medium (Part 3 TI or alteration: the bylaw requires it, S32 §3 omits it); low (Part 9) | *2026-12-06:* the Part 3 trigger is now confirmed by S32. S34 is dated June 2019 and labelled "Schedule B of Building Bylaw No. 4400, 2004", the repealed bylaw; its title differs from the bylaw's "Owner's Acknowledgement of Responsibility and Undertaking" (S05). The **signatory** rule is narrower than BP-ALL-003: the agent line is for a signing officer of a corporate owner, not any agent appointed under S33. It is still not on the SFD/duplex checklist (S01), though S05 s.11.4(b) requires one for Part 9, and no Part 9 version was found. Q-GEN-1 stays open for Part 9 and for Part 3 alterations and TI. *Verifier:* until staff answer, collect it for Part 3 TI too, since S05 s.11.2(b) (in force 2025) is newer than S32 (Jan 2024) and S32 ends with "This may not be a complete list". | **CORRECTED** (re-verified 2026-12-06) |
| BP-ALL-005 | Declare construction value; the District may substitute its own value from costing guides | always | ALL-BP | application | S01 p.1 ("Subject to correction after plan review"); S05 s.2.1 "Construction Value" (PDF p.5) | high | This value drives the fee estimate (§Fees). If the applicant disputes the District's value, they may provide a BC Quantity Surveyor estimate before paying. | **CONFIRMED** |
| BP-ALL-006 | Compliance with every District bylaw, unless varied by DP, DVP or Board of Variance order | always | ALL-BP | before issuance | S05 s.11.1(b) (PDF p.29) | high | — | **CONFIRMED** |
| BP-ALL-007 | Development permit obtained if the site is in an OCP development permit area (see §Prerequisite approvals) | any applicable DPA trigger (§PRE) | ALL-BP | before issuance (in practice, before BP application; S01 p.1) | S05 s.11.1(a); S01 p.1; S18 p.3 step 9 | high | S01 p.1: answering Yes to creek, 15 m, foreshore or wildfire "will require an Environmental Development Permit and/or Foreshore Development Permit and/or Wildfire Hazard Development Permit". | **CONFIRMED** |
| BP-ALL-008 | Copies of Planning Department approvals: EDP, FDP, WHDP, DVP, DP | any approval obtained or required under §PRE, or `ans.variance == dvp` | ALL-BP | application | S01 p.2 §1 | high | — | **CONFIRMED** |
| BP-ALL-009 | Summary of Zoning Variances form | `ans.variance in {bov, dvp}` | BP-SFD, BP-SFD-ALT, BP-CH, BP-ACC, BP-RW, BP-POOL | application | S01 p.1 | high | The form itself was not found (W-3). The Board of Variance process requires a BP application first (search snippet, W-4). | **CONFIRMED** |
| BP-ALL-010 | Building Code compliance summary: Code edition, Part 3 or Part 9, and other details listed in the bylaw | always (Part 9: s.11.4(n); Part 3: s.11.2(d)) | ALL-BP | application | S05 s.11.2(d) (PDF p.30–31), s.11.4(n) (PDF p.35) | high | — | **CONFIRMED** |
| BP-ALL-011 | Copies of approvals required under any health or safety enactment, e.g. sewage disposal permits, highway access permits, Ministry of Health approvals | `ans.private_sewage` OR highway access required OR health approval required | ALL-BP | application | S05 s.11.2(m), s.11.4(j) | high | "Highway access" here means a provincial highway (MoTI). The form can only ask the applicant. | **CONFIRMED** |
| BP-ALL-012 | Approval of an alternate private sewage, water or storm system from the District and other authorities | `ans.private_sewage` OR `ans.private_water` OR `ans.private_storm` | ALL-BP | before issuance | S05 s.11.1(e)-(g) (PDF p.30); s.14.7 (PDF p.45) | high | s.14.7: a private sewage system needs local health board approval before the permit is issued, and is allowed only where no municipal sewer is available. | **CONFIRMED** |
| BP-ALL-013 | Completion agreement plus letter of credit or cash security for on-site and off-site works and services | on- or off-site works and services required but not complete (staff determine) | ALL-BP | before issuance | S05 s.11.1(h) | medium | Staff-driven. The form can show it as "may be required". | **CONFIRMED** |
| BP-ALL-014 | Parcel must be on a registered subdivision plan and have a civic address | new parcel | ALL-BP | before issuance | S05 s.11.1(c) | high | GIS address lookup satisfies this for existing parcels. | **CONFIRMED** |
| BP-ALL-015 | Alternative solution: evidence certified by a P.Eng or Architect, plus fee; for MF/commercial, the DWV Alternative Solutions Application Forms | `ans.alternative_solution` | ALL-BP | application | S05 s.11.7 (PDF p.37); S06 p.6; S32 p.2 §2(e) ("DWV Alternative Solutions Application Forms, if applicable") | high | Fee $585 first review, $415 each later revision (§Fees). *2026-12-06:* S32 shows a DWV form exists; it was not downloaded (J-36). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-016 | Home warranty insurance evidence and licensed residential builder (Homeowner Protection Act s.30(1)), or proof of an HPA exemption | `ans.residential_hpa_applies` (new residential occupancy) | BP-SFD, BP-CH, BP-MF, BP-SS? | before issuance ("at time of permit pick-up", S32) | S05 s.11.10–11.12 (PDF p.37–38); S01 p.2 §1 "BC Housing – New Home Registration Form (if applicable, required before permit issuance)"; S32 p.2 §1(d) "Homeowner Protection Office – New Home Registration Form (if applicable: required at time of permit pick-up)" | high | Provincial rule referenced by the District. Whether a secondary suite or major renovation triggers it is decided by BC Housing; the form should ask and staff confirm. *2026-12-06:* S32 confirms it for MF; same timing. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-017 | Security (damage) deposit, cash or irrevocable LOC, in the amount set by the Fees Bylaw | always (amount by type; §Fees F-DEP) | ALL-BP, DEMO | before issuance | S05 s.18.1 (PDF p.55); S06 PDF p.7–8 | high | Not in the prototype. | **CONFIRMED** |
| BP-ALL-018 | Street Occupancy Permit (separate Engineering application, at least 10 business days ahead): form, sketch, Traffic Control Plan if a lane is closed, fee, insurance certificate | construction encroaches on a District highway, e.g. storage or site office | ALL-BP | before the encroachment | S05 s.7.10–7.11 (PDF p.21–22) | high | A separate permit. The form could flag it only. | **CONFIRMED** |
| BP-ALL-019 | Hazmat survey by a licensed asbestos surveyor, uploaded to the Document Upload Centre for approval | `builtPre1990 && ans.work in {addition, alteration_interior, alteration_exterior, alteration_both, repair, tenant_improvement, secondary_suite}` (renovation of the existing pre-1990 building). *Verifier: was `ans.work != new`, which wrongly caught pools, solar, retaining walls, new accessory structures and demolition-only.* | BP-SFD-ALT, BP-SS, BP-ACC?, BP-MF, BP-COM, BP-TI, EL?, MECH? | **before issuance** (may follow the application) | S11 p.1 §1; S01 p.1, p.2 §2; S32 p.1, p.2 §2(e) | high | Confirms the prototype: pre-1990 renovation, and "can be added any time before the permit is issued". **New:** S11 §3 requires a **clearance letter** from a licensed abatement contractor or surveyor (with a final air clearance test if abatement was high-risk), sent to hazmat@westvancouver.ca **before the first inspection is booked**, whenever the survey finds asbestos or lead. For demolition see DEMO-011 and Q-HAZ-1. *2026-12-06:* S32 p.1 has a required-looking checkbox, "I understand a hazmat survey is required for renovations in pre-1990 buildings and I will submit this before permit issuance" (`ans.hazmat_acknowledged`); S32 p.2 §2(e) lists "Hazmat Survey (for renovations on pre-1990 buildings)". For TI and interior alterations S32 §3 lists the **Confirmation of Commitment Letter** instead (BP-ALL-028, timing conflict Q-HAZ-3). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-020 | Abatement may only start after a demolition, building or trade permit is issued | the hazmat survey identifies hazardous materials | same as BP-ALL-019 | after issuance | S11 §2 | high | Show as guidance text, not as a document. | **CONFIRMED** |
| BP-ALL-021 | Owner must post signage, provide a toilet, fence excavations within 3 m of a property line (1.8 m metal fence), and follow the approved TMP | permit issued | ALL-BP | during construction | S05 s.7.7 (PDF p.20–21) | high | Conditions, not uploads. They could go into the "what happens next" text. | **CONFIRMED** |
| BP-ALL-022 | Notify the inspector of any change in Registered Professional within 24 h; stop work until new letters of assurance are provided | an RP is involved | ALL-BP | during construction | S05 s.7.12–7.13 | high | Condition. | **CONFIRMED** |
| BP-ALL-023 | Tree protection barriers (Tree Bylaw Schedule A) installed before any site preparation, demolition, excavation or construction, then a District Arborist inspection | site has protected trees outside the Permitted Building Envelope, a neighbour's critical root zone on site, boulevard trees, or District land within 3 m | ALL-BP, DEMO | before work starts | S20 s.5.2–5.3 (PDF p.10) | high | Ties to the prototype's q_trees. | **CONFIRMED** |
| BP-ALL-024 | Tree cutting permit for each protected tree to be cut, with an ISA-certified arborist report (contents in s.8.2) | `ans.protected_trees_to_cut`. "Protected" includes any tree ≥20 cm DBH on a parcel being developed with a new residential or commercial building (S20 def. (b)), any tree ≥75 cm DBH, trees in watercourse or foreshore protection areas, heritage trees, nest trees, and all trees on District land | BP-SFD, BP-CH, BP-MF, BP-COM, any | before cutting | S20 PDF p.7 (def. "Protected tree"), s.6.1, s.8.2 (PDF p.11, 14) | high | A separate permit. Fee $330 plus $120 per extra tree (S06 PDF p.17). Replacement tree security is $1,000 per tree, maximum $10,000 (S20 s.7.1.3). Inside a WPA or FPA, an EDP or FDP counts as the tree permit (s.6.1). | **CONFIRMED** |
| BP-ALL-025 | Tree permit may be withheld until the end of nesting season | `parcel.nesting_buffer` AND trees are to be cut | any | before cutting | S20 s.6.7 (PDF p.12) | high | The only District rule found that uses the nesting-site buffer. The prototype also routes this case to Environmental review; that routing is plausible but no source supports it. | **CONFIRMED** |
| BP-ALL-026 | Construction Fire Safety Plan (Fire Chief template) with the CFSP review fee; keep it updated; include a Fire Code 5.6.1.2 Exposure Report by a Registered Professional | always: S22 s.7.17 applies at every BP application, and s.9.73 says "All construction and demolition sites must have a Construction Fire Safety Plan" | ALL-BP, DEMO | BP application per S22 s.7.17 and S32 p.2 §2(e); the bulletin (S23 p.2) says "before construction starts" | S22 s.7.17–7.19 (PDF p.18), s.9.73 (PDF p.37); S23 p.2; S32 p.2 §2(e) | high (MF/COM new and additions); medium (others) | **Verifier correction:** previously limited to MF/COM "before construction", with s.7.17 unread. The bylaw puts it at BP application for all construction and demolition. Whether staff enforce it for Part 9 houses, and the timing conflict with S23, stay with Q-FIRE-2. No CFSP-specific review fee was found in S06 (the FSP review rate is $175/h, S06 PDF p.79). *2026-12-06:* S32 p.2 §2(e) lists a "Construction Fire Safety Plan (C-FSP) containing written procedures to address: protection of life and property, emergency procedures, and fire hazard control" in the application checklist for new MF/commercial buildings and additions (West Vancouver Fire & Rescue 604-925-7370). It is not in S32 §3 (TI and interior alterations). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-ALL-027 | Interface construction risk mitigation checklist for high-risk activity, e.g. excavating or hot work, on HIGH or EXTREME fire danger days | high-risk activity during high or extreme fire danger (Fire Rescue Bylaw s.8.13) | any | during construction | S23 p.3 | medium | Guidance only. | **CONFIRMED** |
| BP-ALL-028 | Confirmation of Commitment Letter – Hazardous Materials (DWV form S35), signed by the Owner or the Owner's Agent. It confirms that the project includes buildings or structures built before 1990; that a licensed asbestos abatement contractor will prepare a hazmat survey and submit it to Permits & Inspections "prior to scheduling any site inspections"; that if hazardous materials are found, remedial work and a post-abatement clearance letter (WorkSafeBC) will follow; and that inspection requests may be declined until the site is formally cleared. Fields: date, subject property address, project description, signer's printed name, signature. | `builtPre1990 && ans.work in {addition, alteration_interior, alteration_exterior, alteration_both, repair, tenant_improvement}` (S35: "For renovation, addition and alteration projects") | BP-TI and MF/commercial interior alterations (S32 p.2 §3); BP-SFD-ALT, BP-SS? (S35 is generic but S01 does not list it) | application (S32 p.2 §3 lists it in the application checklist) | S35 p.1; S32 p.2 §3 | medium | **Timing conflict.** S35 (Jan 2024) sets the survey deadline as "prior to scheduling any site inspections" and does not mention issuance, so it implies the survey may follow the permit (*Verifier: reworded; S35 does not say so expressly*). S11 (Mar 2026, newer) and S32 p.1 require the survey **before permit issuance**. S32 asks for the survey itself for new buildings and additions (§2(e)) but only this letter for TI and interior alterations (§3). Until staff answer Q-HAZ-3, collect the S35 letter at application for pre-1990 MF/commercial TI and interior alterations, and keep blocking issuance on the survey (BP-ALL-019, the newer rule). An "Owner's Agent" signer needs the S33 authorization (S35 footnote). S35 says a licensed asbestos *abatement contractor* prepares the survey; S11 says a licensed asbestos *surveyor*. | **CORRECTED** (re-verified 2026-12-06) |

## 2. New single family dwelling / duplex (BP-SFD)

S01 (Jan 2026) is the governing checklist. It says "Incomplete submissions will not be accepted". All rows in §1 also apply.

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-SFD-001 | Housing Form (Provincial Housing Supply Act) | `ans.work == new && ans.building_type in {sfd, duplex, coach_house}` OR `ans.work == secondary_suite` | BP-SFD, BP-CH, BP-SS | application | S01 p.2 §1 ("New Single Family, Duplex, Secondary Suites and/or Coach House ... ONLY") | high | **Partly contradicts the prototype.** The prototype requires it for new residential or demolition; S01 adds secondary suites and coach houses. Demolition uses a separate form (DEMO-003). The new-SFD version of the form was not found as a PDF (W-5). | **CONFIRMED** |
| BP-SFD-002 | Topographical survey by a BC Land Surveyor, original seal, within 6 months of application, minimum 1:100. Must show geodetic datum points, lot area (m), the outline of proposed and original buildings, creeks, roads and lanes, waterfront boundaries, accretions, trees, hedges, boulevard and right-of-way structures, and foreshore structures. Must show **each tree's location, DBH (at 1.4 m) and species**, the permitted building envelope, and the trees proposed to be cut for a driveway or accessory building outside the envelope. | `ans.permit == BP && ans.building_type in {sfd, duplex, coach_house}` (S01 does not condition it). Bylaw: Part 9 survey plan, which the inspector may waive | BP-SFD, BP-CH; BP-SFD-ALT (see BP-ALT-002) | application | S01 p.2 §3(a); S05 s.11.4(d) | high | **Contradicts the prototype**, which requires a survey only for new work, additions or tree work. S01 requires it for every application on this form. Interpolated grades and sealed site plans or overlays are not accepted. The tree data satisfies the Tree Bylaw "Tree Survey" definition (S20 PDF p.9). | **CONFIRMED** |
| BP-SFD-003 | Site plan, minimum 1:100. Must show: north arrow, rights of way, easements, creeks, covenants; outlines of all buildings including accessory; cantilevers, overhangs, decks, fireplaces, window wells, projections and stairs; setbacks in metric and imperial; average grade calculations; natural and finished grades at corners; retaining walls, planters and fences with elevations; driveway location, slope, and impermeable area in the front yard; zoning summary (lot width, site coverage, floor area incl. exemptions) | always for this form | BP-SFD, BP-CH, BP-SFD-ALT (waivable) | application | S01 p.2 §3(b); S05 s.11.4(e) referencing s.11.2(f)(i)–(xxi) | high | The bylaw list (s.11.2(f)) adds: legal description; location and species of all trees over 10 cm diameter; top of bank; fire access routes; accessible path; service connections; curbs, manholes and poles; first-storey floor elevation; and the geodetic elevation of the floor where flood mapping applies. | **CONFIRMED** |
| BP-SFD-004 | Floor and roof plans, minimum 1:50, fully dimensioned. Label smoke alarms, CO alarms and exhaust fans. **Show solar-ready conduit and radon piping on each floor and roof plan, plus the radon layout at the slab.** | always | BP-SFD, BP-CH, BP-SFD-ALT | application | S01 p.2 §3(c); S05 s.11.4(f) | high | The solar-ready and radon detail is new to the prototype. | **CONFIRMED** |
| BP-SFD-005 | Elevations, minimum 1:50: four per building. Show roof slope and eaves; elevations of floors, plates, parapets, mean roof height and ridges; finished grade line; window and door sizes and areas; highest building face; spatial separation with the BCBC table reference | always | BP-SFD, BP-CH, BP-SFD-ALT (exterior work) | application | S01 p.2 §3(d); S05 s.11.4(h) | high | — | **CONFIRMED** |
| BP-SFD-006 | Cross sections, minimum 1:50. Show floor-to-ceiling heights; building height from average grade; all assemblies and venting; decks over living space; crawlspace and attic; conformance with BCBC 9.32 and 9.36. Assemblies must match the Energy Advisor pre-construction report. | always | BP-SFD, BP-CH, BP-SFD-ALT | application | S01 p.2 §3(e); S05 s.11.4(g),(i) | high | — | **CONFIRMED** |
| BP-SFD-007 | Structural drawings sealed and signed by a P.Eng, showing compliance with BCBC 2024 Part 4 or the CWC Guide | `ans.work == new` OR `ans.structural_change` | BP-SFD, BP-CH, BP-SFD-ALT | application | S01 p.2 §3(f) | high | Broadly confirms the prototype. | **CONFIRMED** |
| BP-SFD-008 | Foundation and excavation design by a Registered Professional, with Schedules A, B, C-A, C-B | `ans.code_part == 9 && (ans.work == new \|\| ans.addition_area_m2 > 55)`, excluding garages, carports, sheds and similar | BP-SFD, BP-SFD-ALT, BP-CH | application (Sched B); final (C-B) | S05 s.9.3(a) (PDF p.24), s.11.4(k) | high | **Refines the prototype**, which uses "addition". The bylaw threshold is an addition over 55 m². | **CONFIRMED** |
| BP-SFD-009 | Geotechnical Registered Professional (Schedule B) | `ans.work == new && ans.code_part == 9` (s.9.3(e)); or excavation steeper than 1:1 to the property line (s.9.3(f)); or a parcel the inspector considers hazardous (flood, slide etc.; s.9.3(j)) | BP-SFD, BP-CH, BP-MF, BP-COM, BP-POOL, BP-RW | application | S05 s.9.3(e),(f),(j); S01 p.2 §2 | high | S01 lists Geotechnical as a required Schedule B discipline. Under s.9.3(j) a hazardous parcel also needs a geotechnical engineer's report certifying the parcel is safe for the intended use (Community Charter Div. 8). | **CONFIRMED** |
| BP-SFD-010 | Sealed geotechnical engineer letter confirming the property's Site Class | "where applicable" (not defined) | BP-SFD, BP-CH | application | S01 p.2 §2 | medium | Likely needed when structural seismic design uses the site class. Ask staff (Q-SFD-2). | **NEEDS-STAFF** |
| BP-SFD-011 | BCBC 2024 Schedule B plus the DWV Declaration of Insurance for each discipline: **Building Envelope, Geotechnical, Structural, Civil (Storm Water)**. Schedules must name the discipline and items, e.g. SFD, pool, retaining walls, accessory building, coach house. | each RP engaged; for new SFD all four are listed | BP-SFD, BP-CH, BP-SFD-ALT (per trigger) | application | S01 p.2 §2; S12 p.1; S05 s.9.2 | high | The prototype's "Schedule B and DWV Schedule C" label is stale. S12 is titled "Schedule C (and Schedule B) of Building Bylaw No. 4400, 2004", which is the repealed bylaw. Insurance must be at least $1,000,000 E&O (S12). | **CONFIRMED** |
| BP-SFD-012 | Building Envelope Registered Professional | `ans.code_part == 3` OR (`ans.code_part == 9` AND NOT (alteration or addition ≤ 46 m²)) OR more than one dwelling unit OR `ans.envelope_nonprescriptive` | BP-SFD, BP-CH, BP-MF, BP-COM, BP-SFD-ALT | application | S05 s.9.3(i) (PDF p.24) | high | So a new SFD always needs one, and an addition or alteration over 46 m² needs one. | **CONFIRMED** |
| BP-SFD-013 | Registered Professional design where no roof overhangs are provided | `ans.no_roof_overhangs` (unless the inspector waives) | Part 9 BP | application | S05 s.9.3(h) | high | — | **CONFIRMED** |
| BP-SFD-014 | Energy Step Code documents prepared by an NRCan Energy Advisor: BC Step Code Compliance Checklist (pre-construction); HOT2000 or Compliance Calculator with detailed model report(s); GHG Calculator (signed PDF for the EL-3 pathway); architectural drawings with assembly details and a 9.36 compliance statement from the designer | `ans.work == new && ans.code_part == 9` (any building type) | BP-SFD, BP-CH, BP-MF (Part 9), BP-COM (Part 9) | application | S10 p.1; S01 p.2 §2; S05 s.26.1–26.2 | high | Confirms and broadens the prototype. It applies to all new Part 9 buildings, not only residential ones. Dwellings with suites are modelled with base loads for 4 adults. If the MEUI or TEDI % options are used, attach the ERS Home Owner Information Sheet. If EL-3 with mixed fuels, add a second model without the heat pump. An as-built BC Energy Compliance Report is due at final inspection; an energy design report at rough-in framing (S05 s.26.5). Performance targets are in BP-SFD-016. | **CONFIRMED** |
| BP-SFD-015 | Passive House route instead of Step Code: Compliance Checklist from a Certified PH Designer or Consultant; PHPP; Passive House Building Certifier assurance letter; drawings with a zoning summary referencing s.120.29 | applicant chooses Passive House | BP-SFD, BP-CH, BP-MF | application | S10 p.2 | high | The certifier letter also earns a 10% fee reduction (§Fees F-BP-R4). | **CONFIRMED** |
| BP-SFD-016 | Energy performance target. Part 9: Step 5, or Step 4 + Zero Carbon EL-3. Detached secondary suite: Step 5, or Step 3 + EL-3. Part 3 residential: Step 4, or Step 2 + EL-3. Part 3 business or mercantile: Step 2 + EL-3. | `ans.work == new` | BP-SFD, BP-CH, BP-MF, BP-COM | design | S05 s.26.1–26.4 (PDF p.60) | high | Shown as information. A search snippet of the District Step Code page (W-6) says "Pathway 1: Step 4 + ZCSC" for Part 9. Consistent. | **CONFIRMED** |
| BP-SFD-017 | Stormwater Management Plan by a P.Eng specialising in stormwater, sealed, with Schedule B and the DWV insurance declaration. Shows pre- and post-development runoff rate and volume, storage and orifice sizing for the 1:10-year storm (1–24 h), source controls, plans and a profile, all based on the BCLS topographic survey. Minimum 1:500 on 11×17. Goal: no net increase in rate or volume. | `ans.building_type in {sfd, duplex} && (ans.work == new \|\| "redevelopment")` | BP-SFD, BP-SFD-ALT (major) | application | S13 p.1–2; S01 p.2 §4 | high (new); low (alteration) | S13 says "any new single-family home or duplex or redevelopment of a single-family home or duplex". "Redevelopment" is undefined; see Q-LD-1. The prototype's `isNew() \|\| q_drainage` is reasonable. S13 still references BCBC 2012 (stale). SWMP review fee is collected at BP application (§Fees). | **CONFIRMED** |
| BP-SFD-018 | Pumped stormwater: in-home pump-failure alarm, backup power such as a generator, and a **Section 219 covenant** for maintenance | `ans.stormwater_pumped` | BP-SFD, BP-SFD-ALT | before issuance (covenant); occupancy | S13 p.1 | high | Covenant registration fee: $675 (S06 PDF p.12). | **CONFIRMED** |
| BP-SFD-019 | Infiltration system (rock pit, tank, trench): designed and certified by a P.Eng. A geotechnical report with neighbour impact assessment and in-situ double-ring infiltrometer rate goes in with the application. | `ans.infiltration_system` | BP-SFD, BP-SFD-ALT, MECH | application | S05 s.14.3 (PDF p.45) | high | — | **CONFIRMED** |
| BP-SFD-020 | Stormwater after installation: as-built drawings, Schedule C-B, and an O&M manual | SWMP required | BP-SFD | before final | S13 p.1 | high | — | **CONFIRMED** |
| BP-SFD-021 | Erosion and Sediment Control plan **plus** Confirmation of Commitment by an ESC Supervisor (a qualified professional who signs under the Joint Professional Practice Guidelines – ESC of the College of Applied Biologists, BC Institute of Agrologists and EGBC; S14 p.1. *Verifier: the earlier list of professions is not in S14 or S15.*), signed and sealed | `ans.work == new` OR `ans.excavation` (high-risk work: deep excavation, full-site clearing, slopes, blasting) | BP-SFD, BP-CH, BP-MF, BP-COM, DEMO, BP-SFD-ALT (if excavation) | application | S01 p.2 §4; S14 p.1–3; S15 p.1 | high (new); medium (alteration) | Confirms the prototype. The ESC plan must cover the 12 ESC elements, staging, inspection frequency, NTU sampling, pond sizing and restoration (S15). The S15 text layer is garbled; see Q-LD-3. Field reviews: biweekly June–Sep, weekly Oct–May, and within 24 h of rain over 25 mm (S14 p.2). The "high-risk" list comes from the ESC web page snippet (W-7). | **CORRECTED** |
| BP-SFD-022 | Traffic Management Plan application: form, 8.5×11 parking map, 8.5×11 truck route map, recycling and garbage schedule | `ans.work == new && ans.building_type in {sfd, duplex, coach_house?}` OR `ans.construction_value > 500000` | BP-SFD, BP-SFD-ALT, BP-MF, BP-COM | application | S01 p.2 §4 ("all new houses and major construction projects over $500,000"); S16 p.1–2; S05 s.2.1 "Major Construction Project" | high | **Adds to the prototype**, which checks only value > $500k. Every new house needs a TMP regardless of value. Whether a coach house counts as a "new house" is unclear (Q-LD-2). S16 still cites "Building Bylaw No. 4400" (stale). | **CONFIRMED** |
| BP-SFD-023 | Driveway plan and profile drawings with all dimensions and elevations | `ans.driveway_change` OR `ans.work == new` (inferred) | BP-SFD, BP-SFD-ALT, BP-CH | application | S01 p.2 §4 | medium | S01 lists it without a condition. For new houses it is inferred, because the site plan must show the proposed driveway. Driveway crossing permit fee is in S06 PDF p.83. | **CONFIRMED** |
| BP-SFD-024 | Boulevard plans: landscape and grading plans for any work on DWV rights of way or the adjacent boulevard | `ans.work_on_district_land` | BP-SFD, BP-SFD-ALT, BP-MF, BP-COM | application | S01 p.2 §4; S05 s.11.3(e) | high | Confirms the prototype's q_district. Boulevard design review fee $565 (S06 PDF p.12). | **CONFIRMED** |
| BP-SFD-025 | Site Servicing Plan (see the District "Site Servicing Brochure") | `ans.work == new` (all new construction) | BP-SFD, BP-CH, BP-MF, BP-COM | application | S01 p.2 §4 | high | Not in the prototype. The brochure was not found (W-8). | **CONFIRMED** |
| BP-SFD-026 | Site Landscaping Plan with Commitment Letter | `ans.work == new && ans.building_type in {sfd}` ("new SFD only") | BP-SFD | application | S01 p.2 §4 | high | Not in the prototype. Whether a new duplex needs it is unclear (Q-SFD-3). | **CONFIRMED** |
| BP-SFD-027 | Landscape cost estimate from a BCLSA or licensed landscape contractor, plus Landscape Security $ equal to the estimate for soft landscaping | same as BP-SFD-026 | BP-SFD | application (estimate); before issuance (security, inferred) | S01 p.1 ("Landscape Security $ ... Soft landscaping for new dwellings (as per estimate supplied)"), p.2 §4 | medium | The fees bylaw gives no amount or formula; it is the estimate. When the security is collected is not stated. | **CONFIRMED** |
| BP-SFD-028 | Grinder pump on site? (yes/no) | always on this form | BP-SFD, BP-SFD-ALT, DEMO | application | S01 p.1; S02 p.1 | high (question); low (consequence) | The consequence is not documented (Q-SFD-4). | **CONFIRMED** |
| BP-SFD-029 | Fire sprinkler system throughout the building (needs a separate SPR permit) | `ans.work == new` and the building is used for habitable accommodation | BP-SFD, BP-CH?, BP-MF, BP-COM | design / SPR permit | S22 s.13.2–13.5 (PDF p.50–51) | high | Every new building of these types in the District must be fully sprinklered. Whether a coach house counts as a "new building classed as single family" is unclear (Q-FIRE-1). The prototype's q_sprinkler should be derived automatically for new buildings. | **CONFIRMED** |
| BP-SFD-030 | Damage deposit: $2,500 or 0.75% of construction value, whichever is greater, maximum $20,000 | new SFD, coach house, or SFD addition, renovation or alteration including pools, carports and garages | BP-SFD, BP-CH, BP-SFD-ALT, BP-POOL | before issuance | S06 PDF p.7 (printed p.5) | high | — | **CONFIRMED** |
| BP-SFD-031 | Demolition of the existing house within the same BP. Only the applicant may submit the Demolition Material Recycling and Disposal Report. | `ans.demolish_existing` | BP-SFD | final (report) | S01 p.1 ("Demolish Existing Building: Yes/No"); S05 s.16.4(g), 16.5 | medium | When demolition is part of a BP, S02's separate-demo document list may not all apply (S02 heading "Required for demolition permits issued separately"). The demolition Housing Form (DEMO-003) is still needed for an SFD or duplex. The $25,000 deposit applies only "without a building permit" (S06 PDF p.7). | **CONFIRMED** |
| BP-SFD-032 | Wildfire DPA, foreshore DPA, creek-on-site and within-15 m-of-top-of-bank questions on the form. *Verifier: S01 has no heritage question; the Heritage Register question is only on the demolition form (S02 p.1).* | always (form asks) | BP-SFD, BP-SFD-ALT, BP-CH | application | S01 p.1 | high | Pre-fill foreshore DPA and wildfire DPA from GIS. Creek on site and within 15 m of top of bank must be asked (§PRE). | **CORRECTED** |
| BP-SFD-033 | Certificate of Occupancy before occupying a new building | new building | BP-SFD, BP-CH, BP-MF, BP-COM | before occupancy | S05 s.7.2 | high | — | **CONFIRMED** |
| BP-SFD-034 | Before occupancy: a list of all contractors and subcontractors | permit issued | ALL-BP | before occupancy | S05 s.7.7(f) | high | — | **CONFIRMED** |
| BP-SFD-035 | Schedules C-A / C-B before final inspection (Part 9, where letters of assurance were required) | any Schedule B was submitted | Part 9 BP | before final | S05 s.9.1(b) | high | — | **CONFIRMED** |

## 3. Addition / alteration / renovation to SFD or duplex (BP-SFD-ALT)

All §1 rows apply. The §2 rows apply where their triggers say so.

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-ALT-001 | Same application form (S01) with the scope selected: Interior only / Exterior only / Interior + Exterior | `ans.work in {addition, alteration_*}` | BP-SFD-ALT | application | S01 p.1 | high | — | **CONFIRMED** |
| BP-ALT-002 | Survey plan may be waived by the inspector in whole or in part "where conditions warrant". For a Part 9 building the site plan may be waived for any repair or alteration of an existing building, or where an item is inapplicable (s.11.4(e)). *Verifier: the "adds no floor area" limit is in s.11.2(f), which is Part 3 only.* | Survey: inspector discretion, any scope. Site plan: `ans.work in {alteration_interior, alteration_exterior, alteration_both, repair}` or an item is inapplicable | BP-SFD-ALT | application | S05 s.11.4(d),(e) (PDF p.34) | high | S01 lists no waiver. The form should still request the survey and site plan, with a note that staff may waive them (Q-SFD-1). | **CORRECTED** |
| BP-ALT-003 | Hazmat survey before issuance; clearance letter before the first inspection if asbestos or lead is found | `builtPre1990` | BP-SFD-ALT | before issuance | S11; S01 p.1–2 | high | See BP-ALL-019. | **CONFIRMED** |
| BP-ALT-004 | Registered Professional for alterations to structural components where the BCBC requires letters of assurance | `ans.structural_change` | BP-SFD-ALT | application | S05 s.9.3(c) | high | — | **CONFIRMED** |
| BP-ALT-005 | Foundation and excavation Registered Professional for additions over 55 m². *Verifier: the geotechnical RP in s.9.3(e) is for new Part 9 buildings only; for additions it arises only via s.9.3(f) (excavation steeper than 1:1), s.9.3(j) (hazardous parcel) or s.11.4(l) (inspector).* | `ans.addition_area_m2 > 55` | BP-SFD-ALT | application | S05 s.9.3(a) | high | See BP-SFD-008. | **CORRECTED** |
| BP-ALT-006 | Building Envelope Registered Professional for additions or alterations over 46 m², or a non-prescriptive envelope | `ans.addition_area_m2 > 46` OR (alteration area > 46 m²) OR `ans.envelope_nonprescriptive` | BP-SFD-ALT | application | S05 s.9.3(i) | high | "46 m² or less" is exempt. The bylaw does not say how the area of an alteration is measured (Q-SFD-5). | **CONFIRMED** |
| BP-ALT-007 | Step Code documents for additions? | unknown | BP-SFD-ALT | – | S10 applies to "all new Part 9 Buildings" | low | No District source covers additions; see Q-SFD-6. | **NEEDS-STAFF** |
| BP-ALT-008 | Traffic Management Plan | `ans.construction_value > 500000` | BP-SFD-ALT | application | S16 p.1 ("all new homes or alterations having a value exceeding $500,000") | high | Confirms the prototype. | **CONFIRMED** |
| BP-ALT-009 | Design modification while a permit is active with no increase in value: fee at the plan-review hourly rate | revision after issuance | ALL-BP | after issuance | S05 s.11.9; S06 PDF p.7 (plan revisions) | high | — | **CONFIRMED** |

## 4. Coach house / detached secondary suite (BP-CH)

All §1 and §2 rows apply. This uses the same S01 form, with Building Type set to "Detached Secondary Suite (Coach House)".

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-CH-001 | Housing Form | always | BP-CH | application | S01 p.2 §1 | high | — | **CONFIRMED** |
| BP-CH-002 | Form and character Development Permit under OCP BF-B 3.1 (delegated to the Director) | `ans.storeys == 1 && ans.has_basement` OR `ans.storeys == 2` OR `ans.variance != none` | BP-CH | before BP application | W-9 (coach house page snippet); S19 s.19.8 (PDF p.15; delegated to the Director if it complies with BF-B3.1); S18 p.1; S06 PDF p.14 (fee) | medium | **Contradicts the prototype**, which requires a coach house DP whenever q_coach is set. Per the snippet, a single-storey coach house without basement and without variances needs no DP. The OCP BF-B3.1 exemption text was not available (W-10). | **NEEDS-STAFF** |
| BP-CH-003 | Zoning limits to validate. Not on a lot with a duplex. At most one per lot. GFA ≤ 148.6 m² including some accessory areas and ≤ 20.5 m² vehicle storage. Maximum 2 storeys plus basement. Height ≤ 4.57 m (1 storey) or ≤ 6.40 m (2 storeys). | `ans.building_type == coach_house` | BP-CH | form validation | S27 p.2 (Zoning Bylaw s.130.051 excerpt) | high | The excerpt is reproduced in a 2025 licensing form, not the consolidated Zoning Bylaw (W-11). The coach house page snippet says detached suites are allowed in most RS zones except RS6, and in RD1 and RD2; that conflicts with "not on a lot with a duplex" (Q-CH-1). | **CONFIRMED** |
| BP-CH-004 | Energy: Step 5, or Step 3 + EL-3 | new | BP-CH | design | S05 s.26.2 | high | — | **CONFIRMED** |
| BP-CH-005 | Business licence for the detached secondary suite. It needs the building permit number. Owner must live on site or appoint a property manager. | the suite will be rented or occupied | BP-CH (post-permit) | after the BP, before occupancy or licensing | S27 p.1; S26 p.2 (s.130.05(5)) | medium | Licensing, not a building permit requirement. Show in "next steps". | **CONFIRMED** |
| BP-CH-006 | Damage deposit: $2,500 or 0.75%, maximum $20,000 | always | BP-CH | before issuance | S06 PDF p.7 | high | — | **CONFIRMED** |

## 5. Secondary suite (BP-SS)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-SS-001 | Building permit for a suite built in a new or existing dwelling; must comply with BCBC and the Building Bylaw | `ans.work == secondary_suite` | BP-SS | application | S05 s.24.1–24.2 (PDF p.59); S01 p.1 (Other: Secondary Suite) | high | — | **CONFIRMED** |
| BP-SS-002 | Housing Form | always | BP-SS | application | S01 p.2 §1 | high | **Not in the prototype** for suites. | **CONFIRMED** |
| BP-SS-003 | Zoning validation. One suite per principal dwelling. Floor area ≥ 20 m². Separate exterior entrance. No separate water or electric metering. Not allowed with lodgers, a community care facility, or a child care facility of more than 8 children. Detached-abutting variant: ≤ 46.5 m², height ≤ 3.35 m. | always | BP-SS | form validation | S26 p.2 (Zoning Bylaw s.130.05 excerpt) | high | — | **CONFIRMED** |
| BP-SS-004 | Step Code modelling with base loads for 4 adults when the dwelling has a suite | new dwelling with a suite | BP-SFD | application | S10 p.1 | high | — | **CONFIRMED** |
| BP-SS-005 | Electrical load calculation includes the suite at 65% | electrical service sizing | EL | EL application | S08 p.1 | medium | The load form is required for EV chargers (S07). For suites it is inferred, since the form has a suite section. | **CONFIRMED** |
| BP-SS-006 | Business licence (secondary suite), referencing the BP number | after the BP | BP-SS | after issuance | S26 p.1 | medium | Licensing. | **CONFIRMED** |
| BP-SS-007 | Hazmat survey (renovation in a pre-1990 house) | `builtPre1990` | BP-SS | before issuance | S11 | high | — | **CONFIRMED** |

## 6. Accessory buildings, garages, carports, decks (BP-ACC)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-ACC-001 | No permit needed for an accessory building under 10 m² that creates no hazard, or for trellises, arbours and landscaping | `ans.building_type == accessory && floor_area_m2 < 10` | BP-ACC | – | S05 s.4.3(b),(c) (PDF p.9) | high | The form should exit early with an explanation. | **CONFIRMED** |
| BP-ACC-002 | No RP foundation design required for garages, carports, sheds and similar structures | `ans.work in {garage_carport, accessory_structure}` | BP-ACC | – | S05 s.9.3(a), s.11.4(k) | high | — | **CONFIRMED** |
| BP-ACC-003 | Survey must show trees to be cut for an accessory building outside the permitted envelope. The Director may require the building to move to save trees. | `ans.protected_trees_to_cut` | BP-ACC | application | S01 p.2 §3(a); S20 s.6.3.5, s.6.5 | high | — | **CONFIRMED** |
| BP-ACC-004 | Damage deposit. Accessory buildings, sheds and minor permits: $500 or 0.75%, maximum $2,500. Garages and carports (as SFD alteration): $2,500 or 0.75%, maximum $20,000. | always | BP-ACC | before issuance | S06 PDF p.7–8 | high | Which tier applies to a detached garage is not clear (Q-FEE-4). | **CONFIRMED** |
| BP-ACC-005 | Schedules must name the accessory building where geotechnical or structural RPs are involved | RP engaged | BP-ACC | application | S01 p.2 §2 note | high | — | **CONFIRMED** |

## 7. Retaining walls (BP-RW)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-RW-001 | A building permit is required to build or structurally repair a retaining wall | wall retains more than 1.2 m (the bylaw definition of "Retaining Wall") | BP-RW | application | S05 s.2.1 "Retaining Wall" (PDF p.7), s.4.3(d), s.19.1 (PDF p.57) | high | Exempt: a wall under 1.2 m, or a series of walls under 1.2 m spaced more than 2H:1V. | **CONFIRMED** |
| BP-RW-002 | Registered Professional design with Schedules A/B/C-A/C-B | exposed height > 1.2 m, OR slope steeper than 2H:1V, OR two or more parallel walls closer than 2H:1V | BP-RW | application | S05 s.9.3(g) (PDF p.24) | high | — | **CONFIRMED** |
| BP-RW-003 | Site plan showing walls and planters with setbacks to property lines, distance from adjacent walls, and top and bottom elevations | always | BP-RW (and any BP with walls) | application | S01 p.2 §3(b); S17 p.2 | high | — | **CONFIRMED** |
| BP-RW-004 | Fill slopes may not exceed 1V:2H unless restrained by a permitted wall or certified by a geotechnical P.Eng | fill placed | BP-RW, any | design | S05 s.19.2 | high | — | **CONFIRMED** |
| BP-RW-005 | Damage deposit | ? | BP-RW | before issuance | S06 PDF p.7–8 | low | No specific retaining-wall tier. Probably the "accessory buildings, sheds and similar minor permits" tier or the SFD alteration tier (Q-FEE-4). | **NEEDS-STAFF** |

## 8. Swimming pools, hot tubs (BP-POOL)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-POOL-001 | Pool Permit (DWV form) to build or structurally repair a pool, spa or hot tub deeper than 0.6 m | `ans.work in {pool_new, pool_repair}` | BP-POOL | application | S05 s.2.1 "Swimming Pool", s.21.1 (PDF p.58); S01 p.1 (Pool/Hot Tub: New / Decommission / Repair) | high | No separate pool form was found. S01 is used. | **CONFIRMED** |
| BP-POOL-002 | Written opinion of a Registered Professional that the pool design will not leak or fail | always for a pool permit | BP-POOL | application | S05 s.21.6 | high | Not in the prototype. | **CONFIRMED** |
| BP-POOL-003 | Fence of at least 1.2 m with no footholds and openings no larger than 100 mm; self-closing, self-latching gate with the latch on the pool side. A spa or hot tub may use a locking cover instead. | always | BP-POOL | design / final | S05 s.21.2–21.5 | high | Design condition. | **CONFIRMED** |
| BP-POOL-004 | Pool drains connected to the sanitary sewer; plumbing permit for pool supply and drainage | always | BP-POOL, MECH | MECH application | S05 s.14.8; S06 PDF p.9 (Pool/Spa/Hot Tub plumbing $150) | high | — | **CONFIRMED** |
| BP-POOL-005 | Geotechnical and structural Schedules naming the swimming pool | RP engaged | BP-POOL | application | S01 p.2 §2 | high | — | **CONFIRMED** |
| BP-POOL-006 | Vancouver Coastal Health approval (pools and hot tubs) | public or commercial pool (Part 3 / complex building) | BP-COM, BP-MF | before final | S09 p.2 Tab 7 | high | Not needed for private residential pools (inferred from S09's scope: complex buildings only). | **CONFIRMED** |
| BP-POOL-007 | Damage deposit (SFD tier including pools) | always | BP-POOL | before issuance | S06 PDF p.7 | high | — | **CONFIRMED** |
| BP-POOL-008 | Pool decommissioning | `ans.work == pool_decommission` | BP-POOL | application | S01 p.1 | low | The form offers this option, but no document lists what to submit (Q-POOL-1). | **NEEDS-STAFF** |

## 9. Solar (BP-SOLAR)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-SOL-001 | Building permit for solar panels | `ans.work == solar` | BP-SOLAR | application | S01 p.1 (Other: Solar Panels); S06 PDF p.6 footnote 3 | high | Fee is the **minimum building permit fee** ($150) when solar is the only work. | **CONFIRMED** |
| BP-SOL-002 | Electrical permit for PV | PV | EL | EL application | S05 s.15.1 (PDF p.44); W-12 (Solar bulletin snippet, Nov 2022) | high | S05 s.15.1: no Electrical Work without a District Electrical Permit (verifier re-sourced from the snippet). The bulletin is behind Cloudflare. | **CORRECTED** |
| BP-SOL-003 | Plumbing permit for solar hot water | `ans.solar_hot_water` | MECH | application | S05 s.7.1(g) ("including the installation of solar hot water systems") | high | — | **CONFIRMED** |
| BP-SOL-004 | **[UNSUPPORTED]** Signed and sealed RP drawings; roof and elevation plans showing panel height against zoning; structural drawings for loads and anchoring | `ans.work == solar` | BP-SOLAR | application | W-12 (snippet) | low | Download the bulletin to confirm. | **UNSUPPORTED** (no support in the downloaded sources; do not implement as a rule) |

## 10. Demolition (DEMO)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| DEMO-001 | Demolition Permit Application Form (Feb 2026). Structure type: SFD / retaining wall / garage or carport / multi-family (number of units) / commercial / other. Answer "Separate Demo" yes or no. | `ans.permit == DEMO` OR `ans.demolish_existing` | DEMO | application | S02 p.1 | high | Signed by **all registered owners** (S05 s.16.3(a)). | **CONFIRMED** |
| DEMO-002 | Questions: grinder pump; **on the Municipal Heritage Register**; within 15 m of the top of bank of a creek or watercourse (→ EDP) | always | DEMO | application | S02 p.1 | high | Heritage register status should come from GIS (`parcel.heritage_status == register`). | **CONFIRMED** |
| DEMO-003 | Housing Form – SFD & Duplex Demolition (bedroom counts) | `ans.building_type in {sfd, duplex}` and dwelling units are being demolished | DEMO, BP-SFD (with demolition) | application | S03 p.1 | high | Confirms the prototype in part (demolition → housing form). Multi-family demolition: no form found (Q-HSG-1). | **CONFIRMED** |
| DEMO-004 | Land title search (no more than 30 days old) with all encumbrances | separate demolition | DEMO | application | S02 p.1; S05 s.16.3(b) | high | — | **CONFIRMED** |
| DEMO-005 | Sealed and signed topographical survey by a BCLS within 6 months of application | separate demolition | DEMO | application | S02 p.1; S05 s.16.3(c) | high | The site must be backfilled and levelled to the survey grades after demolition (S05 s.16.4(a)). | **CONFIRMED** |
| DEMO-006 | ESC plans for during and after demolition, with Confirmation of Commitment Letter | separate demolition | DEMO | application | S02 p.1; S14 | high | — | **CONFIRMED** |
| DEMO-007 | Scope of work signed by both the owner and the demolition contractor | separate demolition | DEMO | application | S02 p.1; S05 s.16.3(e) | high | — | **CONFIRMED** |
| DEMO-008 | Full demolition permit fee plus a $25,000 damage deposit | separate demolition | DEMO | application | S02 p.1; S06 PDF p.6–7 | high | Fees are under F-DEMO below. | **CONFIRMED** |
| DEMO-009 | Before the permit: vacancy date; capping and inspection-chamber fees paid; all services capped at the property line in a District-standard chamber and valve | always | DEMO | before issuance | S05 s.16.2 (PDF p.48) | high | The capping fee amounts are in the waterworks and sewer bylaws, which were not retrieved (W-13). | **CONFIRMED** |
| DEMO-010 | No demolition permit for a **Heritage Register** property until a BP and any other approvals for the redevelopment are issued | `parcel.heritage_status == register` | DEMO | before issuance | S05 s.16.7 (PDF p.49) | high | **Refines the prototype's heritage gate.** For Lower Caulfeild HCA, demolition is listed as *exempt* from a HAP (S21 p.2). The two cases are different. | **CONFIRMED** |
| DEMO-011 | Hazmat survey for pre-1990 buildings | `builtPre1990` (inferred) | DEMO | before issuance? | S11 (refers to "demolition, building, or trade permit" for abatement timing; survey section speaks of "renovations"); S05 s.20.3(d) (building moves: hazmat assessment and clearance letter for demolition of pre-1990 on-site construction) | medium | Neither S02 nor S11 explicitly requires a survey with a demolition application. WorkSafeBC requires it in practice, and S05 s.20.3(d) requires it for demolition linked to a building move. The prototype includes demolition; keep it, but flag Q-HAZ-1. | **NEEDS-STAFF** |
| DEMO-012 | Demolition Material Recycling and Disposal Report / declaration that debris was disposed of lawfully (applicant only) | always | DEMO | after demolition | S01 p.1; S02 p.1; S05 s.16.4(f),(g) | high | — | **CONFIRMED** |
| DEMO-013 | After demolition: backfill, level, call for inspection, install ESC, remove debris, sod or seed; control dust | always | DEMO | after demolition | S05 s.16.4, 16.8 | high | Conditions. They may be waived if a BP for a new building has been issued (s.16.5). | **CONFIRMED** |
| DEMO-014 | Environmental DP | `ans.within_15m_top_of_bank` | DEMO | before application | S02 p.1 | high | See PRE-ENV. | **CONFIRMED** |
| DEMO-015 | Demolition permit is valid for 6 months | – | DEMO | – | S05 s.17.10 | high | Information. | **CONFIRMED** |

## 11. Multi-family (BP-MF) and commercial / institutional (BP-COM)

*2026-12-06:* the District's "Building Permit Application Form & Checklist – Commercial & Multi-Family" (S32, January 2024) is now in hand. BP-MFC-001 is its form page; BP-MFC-021 to -041 are its checklist for new buildings and additions (`MFC_NEW_ADD`); its TI and interior-alteration checklist is in §12. Rows BP-MFC-002 to -020 come from the Building Bylaw and other District PDFs; where S32 confirms them, its page is cited. S32 is older than some of those sources and omits several of them: the MF Housing Form (S04, Aug 2024), the Radio Amplification LOI (BP-MFC-009), the Fire Department site plan sheet (BP-MFC-010) and the ESC Supervisor commitment (S14). Those rows still stand on their own sources (Q-MFC-4).

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-MFC-001 | Building Permit Application Form – Commercial & Multi-Family (S32 p.1). Proposed work: Commercial / Multi-Family / Temporary Use Permit / Other; New Construction (demolish existing building? Y/N); Addition; Tenant Improvement; Alteration (interior only? Y/N); Repair; Other. BCBC occupancy class, tick-boxes A1, A2, A3, A4, B1, B2, B3, C, D, E, F1, F2, F3. Pre-1990 hazmat acknowledgement checkbox. Description of work; name of business and type of operation on premises (if applicable); owner(s) or tenant; architect/designer; contractor; project site contact; inspection-notice email; MyDistrict access code (4–6 digits); construction value; applicant role, name, contacts and signature. | `ans.building_type in {multi_family, commercial}` OR `ans.work == tenant_improvement`; institutional and industrial inferred (the form offers only "Other") | BP-MF, BP-COM, BP-TI | application | S32 p.1 | high | *2026-12-06:* replaces the snippet-based row. Every field with required/optional status is in `form-fields.md`. **Unlike S01, S32 asks none of:** variance (BOV/DVP), grinder pump, creek on site, within 15 m of top of bank, foreshore DPA, wildfire DPA, landscape security. Instead it has office-use boxes for Zoning, Heritage and "LUC/DVP/DP/EDP/WDP", so staff determine those. "Temporary Use Permit" as a proposed-work category is unexplained (Q-MFC-2). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-002 | Housing Form – New Multi-Family (units by tenure, structure type and bedrooms), and an undertaking to update it if plans change | `ans.new_dwelling_units > 0 && ans.building_type == multi_family` (also mixed use) | BP-MF | application | S04 p.1 | high | — | **CONFIRMED** |
| BP-MFC-003 | Part 3 package: survey plan by a BCLS; site plan by an RP (s.11.2(f) list); floor plans; cross-sections; elevations; details; **subsurface investigation report**; BCBC Division C 2.2 documents; Schedule A (owner + CRP); Schedules B; drawings by each RP; slopes over 30% shown; all fees and deposits | `ans.code_part == 3` | BP-MF, BP-COM | application | S05 s.11.2(a)–(r) (PDF p.30–33); S32 p.2 §2 | high | *2026-12-06:* the District's own checklist for new MF/commercial buildings and additions (S32 p.2 §2) is itemised in BP-MFC-021 to BP-MFC-041. It asks for 4 sets, at most 24"×36" except the survey, "all drawings correctly addressed". | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-004 | Optional at the inspector's discretion for Part 3: sealed site servicing drawings; site section; traffic management plan; SWMP; landscape and grading plan on District land; **Site Disclosure Statement** (Environmental Management Act); other information | complexity or siting warrants (staff) | BP-MF, BP-COM | application | S05 s.11.3 (PDF p.33–34); S32 p.2 §2(d) | high (that they may be required) | Show as "may be requested". The Site Disclosure Statement fee is $100 (S06 PDF p.14). *2026-12-06:* for **new MF/commercial buildings and additions**, S32 p.2 §2(d) lists the TMP, SWMP, landscape and grading plan and civil offsite servicing drawings as standard checklist items (BP-MFC-025 to -029), so for that scope they are expected, not optional. The Site Disclosure Statement and site section are not on S32 and stay "may be requested". | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-005 | Part 9 multi-building projects (two or more buildings with more than 1,000 m² aggregate, or two or more buildings with 4 or more dwelling units): may require sealed structural, electrical, plumbing, mechanical or fire-suppression drawings and extra Schedules A/B | condition met | BP-MF | application | S05 s.11.5 (PDF p.36) | high | — | **CONFIRMED** |
| BP-MFC-006 | Registered Professional required: common egress plus firewalls; a building the inspector deems complex | per s.9.3(b),(d) | BP-MF, BP-COM | application | S05 s.9.3 | high | — | **CONFIRMED** |
| BP-MFC-007 | Proof of professional liability insurance for every RP providing letters of assurance (DWV Declaration of Insurance, "DWV Schedule C") | an RP is involved | BP-MF, BP-COM, BP-TI | application | S05 s.9.2; S12; S32 p.2 §2(c), §3 | high | *2026-12-06:* S32 asks for it per discipline, alongside each Schedule B (BP-MFC-024, BP-TI-010). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-008 | Certified Professional Program option. CP certifies Code compliance, preparation per the CPP Manual and DWV Municipal Insert, and retention; CP proof of insurance; 30-day progress reports | Part 3 or Temporary Building, owner elects CP | BP-MF, BP-COM | application | S05 Part 10 (PDF p.26–29) | high | Fee reduction 5%, maximum $10,000 per building (S06 fn 4). | **CONFIRMED** |
| BP-MFC-009 | Radio Amplification Bylaw: a Letter of Intent (template) with the BP application; no permit or occupancy until the bylaw is satisfied | building NOT exempt under s.4.3. Exempt: ≤ 3 storeys AND ≤ 400 m² total floor space; OR all-wood frame AND no metal cladding AND no Low-E glass AND no below-grade floor AND < 5,000 m² AND < 12 m tall. *Verifier addition:* also exempt is a building that received occupancy before 2021-12-13 (s.4.3.2), so in practice this applies to new buildings only, or one with a written exemption from the Fire Chief or Building Inspector (s.4.3.1) | BP-MF, BP-COM (and any large building) | application (LOI); occupancy (system) | S23 p.1; S24 s.4.1–4.3 (PDF p.5–6); S25 | high | Not in the prototype. A new SFD with a basement is not automatically exempt under 4.3.4(d), but most qualify under 4.3.3 (≤ 3 storeys and ≤ 400 m²). Large houses over 400 m² with a basement would be caught; see Q-FIRE-3. | **CORRECTED** |
| BP-MFC-010 | Fire Department site plan sheet in the code compliance drawing set: truck access route with weight and turning radii; hydrants; FDC locations; travel distances; response point; FACP and annunciator; lock cylinder; FSP box; fire lanes; stair designations; parkade entries | new Part 3 or complex building | BP-MF, BP-COM | application | S23 p.4 | medium | The bulletin applies it to "all new construction". For Part 9 houses it is probably not expected (Q-FIRE-2). | **CONFIRMED** |
| BP-MFC-011 | Fire Department lock box or key cylinder | premises with a fire alarm or sprinkler system, excluding SFDs | BP-MF, BP-COM | before occupancy | S23 p.4; Fire Rescue Bylaw s.9.2 | high | — | **CONFIRMED** |
| BP-MFC-012 | Damage deposit: $5,000 or 0.75%, maximum $20,000 (new or additional MF, commercial, industrial or institutional building). Renovations to existing commercial, industrial or institutional buildings (not TI): $2,500 or 0.75%, maximum $20,000. | per type | BP-MF, BP-COM | before issuance | S06 PDF p.7 | high | — | **CONFIRMED** |
| BP-MFC-013 | Fire & Rescue development review fee of 0.11% of the value of work, minimum $150 | Fire & Rescue involved in plan review, commissioning or occupancy | BP-MF, BP-COM (and others where Fire is involved) | at issuance | S06 PDF p.80 (Schedule F) | high | Confirms Fire routing for MF and commercial, with a fee. | **CONFIRMED** |
| BP-MFC-014 | Final inspection package (Tabs 1–8): directory of principals; Schedules A/B/C-A/C-B for CRP, architectural, structural, mechanical, plumbing, fire suppression, electrical, geotechnical (temporary and permanent); code consultant letters; CRP confirmation of DP conditions; final strata plan; sealed final survey; generator report; fire stopping; fire alarm verification and CAN/ULC-S1001 report; sprinkler test certificates; elevating device certificates; **TSBC gas approval**; TSBC electrical approval; VCH approvals; DWV electrical, plumbing, drainage and sprinkler finals; Planning acceptance; Fire acceptance of the pre-incident plan and Fire Safety Plan; electrical operating permit (> 250 kVA); sign permits | complex (Part 3) buildings | BP-MF, BP-COM | before final / occupancy | S09 p.1–2 | high | Not needed at application. Useful for "what happens later". Contradiction: S09 lists a "Technical Safety BC – Electrical Approval" although DWV issues electrical permits itself (Q-EL-2). | **CONFIRMED** |
| BP-MFC-015 | Fire Safety Plan and Pre-Incident Plan by a professional fire safety planner | building required by the Fire Code to have a Fire Safety Plan (S22 s.7.20–7.22, PDF p.19: assembly or care/detention occupancy, buildings with a fire alarm system, etc.). *Verifier: was "before occupancy", which is a timing, not a trigger.* | BP-MF, BP-COM | before occupancy | S23 p.2; S09 Tab 8 | high | Review fee $175/h (S06 PDF p.79). | **CORRECTED** |
| BP-MFC-016 | Part 3 permit fee reduced 5% (maximum $500) | `ans.code_part == 3` | BP-MF, BP-COM | at issuance | S05 s.9.8 (PDF p.26) | high | Conflicts slightly with S06 fn 4, which makes the reduction conditional on RP certification. Since every Part 3 permit has RP certification, the outcome is the same (Q-FEE-2). | **CONFIRMED** |
| BP-MFC-017 | Planning Department acceptance before the final building inspection | DP site | BP-MF, BP-COM | before final | S09 Tab 8 | high | — | **CONFIRMED** |
| BP-MFC-018 | Tree Bylaw: 20 cm DBH protection on a site being developed with a new residential or commercial building | `ans.work == new` | BP-MF, BP-COM, BP-SFD | design | S20 def. "Protected tree" (b) | high | The prototype has no tree rule tied to new commercial or MF development. | **CONFIRMED** |
| BP-MFC-019 | Strata approval letter | `parcel.is_strata_unit && ans.work in {tenant_improvement, alteration_interior}` (S32 lists it with no condition; limiting it to strata properties is inferred) | BP-TI, BP-MF and BP-COM interior alterations | application | S32 p.2 §3 | medium | *2026-12-06:* **now supported for TI and interior alterations**: it is the first drawing-list item in S32 p.2 §3. The strata condition is inferred, since a non-strata building has no strata corporation (Q-MFC-5). Not listed for new buildings or additions (§2). The heat-pump-retrofit case (EL-012, W-15 snippet) is still unsupported. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-020 | Awning or canopy over public property: engineer's letter of assurance plus an encroachment agreement | awning over a public highway | BP-COM | application | S05 s.23.1–23.4 (PDF p.59) | high | — | **CONFIRMED** |
| BP-MFC-021 | Drawing sets: 4 sets, at most 24"×36" (except the survey); all drawings correctly addressed | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2 | high | A paper-submission rule. For an upload, ask staff what replaces it (Q-MFC-1); a sheet-size limit is the useful part. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-022 | Survey by a land surveyor registered with ABCLS, certified with original seal or stamp within 6 months of the application date | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(a); S05 s.11.2 | high | Same 6-month rule as S01 for SFDs (BP-SFD-002). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-023 | Site plan, minimum 1:100 or 1/8"=1'-0": all dimensions; setbacks perpendicular to property lines, in metres; finished and natural grade elevations at all building corners; elevations of intermediate points wherever the grade slope changes; driveway location, slope and area; all cantilevers and overhangs, including roof overhangs, shown and dimensioned | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(b); S05 s.11.2(f) | high | The bylaw list s.11.2(f) is longer (see BP-SFD-003 notes). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-024 | Drawings sealed by the Registered Professional, a Schedule B and a DWV Declaration of Insurance (Schedule C) for each discipline: Architectural, Structural, Mechanical, Plumbing, Fire Suppression, Electrical, Geotechnical; and Landscaping, for which a **Schedule L** takes the place of the Schedule B (sealed drawings and insurance declaration still apply) | `MFC_NEW_ADD`; one set per engaged discipline (S32 lists all eight) | BP-MF, BP-COM | application | S32 p.2 §2(c); S12; S05 s.9.2 | high | *Verifier:* on S32 p.2, "(Schedule L)" and its tick-box sit in the **Schedule B column** of the Landscaping line; the sealed-drawings and insurance columns have their own Landscaping boxes. S32 does not define Schedule L; label it "Schedule L (Landscaping letter of assurance)" and confirm with staff. The insurance form S12 still cites repealed Bylaw 4400 (Q-GEN-2). | **CORRECTED** (re-verified 2026-12-06) |
| BP-MFC-025 | Landscape and Grading Plan prepared by a Landscape Architect registered with BCSLA | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(d) | high | S05 s.11.3 treats it as discretionary; S32 lists it as standard. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-026 | Stormwater Management Plan prepared by a Professional Engineer registered with EGBC | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(d); S13 | high | S13 (2016) is written for SFD/duplex; no MF-specific guideline was found. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-027 | Erosion and Sediment Control plan prepared by a Professional Engineer registered with EGBC | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(d); S14; S15 | high | S32 does not list the ESC Supervisor's Confirmation of Commitment (S14), which BP-SFD-021 requires for new construction; probably still needed (Q-MFC-4). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-028 | Traffic Management Plan | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(d); S16 | high | S16 sets the general trigger at value > $500k; S32 lists it for every new MF/commercial building and addition. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-029 | Civil offsite service drawings prepared in compliance with MMCD and the DWV Engineering Standard | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(d) | high | The DWV Engineering Standard was not downloaded (J-37). Related: Site Servicing Plan (BP-SFD-025). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-030 | Excavation, shoring and piling drawings prepared by a Professional Engineer registered with EGBC, including legal documents to address underpinning and tower crane erection | `MFC_NEW_ADD` && `ans.excavation`; legal documents when `ans.underpinning` or `ans.tower_crane` | BP-MF, BP-COM | application | S32 p.2 §2(d) | high (drawings); medium (legal-document trigger) | "Legal documents" are not defined; they are probably neighbour agreements for underpinning or crane oversail (inferred, Q-MFC-8). The excavation condition is inferred. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-031 | Flood Hazard Assessment Report prepared by a Qualified Professional | `MFC_NEW_ADD` && `ans.flood_hazard` ("if applicable", undefined) | BP-MF, BP-COM | application | S32 p.2 §2(d) | medium | S05 s.11.2(f) asks for the geodetic floor elevation "where flood mapping applies", which suggests a GIS flood layer could drive this (Q-MFC-8). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-032 | DWV Building Code and Zoning Summary Sheet | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(e); S05 s.11.2(d) | high | DWV form not downloaded (J-33). Satisfies BP-ALL-010 for this scope. Compare BP-TI-009 (Q-MFC-3). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-033 | Code Report | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(e) | high | Author and contents not specified on S32. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-034 | BC Energy Step Code forms (Part 3): DWV Design Intent Letter, DWV Verification Report, Part 3 Energy Design Report | `MFC_NEW_ADD` && `ans.code_part == 3` (Part 3 inferred from "Part 3 Energy Design Report") | BP-MF, BP-COM | application | S32 p.2 §2(e); S05 s.26 | high | DWV templates not downloaded (J-34). Part 9 MF uses the S10 documents (BP-SFD-014). S32 lists them under "new buildings and additions" without separating additions (Q-SFD-6 for additions). *Verifier:* S05 s.26.5 (PDF p.60) says an energy design report "must be available and provided to the Building Inspector at the rough-in framing inspection", later than S32's application listing; collect it at application per S32. Part 3 step levels are S05 s.26.3 (residential) and s.26.4 (business/personal services, mercantile). | **CORRECTED** (re-verified 2026-12-06) |
| BP-MFC-035 | Low Carbon Energy System (LCES) option: a Qualified Engineer must verify in writing that the LCES has (a) a system seasonal average coefficient of performance greater than two; (b) a modelled GHGI of not more than 3 kg CO2e/m²/yr; and (c) any natural-gas-fired peak-demand heating equipment appropriately sized to augment the primary low-carbon system under peak demand conditions (*Verifier: was "sized only to augment"*) | `ans.energy_lces` (applicant uses the LCES option) | BP-MF, BP-COM | application | S32 p.2 §2(e) | high | S32 does not say how the LCES option relates to the EL-3 pathways in S05 s.26 (BP-SFD-016). *Verifier:* S05 s.2.1 (PDF p.6) defines "Low Carbon Energy System" with the same three characteristics, but no operative section of S05 uses the term (s.26 uses EL-3), so the link stays open. | **CORRECTED** (re-verified 2026-12-06) |
| BP-MFC-036 | Geotechnical Report prepared by a Professional Engineer registered with EGBC | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(e); S05 s.11.2 (subsurface investigation report) | high | Matches the "subsurface investigation report" in BP-MFC-003. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-037 | Development Permit Compliance Letter (original seal and signature) from the Architect, confirming the proposal conforms to the DP-approved drawings. Deviations from the DP go in an overall checklist of proposed minor changes, with the changes clouded on the plans and referenced to the checklist. | `MFC_NEW_ADD` && `ans.dp_issued` (a DP applies; PRE-FC) | BP-MF, BP-COM | application | S32 p.2 §2(e) | high | Planning acceptance at final is BP-MFC-017. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-038 | Vancouver Coastal Health construction permit letter and stamped plans (2 sets) | `ans.vch_regulated_use`: food handling, recreational, personal service or daycare facilities | BP-MF, BP-COM, BP-TI | application | S32 p.2 §2(e), §3 | high | VCH 604-904-6199. Related: BP-POOL-006, BP-TI-004 ("North Shore Health"). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-039 | Metro Vancouver grease interceptor compliance letter | `ans.grease_interceptor`: project installs and connects fixtures to a grease interceptor | BP-MF, BP-COM, BP-TI | application | S32 p.2 §2(e), §3 | high | Metro Vancouver 604-432-6200. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-040 | DWV Development Cost Charges Form, plus the Architect's 11"×17" floor plans of each level showing the type of development (as defined by the Regional Transportation DCC Bylaw), m² of floor area for each use, and the number of apartment and townhouse dwelling units | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(e) | high | **DCCs do apply** (partly answers Q-FEE-10). Rates and the DCC form were not downloaded (J-35). Whether a small addition pays DCCs depends on the DCC bylaws. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-MFC-041 | Architect's specifications of wall assemblies and STC ratings not outlined in the BCBC | `MFC_NEW_ADD` | BP-MF, BP-COM | application | S32 p.2 §2(e) | high | STC: sound transmission class. | **CONFIRMED** (re-verified 2026-12-06) |

## 12. Commercial tenant improvement (BP-TI)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-TI-001 | Commercial & MF BP form (S32 p.1, BP-MFC-001) and the §1 common requirements; the TI/interior-alteration checklist is S32 p.2 §3 (BP-TI-007 to -010, BP-MFC-019, -038, -039, BP-ALL-028) | `ans.work == tenant_improvement` | BP-TI | application | S05 s.11.2(a), s.11.4(a); S32 p.1, p.2 §3 | high | *2026-12-06:* the form content is now verified from S32. S32 ends §3 with "This may not be a complete list. Further review of the application, drawings or documents may reveal additional requirements." | **CONFIRMED** (re-verified 2026-12-06) |
| BP-TI-002 | Hazmat survey | `builtPre1990` | BP-TI | before issuance | S11; S32 p.1 ("I understand a hazmat survey is required for renovations in pre-1990 buildings and I will submit this before permit issuance") | high | Confirms the prototype. *2026-12-06:* the S32 p.1 wording is now verified. The TI checklist (S32 p.2 §3) lists the Confirmation of Commitment Letter (BP-ALL-028) rather than the survey; see Q-HAZ-3. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-TI-003 | Damage deposit: $500 or 0.75%, maximum $1,000 | always | BP-TI | before issuance | S06 PDF p.8 | high | — | **CONFIRMED** |
| BP-TI-004 | Separate plumbing, sprinkler and electrical permits for trade work; inspection sequence; Schedules C-A and C-B from all consultants before final; North Shore Health approval if applicable | trade work in the TI | BP-TI, EL, MECH, SPR | before final | S28 p.1 | medium | S28 is from 2017; it is still linked on the forms page per a search snippet. | **CONFIRMED** |
| BP-TI-005 | Business licence issued only after the TI is approved as complete | tenant needs a business licence | BP-TI | after final | S28 p.1 (last line) | medium | — | **CONFIRMED** |
| BP-TI-006 | Change of use or occupancy requires a permit | `ans.change_of_use` | BP-TI, BP-COM | application | S05 s.7.1(n) | high | Occupant load confirmation fee $225 (S06 PDF p.7). | **CONFIRMED** |
| BP-TI-007 | Drawings, minimum scale 1:50 or 1/4"=1'-0", fully dimensioned, including: site plan with north arrow, building and streets; new and deleted walls clearly identified; new wall assembly details; location of exits and paths of travel; location of emergency lighting and exit signage; enough construction details and sections to allow a building code review | `MFC_TI` | BP-TI, BP-MF, BP-COM | application | S32 p.2 §3 | high | — | **CONFIRMED** (re-verified 2026-12-06) |
| BP-TI-008 | Registered architect: sealed and signed drawings plus letters of assurance | `MFC_TI` AND (`ans.code_part == 3` OR Part 9 with common egress systems and firewalls (BCBC 2018 Subsection 2.2.7) OR an architect is required under the Architects Act, AIBC Bulletin 31) | BP-TI, BP-MF, BP-COM | application | S32 p.2 §3 | high | S32 says such work "may require" an architect under these guidelines. It cites BCBC 2018, which is stale. Consistent with S05 s.9.3(b),(d) (BP-MFC-006). The form can ask the Part 9 common-egress question; Architects Act applicability stays with the applicant. | **CONFIRMED** (re-verified 2026-12-06) |
| BP-TI-009 | DWV Building Code Classification Summary Sheet | `MFC_TI` | BP-TI, BP-MF, BP-COM | application | S32 p.2 §3 | high | Not downloaded (J-33). May be the same form as the "Building Code and Zoning Summary Sheet" in BP-MFC-032 (Q-MFC-3). | **CONFIRMED** (re-verified 2026-12-06) |
| BP-TI-010 | Registered Professional drawings sealed and signed, Schedule B Letters of Assurance, and DWV Declaration of Insurance Coverage (Schedule C) for each consultant or discipline | `MFC_TI` AND an RP is engaged (BP-TI-008) | BP-TI, BP-MF, BP-COM | application | S32 p.2 §3; S12 | high | — | **CONFIRMED** (re-verified 2026-12-06) |

## 13. Other building permit types (moves, temporary buildings, fireplaces, transfers)

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| BP-OTH-001 | Building move: RP certification that the building and foundation will substantially comply with current BCBC; services disconnected; taxes and utilities paid; Municipal Engineer safe-route approval; **pre-1990 hazmat assessment and clearance letter** for demolition of on-site construction; fees and securities. An environmental or health report may be required for manufactured or mobile homes. | `ans.work == building_move` | BP-MOVE | before issuance | S05 s.20.1–20.3 (PDF p.57–58) | high | — | **CONFIRMED** |
| BP-OTH-002 | Temporary building: location and height plans; construction details; statement of use and duration; parking and loading; explanation of why it is temporary; DP if required; **security of 10% of its value**; engineer, architect or designer compliance report; fee (non-refundable) | `ans.work == temporary_building` | BP-TEMP | application | S05 s.11.13–11.15 (PDF p.38–39) | high | — | **CONFIRMED** |
| BP-OTH-003 | Permit required for a masonry fireplace, wood-burning appliance or chimney; heating and ventilation systems; fire alarm systems; commercial kitchen exhaust and suppression; spray booths and dust collection; **fuel-fired appliances**; lawn-sprinkler backflow preventers | the matching scope | BP / MECH | application | S05 s.7.1(e)–(m) (PDF p.18–19) | high (permit needed); low (which permit) | Which DWV permit covers each item is not stated. Fuel-fired appliances overlap with TSBC gas permits (Q-GAS-1). | **CONFIRMED** |
| BP-OTH-004 | Permit transfer on a change of owner: transfer form; new title search; RP continuation letters; new Schedules and insurance; plan-ownership confirmation from the original owner and designer, including TMP and SWMP; HPA documents; replacement deposits; fee | ownership changes before final | ALL-BP | on transfer | S05 s.17.13–17.18 (PDF p.51–53) | high | Out of scope for a new application, but relevant to the "applicant is not owner" flow. | **CONFIRMED** |
| BP-OTH-005 | Finishing permit after a permit expires: application, materials, fee based on the remaining value, all inactive-site fees paid, deposits topped up | expired permit with work started | ALL-BP | – | S05 s.17.26–17.29 | high | Out of scope. | **CONFIRMED** |
| BP-OTH-006 | Permit extension: 6 months. Free once for a Major Construction Project (over $500k) progressing well; otherwise a fee (25% of the permit fee, minimum $500; 50% from the 3rd extension for SFDs) | request | ALL-BP | – | S05 s.17.11; S06 PDF p.7 | high | — | **CONFIRMED** |
| BP-OTH-007 | Site survey by a BCLS may be required at any stage, e.g. before and after foundation pour, to confirm siting and elevation | inspector requires it in writing | ALL-BP | during construction | S05 s.11.6 | high | — | **CONFIRMED** |

## 14. Electrical permits (EL). **The District issues them.**

The District is the local electrical authority. The Manager of Permits and Inspections is the Local Safety Manager and the Electrical Inspector is the Local Safety Officer under the Safety Standards Act (S05 s.15.6, PDF p.47). No electrical work may start without a District electrical permit (S05 s.15.1).

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| EL-001 | Electrical Permit Application Form: address, owner, description, SF or MF, contractor details, EC licence number, FSR name, registration number and class, MyDistrict access code (4–6 digits), service type (main or temp, overhead or underground), low voltage | `ans.permit == EL` | EL | application | S07 p.1; S05 s.15.2(a) | high | The form is dated June 2019. It is still the linked form. | **CONFIRMED** |
| EL-002 | Contractor's valid **DWV business licence** before the permit can be issued | not a homeowner permit | EL | before issuance | S07 p.1; S05 s.15.2(c) | high | — | **CONFIRMED** |
| EL-003 | Electrical contractor authorization and declaration of compliance (DWV form) | always | EL | application | S05 s.15.2(d) (PDF p.47) | medium | The form was not found. The electrical page snippet says every inspection request needs a completed declaration form (W-16). | **CONFIRMED** |
| EL-004 | Site plan showing equipment location | `ans.heat_pump_generator_ac_ev` | EL | application | S07 p.1 | high | — | **CONFIRMED** |
| EL-005 | Load Calculation Form (CEC 8-200) | `ans.ev_charger` | EL | application | S07 p.1; S08 p.1 | high | — | **CONFIRMED** |
| EL-006 | Accurate value of electrical work including materials, fixtures and labour. Default is **4% of the BP construction value**; low voltage is 0.25–0.50%. If the value is only an estimate, it must be upgraded to the full job value before final. | always | EL | application | S07 p.1; S06 PDF p.8 fn 1 | high | A different value is allowed only with a declaration or sworn statement notarized by a BC Notary (S06 fn 1(d)). | **CONFIRMED** |
| EL-007 | Homeowner permit: Electrical Safety Regulation s.17 conditions plus inspector approval on the form | `ans.homeowner_doing_own_work` and own home | EL | application | S05 s.15.4; S07 p.1 | high | Provincial rule referenced. | **CONFIRMED** |
| EL-008 | Contact BC Hydro for service location and feed before installing service equipment, and notify the District | new or relocated service | EL | before work | S07 p.1 | high | — | **CONFIRMED** |
| EL-009 | Permit only for qualified persons under the Safety Standards Act | always | EL | application | S05 s.15.3 | high | — | **CONFIRMED** |
| EL-010 | Annual operating permit for services over 250 kVA | commercial or MF service > 250 kVA | EL | before occupancy | S09 Tab 8; S06 PDF p.8 | high | — | **CONFIRMED** |
| EL-011 | Hazmat survey | `builtPre1990` and renovation work | EL | before issuance | S11 ("demolition, building, or trade permit") | medium | S11 refers to trade permits only for the timing of abatement; the survey requirement itself says "renovations" (Q-HAZ-2). | **NEEDS-STAFF** |
| EL-012 | **[UNSUPPORTED]** Strata approval and a site plan for a heat pump retrofit in a multi-family building | `parcel.is_strata_unit && ans.heat_pump_generator_ac_ev` | EL | application | W-15 (snippet) | low | — | **UNSUPPORTED** (no support in the downloaded sources; do not implement as a rule) |
| EL-013 | Development Permit exemption review fee is waived for heat pumps, which suggests a DP exemption is still processed for heat pumps in a DPA | `ans.is_heat_pump_only && parcel in any DPA` | EL / PRE | before EL | S06 PDF p.11 ("waived where the work is for ... heat pumps") | low | Inferred from the fee waiver (Q-DP-3). | **NEEDS-STAFF** |

## 15. Plumbing, drainage, hot water heating (MECH) and fire sprinklers (SPR). **The District issues both.**

"Mechanical Permits include Plumbing, Fire Sprinkler, Drainage and Hot Water Heating Permits" (S05 s.14.1, PDF p.44).

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| MECH-001 | Mechanical permit application listing **number and type of fixtures**, heating capacity (BTU input) and/or **number of sprinkler heads** | `ans.permit in {MECH, SPR}` | MECH, SPR | application | S05 s.14.2(a) | high | The current form PDF (2019) now returns 404 (Q-MECH-1, W-17). | **CONFIRMED** |
| MECH-002 | Plans for commercial or multi-family installations | `ans.building_type in {multi_family, commercial, institutional}` | MECH, SPR | application | S05 s.14.2(b) | high | — | **CONFIRMED** |
| MECH-003 | Letter of Assurance for Part 3 buildings unless the inspector exempts it | `ans.code_part == 3` | MECH, SPR | application | S05 s.14.2(c) | high | — | **CONFIRMED** |
| MECH-004 | Hot water heating: calculations plus a Certificate of Design; design and installation to current TECA standards | hydronic heating | MECH | application | S05 s.14.2(e) | high | — | **CONFIRMED** |
| MECH-005 | Evidence of trade qualification where provincial law requires it | always | MECH, SPR | application | S05 s.14.2(g) | high | A DWV business licence is likely needed too (the fees bylaw licence categories for Plumbing, Mechanical and Sprinklers; S06 PDF p.27–28). This is inferred (Q-MECH-2). | **CONFIRMED** |
| MECH-006 | Homeowner plumbing permit for their own home, with proof of competency | `ans.homeowner_doing_own_work` | MECH | application | S05 s.14.9 | high | — | **CONFIRMED** |
| MECH-007 | **Drainage permit** for drain tile, foundation dampproofing, building sanitary and storm sewers, and on-site water service lines | new building or new or replaced drainage | MECH (drainage) | application | S05 s.14.10 (PDF p.45) | high | Not in the prototype. Needed for every new house. | **CONFIRMED** |
| MECH-008 | Infiltration system: P.Eng design plus a geotechnical report (neighbour impact; double-ring infiltrometer rate) | `ans.infiltration_system` | MECH | application | S05 s.14.3 | high | — | **CONFIRMED** |
| MECH-009 | All roof and paved areas drain to a storm connection; storm drains discharge to the municipal storm sewer; never connect storm to sanitary; pool drains to sanitary; connect to municipal services where available | always | MECH | design | S05 s.14.4–14.8 | high | Design conditions. | **CONFIRMED** |
| MECH-010 | Lawn sprinkler backflow preventer requires a permit and an inspection | irrigation with a backflow preventer | MECH | application | S05 s.7.1(i), s.14.11(e) | high | — | **CONFIRMED** |
| SPR-001 | Fire sprinkler permit (a mechanical permit) | new building (Fire Rescue Bylaw Part 13), or adding or altering a system | SPR | application | S05 s.14.1, s.7.1(h); S22 s.13.2–13.5 | high | — | **CONFIRMED** |
| SPR-002 | Registered Professional design plus Letter of Assurance for a sprinkler permit involving any of: a new system; adding, relocating or removing **21 or more heads**; flexible sprinkler pipe; supply pipe changes (valves, mains, branch lines); hydraulic calculations; occupancy change to a higher hazard; warehouse storage; compact mobile storage; stacked parking; alternative solutions; or where the inspector requires | any listed condition, e.g. `ans.sprinkler_heads_new_or_relocated >= 21` | SPR | application | S05 s.9.3(k) (PDF p.25), s.14.2(d) | high | Consistent with the old 2019 form's "more than 20 heads" rule (search snippet, W-17). Note that a **new** sprinkler system always needs an RP, including in a new SFD. | **CONFIRMED** |
| SPR-003 | **[UNSUPPORTED]** Sprinkler drawings for all sprinkler permits | always | SPR | application | W-17 (2019 mechanical form snippet) | low | The 2019 form is no longer online (404). | **UNSUPPORTED** (no support in the downloaded sources; do not implement as a rule) |
| SPR-004 | Before construction goes above grade, connect a water supply to the suppression system; install standpipes progressively (BCFC 5.6.1.6) | Part 3 with standpipes | SPR | during construction | S23 p.2 | medium | — | **CONFIRMED** |
| SPR-005 | Sprinkler material and test certificates (above- and below-ground) | Part 3 / complex building | SPR | before final | S09 Tab 6 | high | — | **CONFIRMED** |

## 16. Gas permits. **Not issued by the District; Technical Safety BC issues them.**

| ID | Requirement | Trigger | Applies to | When | Source | Conf. | Notes | Verified |
|---|---|---|---|---|---|---|---|---|
| GAS-001 | Gas permits for West Vancouver come from **Technical Safety BC (TSBC)**, not the District. The form should send gas work to TSBC and not collect a District gas permit. | any gas piping or appliance work | GAS (external) | – | **District evidence:** S09 p.2 Tab 7 lists "Technical Safety BC – Gas Approval" under *Provincial approvals*, while electrical, plumbing, drainage and sprinkler finals are under DWV approvals (Tab 8). S05 defines "Permit" as Building, Plumbing, Drainage, Sprinkler, Hot Water Heating, Pool or Electrical, with **no gas permit** (s.2.1, PDF p.7). S05 s.15.6 designates District safety officers for electrical only. **Provincial evidence (search snippets only; technicalsafetybc.ca is blocked from this environment):** the TSBC jurisdiction page lists "District of West Vancouver (Electrical only)" among local governments that issue their own permits. | high | The TSBC page should be saved as a primary source (Jac list J-18). | **CONFIRMED** |
| GAS-002 | District permit still needed for installing or altering a **fuel-fired appliance**, and for venting or chimneys | fuel-fired appliance work | BP / MECH? | application | S05 s.7.1(e),(m) | low | Unclear which District permit this means, or whether it is meant to overlap with TSBC (Q-GAS-1). | **NEEDS-STAFF** |
| GAS-003 | Gas or electricity disconnected for a hazard: no reconnection or occupancy until a special safety inspection is applied for and paid, permits are obtained, and the work is done | utility disconnected for a hazard | – | – | S05 s.28.1 (PDF p.61–62) | high | Edge case. Out of scope for the form. | **CONFIRMED** |

---

## Prerequisite approvals

These come before the building permit. The BP will not be issued without them (S05 s.11.1(a)). The planning guide says to obtain the DP first, then apply for the BP (S18 p.3 step 9). S01 p.1 says Yes answers "will require" the DP. The general Planning submission requirements are in S17 (May 2026) and S19 Schedule B (PDF p.25–26).

| ID | Approval | Trigger (parcel attributes + answers) | Typical work that triggers it | Exemptions known | Source | Conf. | Fee (S06) | Notes | Verified |
|---|---|---|---|---|---|---|---|---|---|
| PRE-WF | **Wildfire Hazard Development Permit** (OCP NE1; delegated to the Director) | `parcel.wildfire_dpa == true` AND work involves a **new single-family or multi-family dwelling, duplex, or detached secondary suite with habitable space**, or subdivision | new dwelling | Exemptions in OCP Schedule ii NE1 (not obtained, W-10). Bylaw 5375 adds transitional exemptions for work already covered by another DP (S29 p.A-4). | S01 p.1; S19 s.19.13 (PDF p.16); S18 p.1; S30 p.4; W-18 (WHDP page snippet for the "new dwelling" trigger); S06 PDF p.15 | high (DPA → DP for new dwelling); medium (exact scope) | $2,770, "for new development on existing single-family site" | **Contradicts the prototype in part.** The prototype also gates additions. No source found says additions need a WHDP, and the fee is worded for "new development"; see Q-DP-1. **Major uncertainty:** OCP Amendment Bylaw 5375, 2025 proposes extending the Wildfire DPA to *all lands with dwellings in the District*. *Verifier correction:* the 14 Apr 2025 agenda (S29 p.A-4) only *recommends* 2nd and 3rd reading as modified; no source here confirms that those readings passed, or adoption. S30 p.4 says the current DPA covers properties within a 100 m buffer of the forest interface, with guidelines for new developments. If it was adopted, `parcel.wildfire_dpa` would be true almost everywhere. Check that the GIS layer is current (Q-DP-2). DP application requires a Wildfire Hazard Report (S19 Sch. B 12(e)) by a Registered Forest Professional (S20 def. "Qualified Professional" b). | **CORRECTED** |
| PRE-FS | **Foreshore Development Permit** (OCP NE2; delegated) | `parcel.foreshore_dpa == true` AND (new habitable space, OR site work, OR tree work in the Foreshore Protection Area within 15 m of the ocean's natural boundary) | new house or habitable addition; site works such as walls or landscaping; tree pruning or removal | NE2 exemption list not obtained (W-10) | S01 p.1; S19 s.19.20 (PDF p.19); S06 PDF p.15 (three fee categories imply three triggers); S20 s.6.1 (FDP serves as the tree permit); W-19 (foreshore page snippet: new homes follow NE2 I–III) | high (habitable); medium (site and tree work) | $890 site work only; $2,770 with habitable space; $330 tree work (+$120 per extra tree); +$800 if variances; +$1,000 if Council | Broadly confirms the prototype (new, addition, excavation). Habitable space needs a Flood Hazard Assessment Report plus a Flood Hazard and Risk Assurance Statement by a P.Eng (S19 Sch. B 12(f),(g)). | **CONFIRMED** |
| PRE-ENV | **Environmental (Watercourse Protection) Development Permit** (OCP NE13; delegated) | `ans.creek_on_site` OR `ans.within_15m_top_of_bank` (form wording). Staff confirm. Watercourse Protection Area = 15 m from top of bank, or 5 m for non-permanent watercourses (S20 def.) | any building, site or tree work within the protection area | NE13 exemptions not obtained (W-10) | S01 p.1; S02 p.1; S19 Sch. A (PDF p.24) & Sch. C (PDF p.27–29); S06 PDF p.15; S17 p.1 (5 m and 15 m riparian setbacks on survey and site plan) | high | $890 site work or addition < 10% of existing floor area; $330 tree work only; $2,770 otherwise; +$800 variances; +$1,000 Council; plus habitat-loss compensation set by a QEP | Not in GIS, so it must be an applicant question with staff confirmation. Application needs baseline plans at 1:200 with 1 m contours; slopes over 20% and 35%; streamside protection areas per Sch. C; a professional analysis; and an ESC plan (S19 Sch. A). The prototype has no EDP gate; **add one.** | **CONFIRMED** |
| PRE-CREEK | **Creeks Bylaw permission** from the Director of Operations: P.Eng plans, cross-sections, a s.215 Land Title Act covenant and an indemnity (s.6–7) | any structure in, on or abutting a creek bank, bed or channel, or within the **Creek Protection Area (25 ft / 7.62 m of top of bank)**, or moving soil there | creek-side walls, bridges, culverts, works | – | S31 s.1(b) (PDF p.3), s.3–7 (PDF p.4–5), Sch. C (PDF p.14) | medium | Creeks Bylaw Sch. C: $103 or 1% of estimated cost (not in S06) | This is an old bylaw (1982, last amended 2024). How it interacts with the NE13 EDP is unclear (Q-DP-5). | **CORRECTED** |
| PRE-CH | **Coach house (detached secondary suite) form and character DP** (OCP BF-B 3.1; delegated) | `ans.building_type == coach_house` AND (1 storey + basement, OR 2 storeys, OR any variance) | coach house | single storey, no basement, no variance (inferred from the trigger wording) | W-9 (coach house page snippet); S19 s.19.8 (PDF p.15); S18 p.1 | medium | $3,025 Director; $5,640 Council | **Contradicts the prototype**, which requires the DP for every coach house. | **NEEDS-STAFF** |
| PRE-DUP | **Duplex DP** (OCP BF-B11; delegated) | `ans.building_type == duplex && ans.work == new` (inferred) | new duplex | not obtained | S19 s.19.9; S18 p.1; S06 PDF p.14 | low | $4,460 Director; $6,100 Council | The trigger is inferred from the DP-area name. Duplexes may require a site-specific OCP designation (S06: "OCP Amendment to add a site to the Duplex DPA", $5,570). Q-DP-4. | **NEEDS-STAFF** |
| PRE-FC | **Form and character DP**: multi-family, commercial, and neighbourhood areas (BF-B4, B5, B7–B10, B12–B14, B17, BF-B3.2, BF-B3.3, BF-C3, C5, C6, C8–C10, Horseshoe Bay, Cypress Village, etc.) | `ans.form_character_dpa` (not in GIS) AND `ans.building_type in {multi_family, commercial, ...}` AND work not exempt | new MF or commercial; exterior alterations | per area guidelines (not obtained) | S05 s.11.1(a); S19 s.19.2 delegation table (PDF p.14), s.19.16 (PDF p.18); S06 PDF p.11 | medium | $8,815 (≤ 3 units or commercial only); $14,095 (4–20 units); $23,215 (21+); $3,845 for renovation or addition < 20% of floor area (maximum 100 m²) or a minor amendment; DP exemption review $705 | Ask the applicant; staff confirm. `parcel.ocp_designation` may be enough to identify the DPA once Schedule ii is available. | **CORRECTED** |
| PRE-HER-REG | **Heritage Register property**: the demolition permit is held until the BP and redevelopment approvals are issued; Heritage Alteration Permit or HRA if designated or protected | `parcel.heritage_status == register` (or designated) | demolition; alteration | – | S05 s.16.7; S06 PDF p.16 (HAP $1,280 Director, $4,690 Council; HRA $5,570) | medium | see left | The register status itself only delays demolition (S05). A HAP applies to *designated* or HCA properties, not register-only ones (inferred from the Local Government Act structure, so low). Q-HER-1. | **CONFIRMED** |
| PRE-HER-LC | **Lower Caulfeild Heritage Alteration Permit** (OCP HE6). Starts with a Preliminary Development Proposal. | `parcel.heritage_status == lower_caulfeild_hca` AND (subdivision or lot-line change; new building or structure; alteration or addition; alteration of landforms, site features or grade) | most exterior work | exempt: interior work not changing appearance or floor area; **demolition**; tree cutting or fences needing no municipal approval (except in yards abutting a road); renovation or addition < 10% of floor area that meets HE6 and zoning with no other site alteration. Staff confirm; exemption fee $705. | S21 p.1–2; S19 s.19.24 (Director may issue unless it involves a new dwelling) | high | $1,280 Director; $4,690 Council; HAP exemption $705 | The prototype's heritage gate (demolition, addition or alteration) is wrong for Lower Caulfeild demolition (exempt) and too narrow, because it misses new structures and grade changes. | **CONFIRMED** |
| PRE-DVP | **Development Variance Permit** (Council) or **minor DVP** (Director: siting, size, dimensions or parking on single-family sites) | `ans.variance == dvp` | any | – | S19 s.19.21 (PDF p.19); S01 p.1; S06 PDF p.16 | high | $5,640 DVP; $2,255 minor | — | **CONFIRMED** |
| PRE-BOV | **Board of Variance** order (hardship) | `ans.variance == bov` | SFD variances | – | S01 p.1; W-4 (snippet: BP application plus the inspector's variance letter come first) | medium | $880 (refund $440 if it does not proceed to hearing) | Order of steps: apply for the BP, get the inspector's letter, then go to BOV. | **CONFIRMED** |
| PRE-TREE | **Tree cutting permit** (Tree Bylaw) | see BP-ALL-024 | – | – | S20 | high | $330 + $120 per additional tree | Satisfied by an EDP or FDP inside a WPA or FPA (S20 s.6.1). | **CONFIRMED** |
| PRE-SOIL | **Soil removal or deposit, blasting, rock-breaking permits** (Soil Removal, Deposit, Blasting and Rock Breaking Bylaw 5130, 2021) | significant soil movement, blasting or rock breaking | – | – | S06 PDF p.13–14 (fees); S05 s.17.7 (permits conditional on that bylaw) | medium (that they exist); low (thresholds) | $1,125 soil; $1,125 blasting; $565 rock-breaking; $10,000 damage deposit | Bylaw 5130 not retrieved (W-20). | **CONFIRMED** |
| PRE-UL | Upper Lands / Cypress Village DPs (UL8, UL9, CV1–4), steep-slope subdivision (NE6) | relevant OCP designation | subdivision; Upper Lands | – | S19 s.19.10 (NE6), s.19.14–19.15 (UL8, UL9), s.19.23 (CV1–4) | high | various | Mostly out of scope for single-lot BPs. | **CORRECTED** |
| PRE-NEST | Nesting-site buffer | `parcel.nesting_buffer` | tree cutting near nests | – | S20 s.6.7; def. "Protected tree" (h),(i) | high | – | No DP found. This only affects the timing of tree permits. Federal and provincial wildlife permits may be needed (S20 s.6.3.7). | **CONFIRMED** |

---

## Fees

All amounts come from Fees and Charges Bylaw No. 5383, 2025, Schedule A (S06), consolidated to Amendment Bylaw 5467, 2026 (effective July 6, 2026). They are "2026 fees". The bylaw is a consolidation "for convenience only" and is not a legal document (S06 p.1). Display every estimate as **"Estimate only, based on Fees and Charges Bylaw 5383 (2026 schedule); final fees set by District staff."**

Notation: `ceilK(x) = ceil(max(0, x) / 1000)`, which counts each $1,000 "or part thereof". `ceilH(x) = ceil(max(0, x) / 100)`. V is the construction value (S05 s.2.1: the greater of the declared value and the District's calculated value).

### Building permit (S06 PDF p.6, printed p.4)

| ID | Item | Formula | Notes | Verified |
|---|---|---|---|---|
| F-BP-1 | Building permit fee F(V) | V ≤ 5,000.99 → **$150**. 5,001 ≤ V ≤ 250,000.99 → **150 + 14.70 × ceilK(V − 5,001)**. 250,001 ≤ V ≤ 500,000.99 → **3,751.50 + 14.00 × ceilK(V − 250,001)**. 500,001 ≤ V ≤ 750,000.99 → **7,251.50 + 12.75 × ceilK(V − 500,001)**. V ≥ 750,001 → **10,439 + 11.60 × ceilK(V − 750,001)** | Tier bases are continuous (verified: 150 + 14.70×245 = 3,751.50, and so on). There is a tiny $5,000.99–$5,001.00 gap; treat V in (5,000.99, 5,001) as $150. | **CONFIRMED** |
| F-BP-2 | Application fee (non-refundable, collected at application) | **max(150, 0.5 × F(V))** | "All types". Whether it is credited against the permit fee at issuance is **not stated** (Q-FEE-1). The estimate should show it separately and label it "credited? unconfirmed". | **CONFIRMED** |
| F-BP-R1 | Solar-only permit | F = $150 (minimum fee) | fn 3 | **CONFIRMED** |
| F-BP-R2 | Water-penetration repairs to a multi-family residential building | "Permit Fee ... reduced to 10%" | fn 2. Read as F × 0.10 (Q-FEE-3). | **CONFIRMED** |
| F-BP-R3 | Registered Professional certifies Code compliance | Part 3: −5%, maximum $500. Certified Professional: −5%, maximum $10,000 per building. Other than Part 3: −5%, maximum $250 | fn 4, 5 (Amendment 5457). S05 s.9.8 gives the Part 3 reduction without the RP condition. | **CONFIRMED** |
| F-BP-R4 | Passive House certifier design-stage letter | −10% (instead of R3) | fn 6 | **CONFIRMED** |
| F-BP-P1 | Work started before the permit | F × 2, maximum $10,000 | fn 7. Whether $10,000 caps the total or the surcharge is ambiguous (Q-FEE-5). Not for estimates. | **CONFIRMED** |
| F-LD-1 | Land development review fees, **collected at BP application, non-refundable** (fn 8) | TMP: $565 minor, $1,130 major (20+ units or "major building permit"), $280 per revision from the 2nd. ESC: $565 minor, $1,130 major, $280 per revision. SWMP: **$565 SFD and duplex**, $1,130 all others, $280 per revision. Works and services review: $2,155 if the utility security is ≤ $100k, else 4% of the security | S06 PDF p.13. "Major building permit" probably means a Major Construction Project (> $500k) (Q-FEE-6). The ESC "major" row repeats the text "fewer than 20 units", which looks like a bylaw typo (Q-FEE-7). | **CONFIRMED** |
| F-MISC-1 | Alternative solution review | $585 first; $415 per later revision | PDF p.6 | **CONFIRMED** |
| F-MISC-2 | Plan revisions | before issuance: 1st free, then $150, $300, $600. After issuance: $150/h | PDF p.7 | **CONFIRMED** |
| F-MISC-3 | Re-inspection | 1st free, then $150, $300, $600 (+ tax) | PDF p.7 | **CONFIRMED** |
| F-MISC-4 | Permit extension | SFD: 25% of the permit fee for the 1st and 2nd extension, 50% after that, minimum $500. Others: 25%, minimum $500 | PDF p.7 | **CONFIRMED** |
| F-MISC-5 | Digital processing fee | $96 | PDF p.7. When it applies is unknown (Q-FEE-8). | **CONFIRMED** |
| F-MISC-6 | Credit card on refundable deposits | 2.6% of the deposit | PDF p.7 | **CONFIRMED** |
| F-FIRE | Fire & Rescue development review | max(150, 0.0011 × value of work), due at BP issuance, when Fire is involved | PDF p.80 (Schedule F) | **CONFIRMED** |

### Damage / security deposits (S06 PDF p.7–8)

| ID | Case | Amount | Verified |
|---|---|---|---|
| F-DEP-1 | New or additional building: MF, commercial, industrial, institutional | max(5,000, 0.0075 V), maximum 20,000 | **CONFIRMED** |
| F-DEP-2 | Each new SFD; each new coach house or DSS; SFD additions, renovations and alterations incl. pools, carports, garages; renovations to existing commercial, industrial or institutional buildings (not TI) | max(2,500, 0.0075 V), maximum 20,000 | **CONFIRMED** |
| F-DEP-3 | Accessory buildings, sheds and similar minor permits | max(500, 0.0075 V), maximum 2,500 | **CONFIRMED** |
| F-DEP-4 | Tenant improvements | max(500, 0.0075 V), maximum 1,000 | **CONFIRMED** |
| F-DEP-5 | Demolition permit without a BP | 25,000 | **CONFIRMED** |
| F-DEP-6 | Landscape security (new SFD) | equal to the BCLSA or landscape contractor estimate (S01 p.1). No bylaw amount. | **CONFIRMED** |
| F-DEP-7 | Replacement tree security | $1,000 per tree, maximum $10,000 (S20 s.7.1.3); compensation $1,000 per tree if replanting is impossible | **CONFIRMED** |
| F-DEP-8 | Temporary building | 10% of the building's value (S05 s.11.14(g)) | **CONFIRMED** |
| F-DEP-9 | Soil, blasting or rock-breaking damage deposit | 10,000 | **CONFIRMED** |
| F-DEP-10 | Driveway crossing security | 5,000 (S06 PDF p.83) | **CONFIRMED** |

### Demolition (S06 PDF p.6)

| ID | Item | Fee | Verified |
|---|---|---|---|
| F-DEMO-1 | Demolition of an accessory building | $150 | **CONFIRMED** |
| F-DEMO-2 | Demolition of SFD, duplex or other structures | $2,015 | **CONFIRMED** |

### Electrical (S06 PDF p.8, printed p.6)

| ID | Item | Formula | Verified |
|---|---|---|---|
| F-EL-1 | Permit fee E(v), where v is the value of electrical works | v ≤ 1,000.99 → $150. 1,001–10,000.99 → **150 + 8.50 × ceilH(v − 1,000)**. 10,001–50,000.99 → **915 + 3.80 × ceilH(v − 10,000)**. 50,001–100,000.99 → **2,435 + 3.25 × ceilH(v − 50,000)**. 100,001–250,000.99 → **4,060 + 2.40 × ceilH(v − 100,000)**. ≥ 250,001 → **7,660 + 1.85 × ceilH(v − 250,000)** (tier bases verified continuous) | **CONFIRMED** |
| F-EL-2 | Default v | 4% of the building construction value. Each intercom or entertainment system: 0.5%. Each cable, telephone, data or vacuum system: 0.25%. A different value needs a notarized declaration from the contractor | **CONFIRMED** |
| F-EL-3 | Temporary construction service | $150 | **CONFIRMED** |
| F-EL-4 | Annual operating permit | $290 up to 250 kVA; above that, +$0.96 per kVA over 250, maximum $1,820 | **CONFIRMED** |
| F-EL-5 | Work started before the permit | × 2 | **CONFIRMED** |

### Plumbing / drainage / hot water heating / sprinkler (S06 PDF p.9–10)

| ID | Item | Fee | Verified |
|---|---|---|---|
| F-PL-1 | Plumbing, 0–4 fixtures | $150 | **CONFIRMED** |
| F-PL-2 | Plumbing, more than 4 fixtures | $150 + $31 per "additional" fixture (read as each fixture over 4; Q-FEE-9). A fixture includes floor drains | **CONFIRMED** |
| F-PL-3 | Re-pipe residential building | $150 + $31 per unit | **CONFIRMED** |
| F-PL-4 | Pool, spa or hot tub (supply and drainage) | $150 | **CONFIRMED** |
| F-DR-1 | Drain tile, SFD or duplex | $150 | **CONFIRMED** |
| F-DR-2 | Roof drainage incl. rainwater leaders, SFD or duplex | $94 | **CONFIRMED** |
| F-DR-3 | Drain tile, other buildings | $150 + $31 per 30 m or part | **CONFIRMED** |
| F-DR-4 | Roof drainage, other buildings | $150 + $31 per rainwater leader | **CONFIRMED** |
| F-DR-5 | Utility service (water, sanitary or storm), each | $150 + $31 per additional 30 m or part | **CONFIRMED** |
| F-HW-1 | Hot water heating | $150 + $3.65 per 1,000 BTU/h (or part) of appliance input | **CONFIRMED** |
| F-SP-1 | Fire sprinkler system | $150 + $3.65 per head | **CONFIRMED** |
| F-SP-2 | Standpipe, FD connection, Siamese, alarm valve, dry valve, flow switch | $30 each | **CONFIRMED** |
| F-PL-5 | Work started before the permit | × 2 | **CONFIRMED** |
| F-PL-6 | Re-inspection | 1st free, then $150, $300, $600 | **CONFIRMED** |

### Development, heritage, variance and tree fees (S06 PDF p.10–17)

These are summarized in the Prerequisite approvals table. Some general items:
- Development Permit, general: $8,815.
- DP exemption review: $705, **waived for heat pumps**, public art and public realm work.
- DP exemption needing Committee review: $1,805.
- Notice of permit on title: $360.
- Mailed notices: $3 each.
- Advertising: $2,050 per advertisement.
- Consultant costs: direct cost + 20%.
- Revised plans: 30% of the original application fee.

### Not found / out of scope
- Water, sewer and storm connection, capping and inspection-chamber fees: in the waterworks and sewer bylaws, not retrieved (W-13).
- Development Cost Charges and Amenity Cost Charges: none found in S06; separate bylaws if any (Q-FEE-10).
- Business licence fees: S06 Schedule C, not extracted.

---

## Comparison with the prototype (`index.html` `requiredDocs()` / `routing()`)

| Prototype rule | Verdict | Matrix IDs |
|---|---|---|
| `title`: always, 30 days | **Confirmed.** Add "with copies of covenants, easements, rights of way and encumbrances". | BP-ALL-002 |
| `auth`: applicant not owner | **Confirmed.** Add: all registered owners sign; corporate search for a corporate owner; AGM minutes for strata council members (S33). | BP-ALL-003 |
| `housing`: residential AND (new OR demolish) | **Partly wrong.** Add secondary suites and coach houses (S01). Demolition uses a *different* form (S03) and only covers SFD and duplex. MF needs the MF form (S04). Commercial-only new builds do not need one. | BP-SFD-001, DEMO-003, BP-MFC-002 |
| `arch`: any work except Repair | Roughly right. S01 requires the full drawing set with specific content. | BP-SFD-003…006 |
| `survey`: new, addition or trees | **Too narrow.** S01 requires a BCLS topographical survey with trees for every SFD/duplex form application (staff may waive under bylaw s.11.4(d)). Demolition needs one too. | BP-SFD-002, BP-ALT-002, DEMO-005 |
| `struct`: new, addition or structural | Roughly right. Use the bylaw RP triggers. | BP-SFD-007/008, BP-ALT-004/005 |
| `schedB`: "Schedule B and DWV Schedule C" | **Label stale.** It is now "Schedule B + DWV Declaration of Insurance", for envelope, geotechnical, structural and civil. Triggers are more specific (55 m², 46 m², retaining walls > 1.2 m, pools). | BP-SFD-011/012, BP-SFD-009 |
| `storm`: new OR q_drainage | Confirmed for new SFD/duplex. "Redevelopment" is vague. Add pumped-system covenant and infiltration geotech rules. | BP-SFD-017…020 |
| `erosion`: new OR excavation | Confirmed. Add the **Confirmation of Commitment letter**. Also required for demolition. | BP-SFD-021, DEMO-006 |
| `drive`: q_driveway | Confirmed. | BP-SFD-023 |
| `landscape`: q_district | Confirmed (boulevard plans). **Separate** new-SFD rule: site landscaping plan, commitment letter and landscape estimate/security. | BP-SFD-024, -026, -027 |
| `traffic`: value > $500k | **Incomplete.** Every new house also needs one. | BP-SFD-022 |
| `step`: new AND residential | **Too narrow.** All new Part 9 buildings. Add Passive House alternative and as-built report at final. | BP-SFD-014…016 |
| `hazmat`: built < 1990 AND (demolish OR addition, alteration, repair, TI) | Confirmed for renovations. Demolition is likely but not explicit in District documents. **Add** clearance letter before first inspection. | BP-ALL-019, DEMO-011 |
| Missing entirely | Owner's Acknowledgement (Part 3 new buildings and additions, S34); hazmat Confirmation of Commitment Letter (S35); the S32 MF/commercial checklist (BP-MFC-021…041, BP-TI-007…010); site servicing plan; geotech site-class letter; BC Housing HPO registration; DP approval copies; variance summary form; grinder pump question; drainage permit; sprinkler requirement for new buildings; damage deposit; tree permit and arborist report; tree protection barriers; radio amplification LOI (large buildings); pool RP leak opinion; coach house and suite zoning validations; Part 3 package | various |
| `routing()` Planning: new, addition, heritage, wildfire, foreshore or coach | Mostly plausible. No routing documents were found; departments are inferred from which department issues each prerequisite. | – |
| Land development: driveway, district, drainage or new | Plausible. TMP, ESC, SWMP, boulevard and works-and-services fees are all Land Development (S06 PDF p.12–13; S14, S16 letterhead "landdevelopment@"). | – |
| Environmental: excavation, trees, nesting, foreshore or new | Partly supported. Tree permits and the nesting rule are Environment (S20). Foreshore and watercourse DPs are Environment (fees grouped with NE). | – |
| Fire: sprinkler, commercial or MF | Supported. Fire development review fee applies when Fire reviews (S06 Sch. F). New SFDs also need sprinklers (S22), but plan review is by the plumbing inspector (SPR permit). | BP-MFC-013, SPR-001 |
| Gate: wildfire AND (new OR addition) | **Addition is unsupported.** The documented trigger is a new dwelling with habitable space. | PRE-WF |
| Gate: foreshore AND (new, addition or excavation) | Roughly confirmed; tree-only work also triggers it. | PRE-FS |
| Gate: heritage AND (demolish, addition or alteration) | **Wrong for Lower Caulfeild** (demolition is exempt; new structures and grade changes trigger). For register properties, demolition is held until the redevelopment BP. | PRE-HER-* |
| Gate: coach house always | **Wrong.** Only 1 storey + basement, 2 storeys, or variance. | PRE-CH |
| Missing gate | Environmental (watercourse) DP. DVP/BOV. Duplex DP. Form and character DP for MF and commercial. | PRE-ENV, PRE-DVP, PRE-DUP, PRE-FC |

---

## Changes from provided forms (2026-12-06)

Jac provided four District PDFs that had been blocked: S32 (Commercial & Multi-Family form and checklist, Jan 2024), S33 (Registered Owner's Authorization Letter, Aug 2022), S34 (Owner's Acknowledgement for Part 3 Buildings, Jun 2019) and S35 (Confirmation of Commitment Letter – Hazardous Materials, Jan 2024). Every row below was re-verified on 2026-12-06 (36 CONFIRMED, 5 CORRECTED; see `verification.md`). No rows were removed.

**Changed (15 rows)**
| Row | Change | Source |
|---|---|---|
| BP-ALL-001 | Requirement now says the form is signed by the owner *or* an authorized applicant; S32 named as the MF/commercial form; non-refundable fee and 6-month void confirmed on S32 | S32 p.1 |
| BP-ALL-002 | MF/commercial checklist asks for 2 sets of the title search | S32 p.2 §1(e) |
| BP-ALL-003 | Form verified. **All** registered owners sign; corporate owner adds a corporate search; strata council adds AGM minutes; repeatable owner list; tenant added as an applicant role; S32 §1(b) lists the letter unconditionally (Q-MFC-6) | S33 p.1; S32 p.1, p.2 §1(b) |
| BP-ALL-004 | Was NEEDS-STAFF on bylaw only. Now: required for **Part 3 new buildings and additions** (S32 §2(e)); signatory is the owner or a corporate signing officer; form cites repealed Bylaw 4400. Part 9 and Part 3 TI still open (Q-GEN-1) | S34 p.1; S32 p.2 §2(e) |
| BP-ALL-015 | A DWV Alternative Solutions Application Form exists (not yet downloaded) | S32 p.2 §2(e) |
| BP-ALL-016 | Confirmed for MF; timing "at time of permit pick-up" | S32 p.2 §1(d) |
| BP-ALL-019 | S32 p.1 hazmat acknowledgement checkbox and §2(e) survey item added; points to BP-ALL-028 | S32 p.1, p.2 §2(e) |
| BP-ALL-026 | C-FSP confirmed at application for new MF/commercial buildings and additions; confidence raised to high for that scope | S32 p.2 §2(e) |
| BP-MFC-001 | Was UNSUPPORTED (snippet). Rewritten from the actual form: work categories, occupancy classes, hazmat checkbox, contacts, value, applicant role. Noted that S32 lacks the S01 variance, grinder pump, creek and DPA questions | S32 p.1 |
| BP-MFC-003 | Points to the S32 itemisation; 4 sets ≤ 24"×36" | S32 p.2 §2 |
| BP-MFC-004 | TMP, SWMP, landscape and grading plan and civil offsite drawings are standard for MF/commercial new buildings and additions, not merely discretionary | S32 p.2 §2(d) |
| BP-MFC-007 | Insurance declaration per discipline confirmed; applies to BP-TI too | S32 p.2 §2(c), §3 |
| BP-MFC-019 | Was UNSUPPORTED (heat-pump snippet). Now a strata approval letter for **TI and interior alterations**; strata condition inferred (Q-MFC-5). Heat-pump case stays unsupported in EL-012 | S32 p.2 §3 |
| BP-TI-001, BP-TI-002 | Form content and hazmat wording now verified from S32 (BP-TI-001 confidence raised to high) | S32 p.1, p.2 §3 |

**Added (26 rows)**
| Rows | What | Source |
|---|---|---|
| BP-ALL-028 | Confirmation of Commitment Letter – Hazardous Materials: pre-1990 renovation, addition or alteration; signed by owner or owner's agent; listed for TI/interior alterations; timing conflicts with S11 (Q-HAZ-3) | S35; S32 p.2 §3 |
| BP-MFC-021 … BP-MFC-041 | The S32 checklist for new MF/commercial buildings and additions: drawing sets, survey, site plan, per-discipline sealed drawings + Schedule B + insurance (incl. Schedule L landscaping), landscape and grading plan, SWMP, ESC, TMP, civil offsite drawings, excavation/shoring/piling (+ underpinning and crane legal documents), flood hazard assessment, Building Code and Zoning Summary Sheet, code report, Part 3 Step Code forms, LCES verification, geotechnical report, DP compliance letter, VCH letter, grease interceptor letter, **DCC form** with floor plans by use, wall assembly/STC specs | S32 p.2 §2 |
| BP-TI-007 … BP-TI-010 | The S32 checklist for TI and interior alterations: 1:50 dimensioned drawings with exits, emergency lighting, wall changes; architect triggers; Building Code Classification Summary Sheet; RP sealed drawings + Schedule B + insurance | S32 p.2 §3 |

**Other edits.** Source key (S32–S35); trigger vocabulary (`tenant` role, `MFC_NEW_ADD`, `MFC_TI` and new `ans.*` flags); §11 intro; comparison table (`auth`, "missing entirely"); Q-GEN-1 partly answered, Q-GEN-3 answered, Q-FEE-10 partly answered; new Q-HAZ-3 and Q-MFC-1 to Q-MFC-8; J-1, J-2, J-3, J-5 removed from "Documents Jac must download" and J-33 to J-37 added. New file `form-fields.md` lists every applicant-facing field on S32–S35 (with S01 for comparison).

**Not changed, but S32 is silent on them:** BP-MFC-002 (MF Housing Form, newer than S32), BP-MFC-009 (radio LOI), BP-MFC-010 (Fire site plan sheet), and the ESC Supervisor commitment. They still rest on their own sources; see Q-MFC-4.

---

## Open questions for District staff

**General**
- **Q-GEN-1** *(Part 3 answered 2026-12-06: S32 p.2 §2(e) lists the S34 Owner's Acknowledgement for Part 3 new buildings and additions; the rest stays open.)* The Building Bylaw (s.11.4(b)) requires an Owner's Acknowledgement of Responsibility and Undertaking for Part 9 applications. It is not on the Jan 2026 SFD/duplex checklist, and the only form found is a 2019 Part 3 version citing repealed Bylaw 4400. Is it required for SFD and duplex permits? Which form should be used?
- **Q-GEN-2** Several current forms cite the repealed Building Bylaw 4400: the Declaration of Insurance (labelled "Schedule C/B of Bylaw 4400"), the TMP form (Jun 2025), and the Owner's Acknowledgement. Building Bylaw 5340 itself refers to "Fees and Charges Bylaw No. 5251, 2023". Are updated versions coming?
- **Q-GEN-3** *(Answered 2026-12-06 by S33 p.1: "For corporate ownership, a Corporate Search must be submitted showing proof of signing authority.")* Corporate owners: is a corporate search proving signing authority required with the Owner's Authorization? A search snippet of the 2022 letter says yes; the PDF was not downloaded.
- **Q-GEN-4** Application expiry: the form says "void if a permit is not obtained within 6 months of application". The bylaw says 180 days from receipt of a *complete* application. Which date should the online form show?

**SFD / alterations**
- **Q-SFD-1** For interior-only alterations, may the online form make the BCLS topographic survey and site plan optional, given that the bylaw lets the inspector waive them?
- **Q-SFD-2** When is the "Sealed Geotechnical Engineer Letter confirming Site Class" applicable?
- **Q-SFD-3** Do the site landscaping plan, commitment letter and landscape security ("new SFD only") apply to new duplexes and coach houses?
- **Q-SFD-4** What follows from answering "Yes" to the grinder pump question on the SFD and demolition forms?
- **Q-SFD-5** Building envelope RP threshold (s.9.3(i), "46 m² or less"): how is the area of an interior alteration measured?
- **Q-SFD-6** Do additions need Step Code or energy compliance documents?

**Land development**
- **Q-LD-1** The SWMP guideline (2016) applies to "redevelopment" of an SFD or duplex. What counts: any addition, a % increase in impervious area, a value threshold? Is the 2021 "Single-Family Residential Lot Rainwater Management Guidelines" (lots under 2,500 m²) current? Its old URL returns 404.
- **Q-LD-2** Is a TMP required for a new coach house (a "new house"?) under $500k?
- **Q-LD-3** The Sep 2025 ESC Plan Checklist PDF has overlapping text layers, with the Confirmation of Commitment text printed over the checklist. Can staff supply a clean copy?
- **Q-LD-4** The Site Servicing Brochure referenced by the SFD checklist could not be found. Where is it?

**Hazmat**
- **Q-HAZ-1** Is a hazmat survey required with a *separate demolition permit* for a pre-1990 building? The demolition form doesn't list it; the bulletin speaks of renovations.
- **Q-HAZ-3** The Confirmation of Commitment Letter – Hazardous Materials (S35, Jan 2024) commits to submitting the hazmat survey "prior to scheduling any site inspections", but the Mar 2026 bulletin (S11) and the MF/commercial form (S32 p.1) require the survey before permit issuance. Is S35 still used? If so, for which work (S32 lists it only for TI and interior alterations; the SFD checklist S01 does not list it), and does it let the survey follow issuance? Should the survey be prepared by a licensed asbestos surveyor (S11) or an abatement contractor (S35)?
- **Q-HAZ-2** Do trade-only permits (electrical, plumbing) in pre-1990 buildings need a hazmat survey before issuance?

**Development permits**
- **Q-DP-1** Does an *addition* to an existing house in the Wildfire DPA need a WHDP, or only new dwellings and detached secondary suites?
- **Q-DP-2** Was OCP Amendment Bylaw 5375, 2025 (Wildfire DPA extended to all lands with dwellings) adopted, and when? Does the public GIS wildfire DPA layer reflect it? If it was adopted, are the transitional exemptions in the Apr 14, 2025 agenda in force?
- **Q-DP-3** Do heat pumps (or other minor exterior work) in a DPA need a DP exemption application (fee waived), or nothing?
- **Q-DP-4** What triggers the Duplex DP (BF-B11)? Is it every new duplex, or only sites designated in the OCP?
- **Q-DP-5** How does the Creeks Bylaw (25 ft Creek Protection Area, Director of Operations permission) relate to the NE13 Environmental DP (15 m)? Are both needed?
- **Q-DP-6** Please provide the current OCP Schedule ii (Area-Specific Policies & Guidelines), especially the exemption tables for NE1, NE2, NE13, BF-B3.1 and BF-B11, and the list of form and character DPAs by OCP designation, so triggers can use `parcel.ocp_designation`.

**Heritage**
- **Q-HER-1** What does the GIS `heritage_status` field contain? Does it distinguish the Heritage Register, designated or protected sites, and the Lower Caulfeild HCA? Do register-only properties need anything beyond the s.16.7 demolition hold?

**Coach house / suites**
- **Q-CH-1** The licensing form excerpt of Zoning s.130.051 says a detached secondary suite "shall not be permitted on a lot with a duplex", but the coach house page (snippet) says suites are permitted in RD1 and RD2. Which is current?

**Fire**
- **Q-FIRE-1** Fire Rescue Bylaw Part 13: does a new coach house need sprinklers (as a "new building used for habitable accommodation")? Do major renovations?
- **Q-FIRE-2** Which Part 9 projects need a Construction Fire Safety Plan and the Fire Department site plan sheet? The bulletin says "all new construction".
- **Q-FIRE-3** Radio Amplification Bylaw: large single-family houses (over 400 m² with a basement) seem to fall outside both exemptions. Is the Letter of Intent expected for those?

**Electrical / mechanical / gas**
- **Q-EL-1** Is the June 2019 Electrical Permit Application Form still current? Where is the "electrical contractor authorization and declaration of compliance" form (Building Bylaw s.15.2(d))?
- **Q-EL-2** The complex-building final checklist (Jul 2025) lists "Technical Safety BC – Electrical Approval" under provincial approvals, but the District is the electrical authority. Is that line stale, or for something else (e.g. elevating devices or other TSBC-regulated equipment)?
- **Q-MECH-1** The 2019 Mechanical (plumbing, drainage, sprinkler, hot water heating) application PDF now returns 404. What is the current form? Is it online only through MyDistrict? A search snippet says trade permits are applied for online and need a MyDistrict profile linked to a business licence (W-21).
- **Q-MECH-2** Must plumbing and sprinkler contractors hold a DWV business licence before permit issuance, as electrical contractors must?
- **Q-GAS-1** Building Bylaw s.7.1(m) requires a District permit to install or alter a fuel-fired appliance, but gas permits are issued by TSBC. Which District permit, if any, covers fuel-fired appliances (e.g. a building permit for venting or chimneys only)?

**Fees**
- **Q-FEE-1** Is the non-refundable application fee (the greater of $150 and 50% of the permit fee) credited against the permit fee at issuance?
- **Q-FEE-2** Part 3 5% reduction: the bylaw makes it automatic (s.9.8), the Fees bylaw makes it conditional on RP certification. Confirm.
- **Q-FEE-3** Water-penetration MF repairs: does "reduced to 10%" mean the fee is 10% of normal?
- **Q-FEE-4** Which damage-deposit tier applies to a detached garage, a retaining wall, or a deck?
- **Q-FEE-5** For the "doubled if work commenced, to a maximum of $10,000" rule, is $10,000 the cap on the total or on the surcharge?
- **Q-FEE-6** What counts as a "major building permit application" for the TMP and ESC fee tiers?
- **Q-FEE-7** The ESC "Major Development" row repeats "fewer than 20 units". Is that a typo for "20 units or greater"?
- **Q-FEE-8** When is the $96 "Digital Processing Fee" charged?
- **Q-FEE-9** For the plumbing fee "$150 plus $31 for each additional fixture", is "additional" counted beyond 4 fixtures or beyond 0?
- **Q-FEE-10** *(Partly answered 2026-12-06: S32 p.2 §2(e) asks for a DWV Development Cost Charges Form and floor plans by "Regional Transportation DCC Bylaw" use type, so DCCs apply to MF/commercial; rates and timing still unknown.)* Are there Development Cost Charges or Amenity Cost Charges payable at BP issuance? None appear in the Fees bylaw.

**Housing forms**
- **Q-HSG-1** Is a Housing Form needed for multi-family or commercial *demolitions*? Only an SFD/duplex demolition form was found. Where is the current *new SFD/duplex/suite/coach house* Housing Form?

**Commercial / multi-family (from S32)**
- **Q-MFC-1** S32 asks for 4 paper drawing sets (at most 24"×36") and 2 sets of the title search. For uploads to the Document Upload Centre, what replaces these counts? Is a maximum sheet size still enforced?
- **Q-MFC-2** S32 p.1 offers "Temporary Use Permit" as a type of proposed work. Is this a building permit for a building under a Council Temporary Use Permit? Which requirements apply?
- **Q-MFC-3** Are the "DWV Building Code and Zoning Summary Sheet" (S32 §2(e), new buildings) and the "DWV Building Code Classification Summary Sheet" (S32 §3, TI) the same form? Please provide the current versions.
- **Q-MFC-4** S32 is dated January 2024 and cites BCBC 2018. It does not list the MF Housing Form (S04, Aug 2024), the Radio Amplification LOI (S25), the Fire Department site plan sheet (S23), or the ESC Supervisor's Confirmation of Commitment (S14). Is there a newer MF/commercial checklist, and are those items required?
- **Q-MFC-5** Is the strata approval letter (S32 §3) required only for strata-titled buildings? Is it also needed for exterior alterations or additions in a strata?
- **Q-MFC-6** S32 p.2 §1(b) lists the Registered Owner's Authorization Letter without a condition, while S32 p.1 asks for it only when the applicant is not the owner. Confirm that an owner-applicant need not submit it.
- **Q-MFC-7** Which checklist applies to MF/commercial **exterior** alterations and repairs? S32 §2 covers new buildings and additions; §3 covers TI and interior alterations.
- **Q-MFC-8** When is the Flood Hazard Assessment Report "applicable"? What "legal documents to address underpinning and tower crane erection" are expected (e.g. neighbour consents, encroachment agreements)?

**Pools**
- **Q-POOL-1** What must be submitted to decommission a pool?

---

## Documents Jac must download

These are blocked HTML pages (Cloudflare 403) or `/media/NNNN` links, which also return 403 from here. Each was identified by web search. Please save each as a PDF, or as HTML for the web pages, into `/tmp/dwv-sources/` or the repo `research/` folder.

*2026-12-06:* J-1 (Owner's Authorization, now S33), J-2 (Owner's Acknowledgement Part 3, now S34), J-3 (Commercial & Multi-Family form and checklist, now S32) and J-5 (hazmat confirmation form, presumed to be S35) were provided by Jac and removed from this list. Numbers are not reused. J-33 to J-37 are new: DWV forms named in S32 that are not yet in hand.

| # | Ref | Document / page | URL | Why |
|---|---|---|---|---|
| J-4 | – | Older SFD/duplex form (Jan 2024), for comparison only | https://westvancouver.ca/media/3471 | Change history |
| J-6 | W-12 | Solar Panels information bulletin (Nov 2022) | https://westvancouver.ca/media/3681 | §9 |
| J-7 | W-17 | Current Mechanical (plumbing, drainage, sprinkler, hot water heating) permit application. The 2019 PDF returns 404. | ask staff, or the "Forms and Documents" page: https://westvancouver.ca/business-development/building-development/building-permits-inspections/permits-licences/additional-forms | §15 |
| J-8 | – | Building Permits – Forms and Documents page (index of all current forms incl. mechanical ventilation checklists) | same as J-7 | Complete form inventory |
| J-9 | W-15 | Building Permits – Multi-family page (heat pump retrofit requirements) | https://westvancouver.ca/business-development/building-development/building-permits-inspections/building-permits-multi | EL-012 (heat-pump strata approval; BP-MFC-019 now covers TI/interior work only) |
| J-10 | W-16 | Electrical Permits page (declaration form) | https://westvancouver.ca/business-development/building-development/building-permits-inspections/building-permits-electrical | EL-003 |
| J-11 | W-18 | Wildfire Hazard Development Permit page | https://westvancouver.ca/business-development/building-development/building-permits-inspections/wildfire-hazard-development-permit | PRE-WF triggers |
| J-12 | W-19 | Foreshore Development Permits page | https://westvancouver.ca/climate-environment/natural-environment-and-hazard-development-permit-areas/foreshore-development-permits | PRE-FS |
| J-13 | – | Natural Environment and Hazard DPAs page | https://westvancouver.ca/climate-environment/natural-environment-and-hazard-development-permit-areas | PRE-ENV, PRE-WF |
| J-14 | W-9 | Coach Houses page | https://westvancouver.ca/business-development/housing/coach_houses | PRE-CH, Q-CH-1 |
| J-15 | W-10 | OCP Bylaw 4985, Schedule ii, Area-Specific Policies & Guidelines (current consolidation). Linked from the OCP page. | https://westvancouver.ca/government-administration/strategies-reports/strategies-plans/official-community-plan | All DP exemptions (Q-DP-6) |
| J-16 | – | Adopted text and adoption date of OCP Amendment Bylaw 5375, 2025 (Wildfire DPA) | https://westvancouver.ca/media/5966 (bylaw draft) and council minutes after Apr 14, 2025 | Q-DP-2 |
| J-17 | W-6 | BC Energy Step Code page | https://westvancouver.ca/stepcode | BP-SFD-016 |
| J-18 | – | **Technical Safety BC jurisdiction page** (host blocked from this environment) | https://www.technicalsafetybc.ca/about-us/jurisdiction | Primary source for the gas answer (GAS-001) |
| J-19 | W-7 | Erosion and Sediment Control page (exemption for low-risk work) | https://westvancouver.ca/business-development/building-development/land-development/erosion-and-sediment-control | BP-SFD-021 |
| J-20 | – | Stormwater Management Plan page (summary of SF requirements) | https://westvancouver.ca/business-development/building-development/land-development/stormwater-management-plan | Q-LD-1 |
| J-21 | – | Traffic Management Plan page | https://www.westvancouver.ca/business-development/building-development/land-development/traffic-management-plan | BP-SFD-022 |
| J-22 | W-8 | Site Servicing Brochure | not found; ask staff | BP-SFD-025 |
| J-23 | W-5 | Housing Form for new SFD, duplex, suite and coach house BPs | probably on the Provincial Housing Supply Act page: https://westvancouver.ca/business-development/housing/provincial-housing-supply-act | BP-SFD-001 |
| J-24 | W-3/W-4 | Summary of Zoning Variances form; "Applying for a Variance" page | https://westvancouver.ca/business-development/building-development/development-regulations/single-family-lots/applying-variance | BP-ALL-009, PRE-BOV |
| J-25 | W-11 | Zoning Bylaw 4662 current consolidated sections (130.05, 130.051, 120.29; zone list incl. RS6, RD1, RD2). The TOC and amendments list are PDFs, but no full consolidation was found. | https://westvancouver.ca/sites/default/files/media/documents/zoning-bylaw-4662-table-of-contents.pdf (index) | BP-CH-003, BP-SS-003 |
| J-26 | W-13 | Waterworks and Sewer bylaws (capping, inspection chamber and connection fees) | search the District bylaw list | DEMO-009, fees |
| J-27 | W-20 | Soil Removal, Deposit, Blasting and Rock Breaking Bylaw 5130, 2021 | search the District bylaw list | PRE-SOIL thresholds |
| J-28 | W-21 | Trades permits (MyDistrict) online services page | https://westvancouver.ca/services/online-services/trades-permits | Q-MECH-1 |
| J-29 | – | Watercourse Protection Bylaw 4364, 2005 (ESC legal basis) | search the District bylaw list | BP-SFD-021 |
| J-30 | – | Building Permits – Certified Professional Program page and DWV CP Municipal Insert | https://westvancouver.ca/business-development/building-development/building-permits-inspections/building-permits-certified-professional | BP-MFC-008 |
| J-31 | – | Single-Family Residential Lot Rainwater Management Guidelines (2021). The old PDF URL returns 404. | ask staff | Q-LD-1 |
| J-32 | – | Fire & Rescue "Guide to Occupancy Approval" (May 2026). The URL from search returned 404. | https://www.westvancouver.ca/sites/default/files/media/documents/dwv-fire-rescue-services-guide-to-occupancy-approval-web-bulletin-updated-may-2026.pdf (404 on 2026-12-06) | occupancy docs |
| J-33 | – | **DWV Building Code and Zoning Summary Sheet** and **DWV Building Code Classification Summary Sheet** (possibly one form) | Forms and Documents page (J-8) | BP-MFC-032, BP-TI-009, Q-MFC-3; their fields belong in `form-fields.md` |
| J-34 | – | DWV Part 3 Energy Step Code forms: **DWV Design Intent Letter** and **DWV Verification Report** | Forms and Documents page (J-8) or Step Code page (J-17) | BP-MFC-034 |
| J-35 | – | **DWV Development Cost Charges Form** and the DCC bylaw(s), incl. the "Regional Transportation DCC Bylaw" definitions of development type | Forms and Documents page (J-8); bylaw list | BP-MFC-040, Q-FEE-10 |
| J-36 | – | DWV Alternative Solutions Application Forms | Forms and Documents page (J-8) | BP-ALL-015 |
| J-37 | – | DWV Engineering Standard (supplement to MMCD) for civil offsite service drawings | Engineering / land development pages | BP-MFC-029 |

---

## Row counts

| Section | Rows |
|---|---|
| Common to all BPs (BP-ALL) | 28 |
| New SFD / duplex (BP-SFD) | 35 |
| Additions / alterations (BP-ALT) | 9 |
| Coach house (BP-CH) | 6 |
| Secondary suite (BP-SS) | 7 |
| Accessory (BP-ACC) | 5 |
| Retaining walls (BP-RW) | 5 |
| Pools (BP-POOL) | 8 |
| Solar (BP-SOL) | 4 |
| Demolition (DEMO) | 15 |
| Multi-family / commercial (BP-MFC) | 41 |
| Tenant improvement (BP-TI) | 10 |
| Other BP types (BP-OTH) | 7 |
| Electrical (EL) | 13 |
| Mechanical / sprinkler (MECH + SPR) | 10 + 5 |
| Gas (GAS) | 3 |
| Prerequisite approvals (PRE) | 15 |
| Fee items | about 45 |
| Open questions | 53 |
