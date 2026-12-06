# Verification of requirements-matrix.md

Independent check by the verifier, 2026-12-06. Every one of the 246 rows in the requirement, prerequisite-approval and fee tables was checked against the text of its cited source. The text was re-extracted page by page from the PDFs in `/tmp/dwv-sources/` with `pdftotext -layout`, so "p.N" below means the N-th page of the PDF file. The researcher's own reasoning was not relied on.

## Source integrity

All 31 PDFs (S01–S31) are present in `/tmp/dwv-sources/`. Their sha256 values match `sources.md` exactly (31 of 31). Nothing was re-downloaded, and no blocked (403) page was retried.

## Summary

| Verdict | Rows |
|---|---|
| CONFIRMED | 215 |
| CORRECTED | 14 |
| UNSUPPORTED | 5 |
| NEEDS-STAFF | 12 |
| **Total** | **246** |

What the verdicts mean:
- **CONFIRMED**: the cited document and page support the requirement, its trigger and its numbers as written. A note may still be given.
- **CORRECTED**: there was an error in the requirement, trigger, number or citation. The fix has been applied in `requirements-matrix.md` and is marked *Verifier* there.
- **UNSUPPORTED**: none of the downloaded sources supports the row; it rests only on a web-search snippet (W-x). It is marked **[UNSUPPORTED]** in the matrix and should not be coded as a rule.
- **NEEDS-STAFF**: the sources are silent, ambiguous or contradictory. The matching Q-xxx question in the matrix applies.

The six fee rows that all had the ID `F-MISC` were renamed `F-MISC-1` to `F-MISC-6` so every ID is unique. No row was deleted.

## Most important corrections

1. **BP-ALL-026**: The Construction Fire Safety Plan is required **at BP application for all construction and demolition** (Fire Rescue Bylaw s.7.17, s.9.73). It is not limited to MF/COM "before construction". The researcher had not read s.7.17.
2. **BP-ALL-019**: The hazmat trigger `ans.work != new` was too broad: it caught pools, solar, retaining walls, new accessory buildings and demolition-only. It is now limited to renovation work types on the pre-1990 building.
3. **PRE-WF**: The claim that OCP Bylaw 5375 "received 2nd and 3rd reading on 14 Apr 2025" is not supported. S29 is an agenda containing *recommendations*. Whether the wildfire DPA now covers the whole District is unknown.
4. **BP-ALT-005**: Additions over 55 m² trigger a foundation and excavation RP only. The geotechnical RP in s.9.3(e) applies to *new* Part 9 buildings.
5. **BP-ALT-002**: For Part 9, the site-plan waiver covers any repair or alteration. The "adds no floor area" condition applies only to Part 3.
6. **BP-MFC-009**: Radio Amplification: buildings occupied before 2021-12-13 are exempt (s.4.3.2), so the LOI rule is effectively for new buildings only. Written exemptions are also possible (s.4.3.1).
7. **BP-SFD-032**: The SFD form (S01) has **no** heritage question. Only the demolition form (S02) asks about the Heritage Register.
8. **BP-SFD-021**: The list of ESC Supervisor professions has no source in S14 or S15. S14 refers only to the Joint Professional Practice Guidelines of CAB, BCIA and EGBC.
9. **BP-MFC-015**: The FSP/Pre-Incident Plan trigger was a timing ("before occupancy"). It is now "building required by the Fire Code to have a Fire Safety Plan" (S22 s.7.20).
10. **PRE-FC / PRE-CREEK / PRE-UL**: Citations corrected. PRE-FC: the DPA list and section numbers were wrong (B15/B16 do not appear; the delegation table is s.19.2). PRE-CREEK: the pages were wrong, and the fee ($103 or 1%) is in Creeks Bylaw Sch. C. PRE-UL: NE6 is s.19.10.

Also worth noting: 5 rows are UNSUPPORTED (BP-SOL-004, BP-MFC-001, BP-MFC-019, EL-012, SPR-003). The coach-house DP trigger (BP-CH-002 / PRE-CH) is NEEDS-STAFF because it rests only on an unverified snippet, so the matrix's claim that it "contradicts the prototype" is not yet established.

## Row-by-row results

Evidence quotes are verbatim from the source (≤25 words; "..." marks omitted text). The **Codeability** column flags triggers that cannot yet be written using the parcel attributes and applicant answers defined in the matrix vocabulary.

| Row ID | Verdict | Evidence (source, PDF page) | Fix / note | Codeability |
|---|---|---|---|---|
| BP-ALL-001 | CONFIRMED | S05 p.30 s.11.2(a), p.34 s.11.4(a): "a completed application form ... signed by the Owner"; S01 p.1 "VOID IF A PERMIT IS NOT OBTAINED WITHIN 6 MONTHS" | — | ok |
| BP-ALL-002 | CONFIRMED | S01 p.2: "Title Search issued within the last 30 days with copies of covenants, easements, rights of way, encumbrances" | — | ok |
| BP-ALL-003 | CONFIRMED | S01 p.1: "Applicant other than owner must submit a Registered Owner's Authorization Letter"; S05 p.29-30 s.11.1(d) | — | ok |
| BP-ALL-004 | NEEDS-STAFF | S05 p.34 s.11.4(b): "the Owner's Acknowledgement of Responsibility and Undertaking ... signed by the Owner"; but p.20 s.7.3(c) "where required by the Building Inspector" | Bylaw is internally inconsistent (must include vs where required) and S01 omits it. Keep Q-GEN-1. | ok |
| BP-ALL-005 | CONFIRMED | S05 p.5: "Construction Value means the greater of (1) the declared value ... and (2) the value ... calculated by the Manager" | — | ok |
| BP-ALL-006 | CONFIRMED | S05 p.29 s.11.1(b): "complies with all Bylaws of the District, except ... development permit, development variance permit or order of the Board of Variance" | — | ok |
| BP-ALL-007 | CONFIRMED | S05 p.29 s.11.1(a): "must apply for and obtain a development permit if the Building or Structure is in a development permit area" | — | ok |
| BP-ALL-008 | CONFIRMED | S01 p.2 §1: "Copies of Planning Department Approvals (if applicable): EDP FDP WHDP DVP DP" | — | ok |
| BP-ALL-009 | CONFIRMED | S01 p.1: "Does the application require a variance? BOV ... DVP ... If yes, submit the SUMMARY OF ZONING VARIANCES FORM" | — | ok |
| BP-ALL-010 | CONFIRMED | S05 p.35 s.11.4(n): "a Building Code compliance summary including the applicable edition ... whether ... designed under Part 3 or Part 9" | — | ok |
| BP-ALL-011 | CONFIRMED | S05 p.33 s.11.2(m), p.35 s.11.4(j): "copies of approvals ... including ... sewage disposal permits, highway access permits and Ministry of Health approvals" | — | Needs new answers `ans.provincial_highway_access`, `ans.health_approval_needed`. |
| BP-ALL-012 | CONFIRMED | S05 p.45 s.14.7: "Private sanitary sewage disposal systems must be approved by the local health board before a Permit is issued" | — | ok |
| BP-ALL-013 | CONFIRMED | S05 p.30 s.11.1(h): "enter into a completion agreement ... and deliver ... letters of credit or cash security" | — | Staff-determined; not codeable. |
| BP-ALL-014 | CONFIRMED | S05 p.29 s.11.1(c): "subdivision plan must have been registered ... and, the parcel must have been assigned a civic address" | — | 'new parcel' is not a parcel attribute; treat as GIS-address-found check. |
| BP-ALL-015 | CONFIRMED | S05 p.37 s.11.7: "evidence, certified by a professional engineer or architect ... and pay the fee"; S06 p.6 "$585.00" | — | ok |
| BP-ALL-016 | CONFIRMED | S05 p.37 s.11.10: "must not be issued unless the Owner provides evidence under section 30(1) of the Homeowner Protection Act" | — | ok |
| BP-ALL-017 | CONFIRMED | S05 p.55 s.18.1: "Prior to the issuance of a Permit, every Owner shall deposit ... a security deposit ... cash or an irrevocable letter of credit" | — | ok |
| BP-ALL-018 | CONFIRMED | S05 p.21 s.7.11: "submit the following at least 10 business days in advance ... a Traffic Control Plan, if a lane closure is requested" | — | Needs `ans.street_encroachment` answer. |
| BP-ALL-019 | CORRECTED | S11 p.1 §1: "A hazmat survey is mandatory for renovations in all buildings constructed prior to 1990"; S01 p.2 "for all renovations" | Trigger changed from `builtPre1990 && ans.work != new` (caught pools, solar, retaining walls, new accessory structures, demolition-only) to `builtPre1990 && ans.work in {addition, alteration_*, repair, tenant_improvement, secondary_suite}`. | ok |
| BP-ALL-020 | CONFIRMED | S11 p.1 §2: "abatement may only proceed after a demolition, building, or trade permit is issued" | — | ok |
| BP-ALL-021 | CONFIRMED | S05 p.21 s.7.7(e): "erect a metal fence at least 1.8 metres in height around every excavation that is within 3 metres of a property line" | — | ok |
| BP-ALL-022 | CONFIRMED | S05 p.22 s.7.12: "written notice ... of any change in or termination of engagement of that registered professional ... within 24 hours" | — | ok |
| BP-ALL-023 | CONFIRMED | S20 p.10 s.5.2: "unless a tree protection barrier in accordance with Schedule A ... has been installed"; s.5.3.2 District Arborist inspection | — | Needs answers for neighbour critical root zone, boulevard trees, District land within 3 m. |
| BP-ALL-024 | CONFIRMED | S20 p.7 def. (b): "On a parcel being developed with at least one new residential or commercial building ... any tree 20 cm DBH or greater" | — | ok |
| BP-ALL-025 | CONFIRMED | S20 p.12 s.6.7: "may withhold issuing a tree cutting permit until the end of the nesting season, if the tree is within the buffer area" | — | ok |
| BP-ALL-026 | CORRECTED | S22 p.18 s.7.17: "must at the time of Building Permit application submit a Construction Fire Safety Plan for review and acceptance ... together with the ... review fee" | Scope is not limited to MF/COM: s.7.17 applies at every BP application and s.9.73 (S22 p.37) says "All construction and demolition sites must have a Construction Fire Safety Plan". When = BP application (bylaw) vs "before construction starts" (S23 p.2): staff to confirm timing and whether enforced for Part 9 houses (Q-FIRE-2). Applies-to set to ALL-BP, DEMO. | Codeable once scope confirmed (always). |
| BP-ALL-027 | CONFIRMED | S23 p.3 / S22 p.24 s.8.13: "High-risk construction and demolition activity during high and extreme fire danger rated days ... requires ... interface construction mitigation checklist" | — | Not a form-time trigger (depends on daily fire danger). |
| BP-SFD-001 | CONFIRMED | S01 p.2 §1: "Housing Form – for New Single Family, Duplex, Secondary Suites and/or Coach House Building Permit Applications ONLY" | — | ok |
| BP-SFD-002 | CONFIRMED | S01 p.2 §3(a): "Prepared by a Registered BC Land Surveyor with original seal or stamp within 6 months of application date" | — | ok |
| BP-SFD-003 | CONFIRMED | S01 p.2 §3(b): "Site Plan ... minimum scale: 1:100"; S05 p.34 s.11.4(e) "each of the items listed in section 11.2(f)(i) through (xxi)" | — | ok |
| BP-SFD-004 | CONFIRMED | S01 p.2 §3(c): "Show conduit locations for solar ready and radon piping at each floor and roof plan, including radon piping layout at slab" | — | ok |
| BP-SFD-005 | CONFIRMED | S01 p.2 §3(d): "Four elevations each for all buildings on site ... Spatial separation for all elevations, including reference to applicable BCBC Table" | — | ok |
| BP-SFD-006 | CONFIRMED | S01 p.2 §3(e): "Roof, wall, floor, foundation, deck assemblies to match Energy Advisor Pre-Construction Reports" | — | ok |
| BP-SFD-007 | CONFIRMED | S01 p.2 §3(f): "Structural drawings to be sealed and signed by a Professional Engineer with indication of code compliance to Part 4 of BCBC 2024" | — | ok |
| BP-SFD-008 | CONFIRMED | S05 p.24 s.9.3(a): "Foundation and excavation components of new Part 9 Buildings and Additions greater than 55 square metres ... except for garages, carports, sheds" | Note: s.11.4(k) (p.35) words the Part 9 foundation-design requirement without the new/55 m² limit; staff may read it more broadly. | ok |
| BP-SFD-009 | CONFIRMED | S05 p.24 s.9.3(e): "for geotechnical components of all new Part 9 Buildings"; (f) "excavation exceeds 1:1 slope to the property line" | — | s.9.3(j) hazardous-parcel limb is inspector judgement; not codeable. |
| BP-SFD-010 | NEEDS-STAFF | S01 p.2 §2: "Sealed Geotechnical Engineer Letter confirming Site Class for property *where applicable" | "where applicable" undefined (Q-SFD-2). | Not codeable until defined. |
| BP-SFD-011 | CONFIRMED | S01 p.2 §2: "BCBC 2024 Schedule B and DWV Declaration of Insurance for each of: Building Envelope, Geotechnical, Structural, Civil (Storm Water)"; S12 "not less than $1,000,000" | — | ok |
| BP-SFD-012 | CONFIRMED | S05 p.24 s.9.3(i): "a Part 9 Building other than an Alteration or Addition involving 46 square metres or less; a Building with more than one dwelling unit" | — | Needs `ans.alteration_area_m2`. |
| BP-SFD-013 | CONFIRMED | S05 p.24 s.9.3(h): "where no roof overhangs are provided, unless waived by the Building Inspector" | — | ok |
| BP-SFD-014 | CONFIRMED | S10 p.1: "This checklist applies to all new Part 9 Buildings ... A BC Energy Compliance Report (As-Built) will be required at Final Inspection" | — | ok |
| BP-SFD-015 | CONFIRMED | S10 p.2: "Passive House Building Certifier Assurance Letter ... drawings must include a zoning summary ... (refer to s.120.29 High-Performance Buildings)" | — | ok |
| BP-SFD-016 | CONFIRMED | S05 p.60 s.26.2: detached secondary suite "Step 5 ... unless ... EL-3, in which case ... Step 3"; s.26.1 Part 9 Step 5 or Step 4+EL-3 | — | ok |
| BP-SFD-017 | CONFIRMED | S13 p.1: "requires a stormwater management plan (SWMP) be prepared for any new single-family home or duplex or redevelopment of a single-family home or duplex" | — | "redevelopment" undefined (Q-LD-1): not codeable beyond `ans.work == new`. |
| BP-SFD-018 | CONFIRMED | S13 p.1: "System must have backup power for the pumps ... A Section 219 covenant must be placed on the lot" | — | ok |
| BP-SFD-019 | CONFIRMED | S05 p.45 s.14.3: "Geotechnical Report ... impact assessment on neighbouring properties and estimated infiltration rate based on in-situ testing using double ring infiltrometer" | — | ok |
| BP-SFD-020 | CONFIRMED | S13 p.1: "the P.Eng will be required to provide: An as-built set of drawings; A Schedule C-B ...; An Operation and Maintenance Manual" | — | ok |
| BP-SFD-021 | CORRECTED | S14 p.1: "Joint Professional Practice Guidelines ... (jointly published by the College of Applied Biologists, the BC Institute of Agrologists, and Engineers and Geoscientists BC)" | ESC Supervisor qualification list ("P.Eng, biologist, geoscientist, applied scientist or technologist") is not in S14/S15. Replaced with: a professional signing under the Joint Professional Practice Guidelines (CAB, BCIA, EGBC). Field-review schedule confirmed (S14 p.2). | "high-risk work" list is from unverified W-7 snippet. |
| BP-SFD-022 | CONFIRMED | S01 p.2 §4: "Traffic Management Plans and application form (for all new houses and major construction projects over $500,000 in value)" | Note S16 p.1 wording ("all new homes or alterations having a value exceeding $500,000") is ambiguous; S01 is clearer and newer. | ok |
| BP-SFD-023 | CONFIRMED | S01 p.2 §4: "Plan and profile drawings for the driveway including all dimensions and elevations" | — | ok |
| BP-SFD-024 | CONFIRMED | S01 p.2 §4: "Boulevard Plans – landscape/grading plans to include work on DWV rights of way or lands on the adjacent boulevard"; S06 p.12 $565 | — | ok |
| BP-SFD-025 | CONFIRMED | S01 p.2 §4: "Site Servicing Plan – required for all new construction" | — | ok |
| BP-SFD-026 | CONFIRMED | S01 p.2 §4: "Site Landscaping Plan – complete with Commitment Letter (new SFD only)" | — | ok |
| BP-SFD-027 | CONFIRMED | S01 p.1: "Landscape Security $ ... Soft landscaping for new dwellings (as per estimate supplied)"; p.2 "Estimate from a BCLSA or licensed landscape contractor" | — | ok |
| BP-SFD-028 | CONFIRMED | S01 p.1: "Does this property have a Grinder Pump located on site? Yes No" | — | ok |
| BP-SFD-029 | CONFIRMED | S22 p.51 s.13.3: "constructs ... a new building classed as single family and used for habitable accommodation, the owner must install a fire sprinkler system" | — | ok |
| BP-SFD-030 | CONFIRMED | S06 p.7: "For each new single-family residential dwelling permit ... $2,500.00 Or 0.75% ... to a maximum of $20,000.00" | — | ok |
| BP-SFD-031 | CONFIRMED | S01 p.1: "Demolish Existing Building: Yes No ... only the 'applicant' can submit the Demolition Material Recycling and Disposal Report" | — | ok |
| BP-SFD-032 | CORRECTED | S01 p.1 asks creek, "within 15 m of the top bank", "Foreshore Development Permit Area", "Wildfire Hazard Development Permit Area" — no heritage question | Removed "heritage": S01 has no heritage question; the Heritage Register question is only on the demolition form (S02 p.1). | ok |
| BP-SFD-033 | CONFIRMED | S05 p.19 s.7.2: "must apply for and obtain a Certificate of Occupancy prior to occupying a new Building or Structure" | — | ok |
| BP-SFD-034 | CONFIRMED | S05 p.21 s.7.7(f): "prior to occupancy, submit ... a complete list of all contractors and subcontractors" | — | ok |
| BP-SFD-035 | CONFIRMED | S05 p.23 s.9.1(b): "a final inspection for a Part 9 Building ... letters of assurance in the form of Schedules C-A or C-B" | — | ok |
| BP-ALT-001 | CONFIRMED | S01 p.1: "Addition/Alteration: Interior Only  Exterior Only  Interior + Exterior" | — | ok |
| BP-ALT-002 | CORRECTED | S05 p.34 s.11.4(e): "for a Part 9 Building ... may waive ... a site plan, if the Permit is sought for the repair or Alteration" | The "adds no floor area" limit is in s.11.2(f) (Part 3) only. For Part 9: site plan waivable for any repair/alteration or inapplicable item; survey waivable "where conditions warrant" (s.11.4(d)). Trigger rewritten. | ok |
| BP-ALT-003 | CONFIRMED | S11 p.1: "a hazmat survey prior to permit issuance and a clearance letter for the abatement of both asbestos and lead prior to the first inspection" | — | ok |
| BP-ALT-004 | CONFIRMED | S05 p.24 s.9.3(c): "Alterations to a structural component of a Part 9 Building in circumstances where letters of assurance have been required" | — | ok |
| BP-ALT-005 | CORRECTED | S05 p.24 s.9.3(a) "Additions greater than 55 square metres" (foundation/excavation) vs s.9.3(e) geotechnical "of all new Part 9 Buildings" | Removed "geotechnical" from the 55 m² rule: geotech RP for additions arises only via s.9.3(f), (j) or s.11.4(l). | ok |
| BP-ALT-006 | CONFIRMED | S05 p.24 s.9.3(i): "a Part 9 Building other than an Alteration or Addition involving 46 square metres or less" | — | Needs `ans.alteration_area_m2` (measurement undefined, Q-SFD-5). |
| BP-ALT-007 | NEEDS-STAFF | S10 p.1: "This checklist applies to all new Part 9 Buildings" — silent on additions | No source; Q-SFD-6. | Not codeable. |
| BP-ALT-008 | CONFIRMED | S16 p.1: "A TMP is mandatory for all new homes or alterations having a value exceeding $500,000" | — | ok |
| BP-ALT-009 | CONFIRMED | S05 p.37 s.11.9: "value of the work does not increase ... Building Permit fee based on the plan review hourly rate"; S06 p.7 "$150/hour" | — | ok |
| BP-CH-001 | CONFIRMED | S01 p.2 §1: "Housing Form – for New Single Family, Duplex, Secondary Suites and/or Coach House" | — | ok |
| BP-CH-002 | NEEDS-STAFF | S19 p.15 s.19.8: "BF-B3.1 Detached Secondary Suite (Coach House) ... may be issued by the Director if ... complies with Guidelines BF-B3.1" | DP exists and fee confirmed (S06 p.14), but the 1-storey/basement/variance trigger rests only on unverified snippet W-9. OCP BF-B3.1 exemption text needed (W-10). | Codeable as written once confirmed. |
| BP-CH-003 | CONFIRMED | S27 p.2 s.130.051: "not be permitted on a lot with a duplex ... no greater than 148.6 square metres ... 4.57 metres if one storey" | — | ok |
| BP-CH-004 | CONFIRMED | S05 p.60 s.26.2: "detached secondary suite ... Step 5 ... unless ... EL-3 ... Step 3" | — | ok |
| BP-CH-005 | CONFIRMED | S27 p.1: "new suite building permit # ___"; p.3 s.130.051(10) owner occupies or "identify a property manager" | — | ok |
| BP-CH-006 | CONFIRMED | S06 p.7: "for each new coach house/detached secondary suite dwelling permit ... $2,500.00 Or 0.75% ... maximum of $20,000.00" | — | ok |
| BP-SS-001 | CONFIRMED | S05 p.59 s.24.1: "A secondary suite to be constructed in a new or existing dwelling must comply with the requirements of the Building Code and this Bylaw" | — | ok |
| BP-SS-002 | CONFIRMED | S01 p.2 §1: "Housing Form – for New Single Family, Duplex, Secondary Suites and/or Coach House" | — | ok |
| BP-SS-003 | CONFIRMED | S26 p.2 s.130.05: "floor area no less than 20 square metres ... separate, exterior entrance ... shall not ... have separate metering" | — | ok |
| BP-SS-004 | CONFIRMED | S10 p.1: "Dwellings with secondary suites to be modeled with baseloads for 4 adults, per ERS guidelines" | — | ok |
| BP-SS-005 | CONFIRMED | S08 p.1: "Secondary Suite Wattage (at 65%)" | — | ok |
| BP-SS-006 | CONFIRMED | S26 p.1: "new suite (building permit # ____" | — | ok |
| BP-SS-007 | CONFIRMED | S11 p.1: "mandatory for renovations in all buildings constructed prior to 1990" | — | ok |
| BP-ACC-001 | CONFIRMED | S05 p.9 s.4.3(b): "an accessory Building with a floor area of less than 10 square metres that does not create a hazard" | — | `floor_area_m2` not in vocabulary; add `ans.floor_area_m2`. |
| BP-ACC-002 | CONFIRMED | S05 p.24 s.9.3(a): "except for garages, carports, sheds and similar Structures" | — | ok |
| BP-ACC-003 | CONFIRMED | S20 p.12 s.6.5: "may ... require the relocation of a driveway or accessory building ... to minimize the number of trees" | — | ok |
| BP-ACC-004 | CONFIRMED | S06 p.8: "For accessory buildings, sheds and similar minor permits ... $500.00 Or 0.75% ... maximum of $2,500.00" | — | Tier choice for detached garages ambiguous (Q-FEE-4). |
| BP-ACC-005 | CONFIRMED | S01 p.2 §2: "*Must specify, where applicable: SFD, swimming pool, retaining walls, accessory building, coach house" | — | ok |
| BP-RW-001 | CONFIRMED | S05 p.7: "Retaining Wall means a Structure exceeding 1.2 metres in height"; p.57 s.19.1 "No person may Construct, or structurally repair, a Retaining Wall without a Building Permit" | — | ok |
| BP-RW-002 | CONFIRMED | S05 p.24 s.9.3(g): "in excess of 1.2 metres in exposed height; ... exceeds a slope of 2 horizontal to 1 vertical; or ... two or more parallel walls" | — | Needs answers for wall slope and parallel-wall spacing. |
| BP-RW-003 | CONFIRMED | S01 p.2 §3(b): "Retaining walls, planters, and fences showing: setbacks to prop lines, distance from adj walls, top and bottom of wall elevations" | — | ok |
| BP-RW-004 | CONFIRMED | S05 p.57 s.19.2: "fill material ... must not have a surface slope exceeding a ratio of one linear unit vertically to two linear units horizontally" | — | ok |
| BP-RW-005 | NEEDS-STAFF | S06 p.7-8 lists no retaining-wall deposit tier | Tier unknown (Q-FEE-4). | Not codeable. |
| BP-POOL-001 | CONFIRMED | S05 p.58 s.21.1: "No person may Construct or structurally repair a Swimming Pool without a valid Pool Permit"; p.7 depth "exceeding 0.6 metres" | — | ok |
| BP-POOL-002 | CONFIRMED | S05 p.58 s.21.6: "written opinion of a registered professional that the design of the pool will not cause or result in leaks" | — | ok |
| BP-POOL-003 | CONFIRMED | S05 p.58 s.21.2: "minimum height of 1.2 metres and no openings greater than 100 mm" | — | ok |
| BP-POOL-004 | CONFIRMED | S05 p.45 s.14.8: "Swimming Pool drains are to be connected to the municipal sanitary sewer"; S06 p.9 "Pool/Spa/Hot Tub (supply and drainage) $150.00" | — | ok |
| BP-POOL-005 | CONFIRMED | S01 p.2 §2: "*Must specify, where applicable: SFD, swimming pool, retaining walls" | — | ok |
| BP-POOL-006 | CONFIRMED | S09 p.2 Tab 7: "Vancouver Coastal Health Approval – Pools/Hot Tubs" | — | "public or commercial pool" needs an answer field. |
| BP-POOL-007 | CONFIRMED | S06 p.7: "for additions, renovations, alterations in a single-family dwelling including pools" | — | ok |
| BP-POOL-008 | NEEDS-STAFF | S01 p.1: "Pool/Hot Tub: New  Decommission  Repair" — no document list | Q-POOL-1. | ok |
| BP-SOL-001 | CONFIRMED | S06 p.6 fn 3: "The Permit Fee for the sole purpose of installation of a solar energy system shall be the minimum building permit fee" | — | ok |
| BP-SOL-002 | CORRECTED | S05 p.44 s.15.1: "No person may carry out Electrical Work without first obtaining an Electrical Permit from the District" | Re-sourced to S05 s.15.1 (downloaded) instead of only the W-12 snippet; confidence high. | ok |
| BP-SOL-003 | CONFIRMED | S05 p.19 s.7.1(g): "Alterations and Addition to plumbing systems including the installation of solar hot water systems" | — | ok |
| BP-SOL-004 | UNSUPPORTED | No downloaded source; only W-12 snippet | Mark unsupported until the solar bulletin is downloaded. | ok |
| DEMO-001 | CONFIRMED | S02 p.1: "Type of Structure to be demolished: Separate Demo: YES NO"; S05 p.48 s.16.3(a) "signed by all registered Owners" | — | ok |
| DEMO-002 | CONFIRMED | S02 p.1: "Is this property on the Municipal Heritage Register? ... within 15 m of the top bank ... will require an Environmental Development Permit" | — | ok |
| DEMO-003 | CONFIRMED | S03 p.1: "mandatory for Demolition Permit applications where existing single-family and duplex dwelling units are proposed for demolition" | Extension to BP-SFD-with-demolition is inferred (S03 names Demolition Permit applications). | ok |
| DEMO-004 | CONFIRMED | S02 p.1: "Land Title Search which is not more than 30 days old c/w all encumbrances" | — | ok |
| DEMO-005 | CONFIRMED | S02 p.1: "Sealed and Signed Topographical Survey prepared by a Registered BC Land Surveyor within 6 months of application" | — | ok |
| DEMO-006 | CONFIRMED | S02 p.1: "Erosion and Sediment Control Plans for during and after demo, include Confirmation of Commitment Letter" | — | ok |
| DEMO-007 | CONFIRMED | S02 p.1: "Scope of Work signed by both owner & demolition contractor" | — | ok |
| DEMO-008 | CONFIRMED | S02 p.1: "Full Demolition Permit Fee + $25,000 Damage Deposit"; S06 p.6 "$2,015.00" | — | ok |
| DEMO-009 | CONFIRMED | S05 p.48 s.16.2: "provide ... a vacancy date; pay all applicable capping and inspection chamber installation fees" | — | ok |
| DEMO-010 | CONFIRMED | S05 p.49 s.16.7: "shall not issue a Demolition Permit for a property listed on the ... Heritage Register until a Building Permit ... issued" | — | ok |
| DEMO-011 | NEEDS-STAFF | S11 p.1: survey "mandatory for renovations"; abatement after "a demolition, building, or trade permit is issued"; S05 p.58 s.20.3(d) moves only | No District source requires a survey with a separate demolition application (Q-HAZ-1). | ok |
| DEMO-012 | CONFIRMED | S05 p.49 s.16.4(g): "submit a declaration ... that the demolition debris has been disposed of in accordance with all applicable regulations" | — | ok |
| DEMO-013 | CONFIRMED | S05 p.48-49 s.16.4(a): "backfill the site and make the site level"; s.16.5 conditions may be waived if a BP is issued | — | ok |
| DEMO-014 | CONFIRMED | S02 p.1: "within 15 m of the top bank of a Creek or Watercourse ... will require an Environmental Development Permit" | — | ok |
| DEMO-015 | CONFIRMED | S05 p.51 s.17.10: "Every demolition Permit is valid for a maximum period of 6 months" | — | ok |
| BP-MFC-001 | UNSUPPORTED | Only W-14 snippet. S05 p.30 s.11.2(a) requires "a completed application form" but not the listed fields | Form content unverified; download W-14. | ok |
| BP-MFC-002 | CONFIRMED | S04 p.1: "mandatory for Building Permit applications where new multi-family housing units are proposed ... agree to update the Housing Form" | — | ok |
| BP-MFC-003 | CONFIRMED | S05 p.33 s.11.2(k) "a subsurface investigation report"; (q) "illustration of any slopes ... that exceed 30%" | — | ok |
| BP-MFC-004 | CONFIRMED | S05 p.34 s.11.3(f): "a site disclosure statement when required under the Environmental Management Act"; S06 p.14 "$100.00" | — | Staff discretion; show as may-be-requested. |
| BP-MFC-005 | CONFIRMED | S05 p.36 s.11.5: "two or more Buildings ... aggregate total more than 1000 square metres; ... four or more dwelling units" | — | Needs `ans.building_count`, aggregate GFA. |
| BP-MFC-006 | CONFIRMED | S05 p.24 s.9.3(b): "common egress systems ... and requires the use of firewalls"; (d) inspector "site conditions, size or complexity" | — | Needs `ans.common_egress_firewalls`; (d) not codeable. |
| BP-MFC-007 | CONFIRMED | S05 p.23 s.9.2: "they must also provide proof of professional liability insurance" | — | ok |
| BP-MFC-008 | CONFIRMED | S05 p.27 s.10.5(c): "at least once every 30 days ... submit ... a written progress report"; S06 p.6 fn 4 "5% to a maximum of $10,000" | — | ok |
| BP-MFC-009 | CORRECTED | S24 p.5 s.4.3.2: exempt if it "received its occupancy permit prior to the date this Bylaw came into force"; s.4.3.3 "no more than three storeys ... no more than 400" | Added s.4.3.2 (buildings occupied before 2021-12-13 are exempt, so alterations to existing buildings are out of scope) and s.4.3.1 (written exemption). Rest of exemption list confirmed. | Needs `ans.total_floor_area_m2`, `ans.height_m`, construction-material answers. |
| BP-MFC-010 | CONFIRMED | S23 p.4: "A Fire Department-Specific site plan drawing is required in the Code Compliance drawing set" | — | "complex building" undefined. |
| BP-MFC-011 | CONFIRMED | S22 p.26 s.9.2: "All premises, not including single family dwellings, with a ... fire alarm or an automatic fire sprinkler system, must install a Fire Department Lock Box" | — | ok |
| BP-MFC-012 | CONFIRMED | S06 p.7: "For an additional or new building for multi-family, commercial ... $5,000.00 Or 0.75% ... maximum of $20,000.00" | — | ok |
| BP-MFC-013 | CONFIRMED | S06 p.80: "0.11% of the value of the work ... or $150, whichever is greater ... due and payable at the time of building permit issuance" | — | ok |
| BP-MFC-014 | CONFIRMED | S09 p.2 Tab 7: "Technical Safety BC ‐ Gas Approval; Technical Safety BC ‐ Electrical Approval"; Tab 8 "Electrical Operating Permit (for service exceeding 250Kva)" | — | ok |
| BP-MFC-015 | CORRECTED | S23 p.2: "Fire Safety Plan and Pre-Incident Fire Plan produced by a professional fire safety planner ... as per ... Part 7.20 – 7.22"; S06 p.79 $175 | Trigger was "before occupancy" (a timing, not a condition). Set to: building required by the Fire Code to have a Fire Safety Plan (S22 p.19 s.7.20: assembly/care/detention, fire-alarm buildings, etc.). | ok |
| BP-MFC-016 | CONFIRMED | S05 p.26 s.9.8: "Permit fee is reduced by 5% ... up to a maximum reduction of $500.00" | — | ok |
| BP-MFC-017 | CONFIRMED | S09 p.2 Tab 8: "Acceptance from Planning Department to conduct Final Building Inspection (email confirmation acceptable)" | Source lists it for all complex buildings (with N/A box), not only DP sites. | ok |
| BP-MFC-018 | CONFIRMED | S20 p.7 def. (b): "new residential or commercial building ... any tree 20 cm DBH or greater" | — | ok |
| BP-MFC-019 | UNSUPPORTED | Only W-15 snippet; no downloaded source mentions strata approval for building/EL permits | Download the multi-family page. | ok |
| BP-MFC-020 | CONFIRMED | S05 p.59 s.23.1(d): "letter of assurance from an engineer"; s.23.4 "without an encroachment agreement" | — | ok |
| BP-TI-001 | CORRECTED | S05 p.30 s.11.2(a): "a completed application form, in the form established by the Manager of Permits and Inspections" | Re-sourced to S05 s.11.2(a)/11.4(a); the specific Commercial & MF form (W-14) remains unverified. | ok |
| BP-TI-002 | CONFIRMED | S11 p.1: "mandatory for renovations in all buildings constructed prior to 1990" | — | ok |
| BP-TI-003 | CONFIRMED | S06 p.8: "For tenant improvements $500.00 Or 0.75% ... maximum of $1,000.00" | — | ok |
| BP-TI-004 | CONFIRMED | S28 p.1: "North Shore Health Department approval has been received (if applicable) ... Schedules C-A and C-B from all consultants" | — | ok |
| BP-TI-005 | CONFIRMED | S28 p.1: "Business Licence will only be issued once approval of completion of tenant improvements is received" | — | ok |
| BP-TI-006 | CONFIRMED | S05 p.19 s.7.1(n): "changing the use or occupancy of a Building"; S06 p.7 "Occupant Load Confirmation $225.00" | — | `ans.change_of_use` not in vocabulary; add it. |
| BP-OTH-001 | CONFIRMED | S05 p.58 s.20.3(d): "hazardous assessment and clearance letter for the demolition of any existing on-site Construction for buildings constructed prior to 1990" | — | ok |
| BP-OTH-002 | CONFIRMED | S05 p.36 s.11.14(g): "security ... for 10% of the value of the Temporary Building" | Also: permit max 9 months (s.11.13(a)). | ok |
| BP-OTH-003 | CONFIRMED | S05 p.19 s.7.1(e)-(m): "constructing a masonry fireplace ... installation or Alteration of a fuel-fired appliance" | — | ok |
| BP-OTH-004 | CONFIRMED | S05 p.50 s.17.15(e): "confirming that ownership of and right to use the plans, including traffic management plans and stormwater management plans" | — | ok |
| BP-OTH-005 | CONFIRMED | S05 p.53 s.17.27: "will not be issued unless ... paid ... inactive Construction site fees, and has replenished ... deposits" | — | ok |
| BP-OTH-006 | CONFIRMED | S05 p.51 s.17.11(a): "Major Construction Project, once without charge"; S06 p.7 "50% ... for each subsequent extension ... not less than $500.00" | — | ok |
| BP-OTH-007 | CONFIRMED | S05 p.34-35 s.11.6(d): "prior to and after the placement of concrete for Foundations ... show the elevation" | — | ok |
| EL-001 | CONFIRMED | S07 p.1: "MyDistrict Access Code: _ _ _ _ _ _ (4-6 digits) ... MAIN SERVICE OVERHEAD UNDERGROUND" | — | ok |
| EL-002 | CONFIRMED | S07 p.1: "Contractor's valid Business Licence must be obtained before Permit can be issued" | — | ok |
| EL-003 | CONFIRMED | S05 p.45 s.15.2(d): "an electrical contractor authorization and declaration of compliance in the form established by the Building Inspector" | — | ok |
| EL-004 | CONFIRMED | S07 p.1: "HEAT PUMP/GENERATOR/ACUNIT/EVCHARGER ... Site plan required showing equipment location" | — | ok |
| EL-005 | CONFIRMED | S07 p.1: "A Load Calculation Form must be submitted along with application for an EV Charger" | — | ok |
| EL-006 | CONFIRMED | S07 p.1: "should be based on 4% of the Building Permit construction value. Low voltage 0.25% to 0.50% ... No final inspections until ... upgraded" | — | ok |
| EL-007 | CONFIRMED | S05 p.45 s.15.4: "may be issued to an Owner for work on their own home where ... section 17 of the Electrical Safety Regulation are met" | — | ok |
| EL-008 | CONFIRMED | S07 p.1: "You must contact B.C. Hydro for service location and feed ... and notify the District's Electrical Department" | — | ok |
| EL-009 | CONFIRMED | S05 p.45 s.15.3: "may only be issued to qualified persons in accordance with the Safety Standards Act" | — | ok |
| EL-010 | CONFIRMED | S09 p.2 Tab 8: "Electrical Operating Permit (for service exceeding 250Kva)"; S06 p.8 annual operating permits | — | ok |
| EL-011 | NEEDS-STAFF | S11 p.1: "These requirements must be met to obtain renovation permits and inspections"; survey "mandatory for renovations" | Whether trade-only permits trigger the survey is not stated (Q-HAZ-2). | ok |
| EL-012 | UNSUPPORTED | Only W-15 snippet | Download multi-family page. | ok |
| EL-013 | NEEDS-STAFF | S06 p.11: "Development Permit Exemption review ... $705.00 ... waived where the work is for public art; public realm enhancements and heat pumps" | Inference only (Q-DP-3). | ok |
| MECH-001 | CONFIRMED | S05 p.44 s.14.2(a): "the number and type of fixtures, heating capacity and/or the number of fire sprinkler heads" | — | ok |
| MECH-002 | CONFIRMED | S05 p.44 s.14.2(b): "plans for commercial or multi-family installations" | — | ok |
| MECH-003 | CONFIRMED | S05 p.44 s.14.2(c): "a Letter of Assurance for Part 3 Buildings unless exempted by the Building Inspector" | — | ok |
| MECH-004 | CONFIRMED | S05 p.44 s.14.2(e): "calculations and a Certificate of Design for all hot water heating installations ... (TECA) standards" | — | Needs `ans.hot_water_heating` answer. |
| MECH-005 | CONFIRMED | S05 p.44 s.14.2(g): "evidence of trade qualification where required by Provincial legislation" | — | ok |
| MECH-006 | CONFIRMED | S05 p.45 s.14.9: "A plumbing Permit may be issued to an Owner for work on their own home provided proof of competency" | — | ok |
| MECH-007 | CONFIRMED | S05 p.45 s.14.10: "must obtain a Drainage Permit for ... drain tile, Foundation dampproofing, Building sanitary and storm sewers and on-site Building water service lines" | — | ok |
| MECH-008 | CONFIRMED | S05 p.45 s.14.3: "must be designed and certified by a professional engineer ... double ring infiltrometer" | — | ok |
| MECH-009 | CONFIRMED | S05 p.45 s.14.6: "No person shall connect a storm drain to the municipal sanitary sewer system" | — | ok |
| MECH-010 | CONFIRMED | S05 p.19 s.7.1(i): "installation and Alteration of backflow preventers in lawn sprinkler systems"; p.46 s.14.11(e) | — | ok |
| SPR-001 | CONFIRMED | S05 p.44 s.14.1: "Mechanical Permits include Plumbing, Fire Sprinkler, Drainage and Hot Water Heating Permits" | — | ok |
| SPR-002 | CONFIRMED | S05 p.25 s.9.3(k): "(i) new sprinkler system; (ii) adding, relocating, or removing 21 or more sprinkler heads" | — | Most limbs need extra answer fields. |
| SPR-003 | UNSUPPORTED | S05 p.44 s.14.2(b) requires plans only "for commercial or multi-family installations"; "all sprinkler permits" rests on W-17 snippet | Unsupported as written; supported only for commercial/MF (MECH-002) and RP cases (SPR-002). | ok |
| SPR-004 | CONFIRMED | S23 p.2: "Prior to construction proceeding above grade, a water supply must be connected to the fire suppression system" | — | ok |
| SPR-005 | CONFIRMED | S09 p.2 Tab 6: "Material and Test Certificate – Aboveground Piping; ... Underground Piping" | — | ok |
| GAS-001 | CONFIRMED | S05 p.7: "Permit ... includes a Building Permit, Plumbing Permit, Drainage Permit, Sprinkler Permit, Hot Water Heating Permit, Pool Permit, or Electrical Permit"; S09 p.2 TSBC Gas Approval | District-side evidence confirmed; TSBC jurisdiction page itself not verifiable here. | ok |
| GAS-002 | NEEDS-STAFF | S05 p.19 s.7.1(m): "installation or Alteration of a fuel-fired appliance" requires "a Permit" | Conflicts with no District gas permit type (Q-GAS-1). | ok |
| GAS-003 | CONFIRMED | S05 p.61 s.28.1: "shall not be reconnected ... until ... applied ... for a special safety inspection" | — | ok |
| PRE-WF | CORRECTED | S29 p.4 (A-4): "THAT proposed ... Bylaw No. 5375, 2025 be read a second time as modified" — a recommendation; S30 p.4 "Guidelines established for new developments" | Removed the claim that 5375 "received 2nd and 3rd reading": the agenda only recommends it. Added S30 p.4 (100 m forest-interface buffer; guidelines for new developments). New-dwelling scope still snippet-based (Q-DP-1, Q-DP-2). | ok |
| PRE-FS | CONFIRMED | S06 p.15: "foreshore protection where only site work ... $890.00 ... all other cases (includes construction of habitable space) $2,770.00"; S20 p.6 FPA "within 15 metres" | — | ok |
| PRE-ENV | CONFIRMED | S20 p.9: WPA "land within 15 metres of the Top of a Watercourse Bank ... 5 metres ... for non-permanent"; S19 p.24 Sch. A "preferably 1:200 ... 1 metre contour" | — | ok |
| PRE-CREEK | CORRECTED | S31 p.3 s.1(b): "Creek Protection Area means the land within twenty-five (25) feet of the top of the bank"; p.4 s.5 needs Director of Operations permission | Page cites corrected (s.1(b) PDF p.3; s.3–7 PDF p.4–5). Fee is in Creeks Bylaw Sch. C (PDF p.14): $103 or 1% of estimated cost. Covenant is a s.215 LTA covenant plus indemnity (s.7). | Needs `ans.within_7_62m_creek_top_of_bank`. |
| PRE-CH | NEEDS-STAFF | S06 p.14: "Development Permit under OCP Designation BF-B 3.1 (detached secondary suite) ... $3,025.00 ... $5,640.00" | Fees confirmed; trigger (1 storey+basement / 2 storeys / variance) only from unverified W-9 snippet. | ok |
| PRE-DUP | NEEDS-STAFF | S06 p.14: "DEVELOPMENT PERMIT UNDER OCP DESIGNATION BF-B11 (DUPLEXES) ... $4,460.00 ... $6,100.00" | Trigger inferred (Q-DP-4). | Needs parcel DPA attribute for BF-B11. |
| PRE-FC | CORRECTED | S19 p.14 s.19.2 table: "BF-B4, B5, B7, B8, B9, B10, B12, B13, B14, BF-C3, C5, C6, C8, C9, C10, BF-B3.2, BF-B3.3" | Citation was s.19.16–19.23 (mostly unrelated delegations). Now s.19.2 table + s.19.16. Area list corrected: B12–B14 and B17 (not B12–B17); add BF-B3.2, B3.3, C3, C5, C6, C8–C10. | ok |
| PRE-HER-REG | CONFIRMED | S05 p.49 s.16.7: "shall not issue a Demolition Permit for a property listed on the ... Heritage Register until a Building Permit ... issued" | HAP-for-designated part remains inference. | `parcel.heritage_status` enum has no `designated` value; add it or drop the clause. |
| PRE-HER-LC | CONFIRMED | S21 p.2: "exempt ... ii. demolition of an existing building or structure ... iv. ... floor area increase of less than 10%" | — | ok |
| PRE-DVP | CONFIRMED | S19 p.19 s.19.21.1(a): "for a single-family site ... siting, size and dimensions of buildings or structures, or off-street parking"; S06 p.16 $5,640 / $2,255 | — | ok |
| PRE-BOV | CONFIRMED | S06 p.16: "Board of Variance $880.00 With $440.00 refunded if notification is prepared but the application does not proceed" | Step order (BP first) rests on W-4 snippet. | ok |
| PRE-TREE | CONFIRMED | S20 p.11 s.6.1: "No person shall cut any protected tree unless a tree cutting permit has been issued"; S06 p.17 $330 + $120 | — | ok |
| PRE-SOIL | CONFIRMED | S06 p.13: "Soil Permit Fee $1,125.00; Blasting Permit Fee $1,125.00; Rock-breaking Permit Fee $565.00 ... Damage Deposit $10,000.00" | — | Thresholds unknown (W-20); not codeable. |
| PRE-UL | CORRECTED | S19 p.15-16 s.19.10: "NE 6 (Sites with Difficult Terrain) ... may be issued by the Director if ... creation of 3 or fewer lots" | Added s.19.10 for NE6; citation now s.19.10, 19.14–19.15, 19.23. | ok |
| PRE-NEST | CONFIRMED | S20 p.12 s.6.3.7: "if the applicant receives all necessary federal and provincial permits prior to commencing tree work" | — | ok |
| F-BP-1 | CONFIRMED | S06 p.6: "$5,001.00 - $250,000.99 $150.00 Plus $14.70 for each $1,000.00 or part thereof over $5,001.00"; continuity checked | — | ok |
| F-BP-2 | CONFIRMED | S06 p.6: "Building Permit Application (all types) ... $150.00 Or 50% of the building permit fee, whichever is greater" | — | ok |
| F-BP-R1 | CONFIRMED | S06 p.6 fn 3: "solar energy system shall be the minimum building permit fee" | — | ok |
| F-BP-R2 | CONFIRMED | S06 p.6 fn 2: "repairs for water penetration damage to a multi-family residential building is reduced to 10%" | — | ok |
| F-BP-R3 | CONFIRMED | S06 p.6 fn 4-5: "reduced by 5% for Part 3 buildings to a maximum of $500 ... other than Part 3 ... maximum of $250" | — | ok |
| F-BP-R4 | CONFIRMED | S06 p.6 fn 6: "reduced by 10%, if a Passive House Institute Accredited Building Certifier provides a design stage assurance letter" | — | ok |
| F-BP-P1 | CONFIRMED | S06 p.6 fn 7: "doubled if the work is commenced prior to the issuance of the building permit, to a maximum of $10,000" | — | ok |
| F-LD-1 | CONFIRMED | S06 p.13: "Small scale application $565.00 Single-family and duplex ... Large scale application $1,130.00 All other"; p.6 fn 8 collected at BP application | — | ok |
| F-MISC-1 | CONFIRMED | S06 p.6: "Alternate Solution Review-First Review $585.00 ... Subsequent Revisions $415.00" | ID renamed from duplicate F-MISC. | ok |
| F-MISC-2 | CONFIRMED | S06 p.7: "Before permit issuance: the first revision is free ... After permit issuance: $150/hour" | ID renamed. | ok |
| F-MISC-3 | CONFIRMED | S06 p.7: "Re-Inspection Fee* $150.00+tax First re-inspection free, $150 for second ... $600 for fourth" | ID renamed. | ok |
| F-MISC-4 | CONFIRMED | S06 p.7: "25% of the permit fee for first and second extension, 50% ... each subsequent ... not less than $500.00" | ID renamed. | ok |
| F-MISC-5 | CONFIRMED | S06 p.7: "Digital Processing Fee $96.00" | ID renamed. | ok |
| F-MISC-6 | CONFIRMED | S06 p.7: "Optional Use of Credit Card ... 2.6% of the amount of deposit" | ID renamed. | ok |
| F-FIRE | CONFIRMED | S06 p.80: "0.11% of the value of the work ... or $150, whichever is greater" | — | ok |
| F-DEP-1 | CONFIRMED | S06 p.7: "multi-family, commercial, industrial, or institutional ... $5,000.00 Or 0.75% ... maximum of $20,000.00" | — | ok |
| F-DEP-2 | CONFIRMED | S06 p.7: "$2,500.00 Or 0.75% ... maximum of $20,000.00" | — | ok |
| F-DEP-3 | CONFIRMED | S06 p.8: "accessory buildings, sheds and similar minor permits ... $500.00 ... maximum of $2,500.00" | — | ok |
| F-DEP-4 | CONFIRMED | S06 p.8: "For tenant improvements $500.00 ... maximum of $1,000.00" | — | ok |
| F-DEP-5 | CONFIRMED | S06 p.7: "All demolition permits $25,000.00 For issuance of a demolition permit without a building permit" | — | ok |
| F-DEP-6 | CONFIRMED | S01 p.1: "Landscape Security $ ... (as per estimate supplied)" | — | ok |
| F-DEP-7 | CONFIRMED | S20 p.13 s.7.1.3: "$1,000 per replacement tree to a maximum of $10,000" | — | ok |
| F-DEP-8 | CONFIRMED | S05 p.36 s.11.14(g): "10% of the value of the Temporary Building" | — | ok |
| F-DEP-9 | CONFIRMED | S06 p.13: "Soil Removal or Deposition, Blasting, or Rock breaking Permit Damage Deposit $10,000.00" | — | ok |
| F-DEP-10 | CONFIRMED | S06 p.83: "A security deposit shall be required prior to commencement of any work. $5,000.00" (driveway crossings) | — | ok |
| F-DEMO-1 | CONFIRMED | S06 p.6: "Demolition of Accessory Building $150.00" | — | ok |
| F-DEMO-2 | CONFIRMED | S06 p.6: "Demolition of Single-Family or Duplex or Other structures $2,015.00" | — | ok |
| F-EL-1 | CONFIRMED | S06 p.8: "$1,001.00 - $10,000.99 $150.00 Plus $8.50 for each $100.00 or part thereof over $1000.00"; continuity checked | — | ok |
| F-EL-2 | CONFIRMED | S06 p.8 fn 1: "4% of the Building Construction Value ... 0.5% ... 0.25% ... declaration or sworn statement notarized" | — | ok |
| F-EL-3 | CONFIRMED | S06 p.8: "Temporary Construction Service $150.00" | — | ok |
| F-EL-4 | CONFIRMED | S06 p.8: "over 250kVA $290.00 Plus $0.96 per kVA ... to a maximum of $1820.00" | — | ok |
| F-EL-5 | CONFIRMED | S06 p.8 fn 2: "The Permit fee is doubled if the work is commenced prior to the issuance" | — | ok |
| F-PL-1 | CONFIRMED | S06 p.9: "Minimum Plumbing Permit Fee (0 to four Plumbing Fixtures) $150.00" | — | ok |
| F-PL-2 | CONFIRMED | S06 p.9: "More than four Plumbing Fixtures $150.00 Plus $31.00 for each additional Plumbing Fixture" | — | ok |
| F-PL-3 | CONFIRMED | S06 p.9: "Re-Pipe Residential Building $150.00 Plus $31.00 per unit" | — | ok |
| F-PL-4 | CONFIRMED | S06 p.9: "Pool/Spa/Hot Tub (supply and drainage) $150.00" | — | ok |
| F-DR-1 | CONFIRMED | S06 p.9: "Drain Tile (for Single-Family Dwellings and Duplex) $150.00" | — | ok |
| F-DR-2 | CONFIRMED | S06 p.9: "Roof Drainage including Rain Water Leaders (for Single-Family Dwellings and Duplex) $94.00" | — | ok |
| F-DR-3 | CONFIRMED | S06 p.9: "$150.00 Plus $31.00 for each 30 meter of portions thereof" | — | ok |
| F-DR-4 | CONFIRMED | S06 p.9: "$150.00 Plus $31.00 for each Rain Water Leader" | — | ok |
| F-DR-5 | CONFIRMED | S06 p.9: "Utility Services ... for each service $150.00 Plus $31.00 for each additional 30 meters" | — | ok |
| F-HW-1 | CONFIRMED | S06 p.9: "$150.00 Plus $3.65 for 1,000 BTU or part thereof of heating appliance input" | — | ok |
| F-SP-1 | CONFIRMED | S06 p.10: "Fire Sprinkler System $150.00 Plus $3.65 for sprinkler head" | — | ok |
| F-SP-2 | CONFIRMED | S06 p.10: "Standpipe System, Fire Hose Connection, Siamese ... $30.00 each device" | — | ok |
| F-PL-5 | CONFIRMED | S06 p.9 fn 3: "The permit fee is doubled if the work is commenced prior to the issuance" | — | ok |
| F-PL-6 | CONFIRMED | S06 p.9: "First re-inspection free, $150 for second ... $600 for fourth" | — | ok |

## Trigger-vocabulary gaps (for the engineers)

These fields are used, or needed, by triggers but are missing from the matrix "Trigger vocabulary":
- `ans.floor_area_m2` (BP-ACC-001), `ans.alteration_area_m2` (BP-SFD-012, BP-ALT-006), `ans.change_of_use` (BP-TI-006).
- `ans.total_floor_area_m2`, `ans.height_m` and construction-material answers (wood frame, metal cladding, Low-E glass) for the Radio Amplification exemptions (BP-MFC-009).
- Retaining-wall slope and parallel-wall spacing (BP-RW-002); sprinkler-scope flags beyond head count (SPR-002); `ans.hot_water_heating` (MECH-004).
- Street-encroachment, provincial-highway-access and health-approval answers (BP-ALL-018, BP-ALL-011).
- A `designated` value in `parcel.heritage_status` (PRE-HER-REG refers to it, but the enum has only register / lower_caulfeild_hca / none).
- A parcel DPA attribute for BF-B11 duplex and the form-and-character DPAs, if OCP Schedule ii can be mapped (PRE-DUP, PRE-FC).
- Creek Protection Area (7.62 m from top of bank) for the Creeks Bylaw (PRE-CREEK). It is separate from the 15 m NE13 question.

These triggers cannot be coded as they stand: "redevelopment" (BP-SFD-017), "where applicable" (BP-SFD-010), hazardous parcel in the inspector's view (BP-SFD-009 s.9.3(j)), "complex building" (BP-MFC-010), staff-determined items (BP-ALL-013, BP-MFC-004), and soil/blasting thresholds (PRE-SOIL).

## Method notes

- Page numbers in the matrix were checked as PDF page indexes. Apart from the corrections listed, they were accurate, including the printed-versus-PDF page offsets in S05 and S06.
- All fee amounts in S06 Schedule A (PDF p.6–17), Schedule F (p.79–80) and Schedule G driveway crossings (p.83) were matched. The tier bases of the building-permit and electrical formulas were recomputed and are continuous.
- Rows that also cite a W-x snippet were judged only on their downloaded-source support. A snippet is never counted as support.

## Re-verification 2026-12-06

Scope: the 41 rows marked PENDING-REVERIFY after Jac provided S32–S35. The four PDFs were copied from the project share to a scratch folder; all four sha256 values match `sources.md`. Text was extracted with `pdftotext -layout`, AcroForm fields were listed with pypdf, and word positions on S32 were checked with `pdftotext -bbox`. The researcher's reasoning was not relied on. Page numbers are PDF page numbers.

**Counts:** 36 CONFIRMED, 5 CORRECTED, 0 UNSUPPORTED, 0 NEEDS-STAFF (open questions already logged as Q-GEN-1, Q-HAZ-3, Q-MFC-1 to -8 stay open).

| Row | Verdict | Evidence (quote, page) | Fix |
|---|---|---|---|
| BP-ALL-001 | CONFIRMED | S32 p.1: "THE PERMIT APPLICATION FEE IS NON-REFUNDABLE / THIS APPLICATION IS VOID IF A PERMIT IS NOT OBTAINED WITHIN 6 MONTHS"; signed by "Applicant" | — |
| BP-ALL-002 | CONFIRMED | S32 p.2 §1(e): "Title Search – 2 sets issued within the last 30 days, must include: copies of all covenants, easements, rights of way" | — |
| BP-ALL-003 | CONFIRMED | S33 p.1: "All Registered Owners must sign. For corporate ownership, a Corporate Search must be submitted showing proof of signing authority." S32 p.1 roles include Tenant | — |
| BP-ALL-004 | CORRECTED | S05 s.11.2(b), PDF p.30: Part 3 application "must include … the Owner's Acknowledgement of Responsibility and Undertaking" (no work-type limit); S34 p.1 Agent "must be a signing officer of a company" | Part 3 trigger widened from new/addition to every Part 3 BP; BP-TI added; Part 3 TI confidence medium |
| BP-ALL-015 | CONFIRMED | S32 p.2 §2(e): "DWV Alternative Solutions Application Forms, if applicable" | — |
| BP-ALL-016 | CONFIRMED | S32 p.2 §1(d): "Homeowner Protection Office – New Home Registration Form (if applicable: required at time of permit pick-up)" | — |
| BP-ALL-019 | CONFIRMED | S32 p.1: "I understand a hazmat survey is required for renovations in pre-1990 buildings and I will submit this before permit issuance." (checkbox field present) | — |
| BP-ALL-026 | CONFIRMED | S32 p.2 §2(e): "Construction Fire Safety Plan (C-FSP) containing written procedures to address: protection of life and property, emergency procedures" | — |
| BP-ALL-028 | CORRECTED | S35 p.1: "will be submitted to the District of West Vancouver Permits and Inspections Department prior to scheduling any site inspections" | Reworded: S35 does not expressly allow post-issuance submission; it only sets an inspection deadline |
| BP-MFC-001 | CONFIRMED | S32 p.1: "BCBC Occup Class A1 A2 A3 A4 B1 B2 B3 C D E F1 F2 F3"; "MyDistrict Access Code: (4-6 digits)"; office-use "LUC/DVP/DP/EDP/WDP" | — |
| BP-MFC-003 | CONFIRMED | S32 p.2 §2: "4 Sets – Size 24" x 36" maximum, except survey; all drawings correctly addressed" | — |
| BP-MFC-004 | CONFIRMED | S32 p.2 §2(d) lists Landscape and Grading Plan, Stormwater Management Plan, Traffic Management Plan, Civil Offsite Service Drawings | — |
| BP-MFC-007 | CONFIRMED | S32 p.2 §3: "DWV Declaration of Insurance Coverage (Schedule C) for each consultant/discipline" | — |
| BP-MFC-019 | CONFIRMED | S32 p.2 §3: "Strata approval letter" (first drawing-list item; strata condition is flagged as inferred) | — |
| BP-MFC-021 | CONFIRMED | S32 p.2 §2: "4 Sets – Size 24" x 36" maximum, except survey" | — |
| BP-MFC-022 | CONFIRMED | S32 p.2 §2(a): "Prepared by a Land Surveyor registered with ABCLS. Certify with original seal or stamp within 6 months of application date" | — |
| BP-MFC-023 | CONFIRMED | S32 p.2 §2(b): "Minimum scale: 1:100 … Setbacks must be shown perpendicular to property lines, and must be in meters" | — |
| BP-MFC-024 | CORRECTED | S32 p.2 §2(c): "(Schedule L)" and its tick-box are in the "Schedule B" column of the Landscaping line (bbox x≈252–310) | Landscaping takes a Schedule L in place of Schedule B; label guidance revised |
| BP-MFC-025 | CONFIRMED | S32 p.2 §2(d): "Landscape and Grading Plan prepared by a Landscape Architect registered with BCSLA" | — |
| BP-MFC-026 | CONFIRMED | S32 p.2 §2(d): "Stormwater Management Plan prepared by a Professional Engineer registered with EGBC"; S13 p.1 "new single-family home or duplex" | — |
| BP-MFC-027 | CONFIRMED | S32 p.2 §2(d): "Erosion and Sediment Control prepared by a Professional Engineer registered with EGBC" | — |
| BP-MFC-028 | CONFIRMED | S32 p.2 §2(d): "Traffic Management Plan"; S16 p.1 "mandatory for all new homes or alterations having a value exceeding $500,000" | — |
| BP-MFC-029 | CONFIRMED | S32 p.2 §2(d): "Civil Offsite Service Drawings prepared in compliance with MMCD and DWV Engineering Standard" | — |
| BP-MFC-030 | CONFIRMED | S32 p.2 §2(d): "Excavation, Shoring, and Piling Drawings … Include legal documents to address underpinning and tower crane erection" | — |
| BP-MFC-031 | CONFIRMED | S32 p.2 §2(d): "Flood Hazard Assessment Report prepared by a Qualified Professional, if applicable" | — |
| BP-MFC-032 | CONFIRMED | S32 p.2 §2(e): "DWV Building Code and Zoning Summary Sheet" | — |
| BP-MFC-033 | CONFIRMED | S32 p.2 §2(e): "Code Report" (no author or content stated) | — |
| BP-MFC-034 | CORRECTED | S32 p.2 §2(e): "DWV Design Intent Letter DWV Verification Report Part 3 Energy Design Report"; S05 s.26.5, PDF p.60: report provided "at the rough-in framing inspection" | Note added on the S05 s.26.5 timing and s.26.3–26.4 step levels |
| BP-MFC-035 | CORRECTED | S32 p.2 §2(e): "natural gas fired peak demand heating equipment is appropriately sized to augment the primary low carbon system under peak demand conditions" | "sized only to augment" → "appropriately sized to augment"; noted identical S05 s.2.1 definition (PDF p.6) |
| BP-MFC-036 | CONFIRMED | S32 p.2 §2(e): "Geotechnical Report prepared by a Professional Engineer registered with EGBC" | — |
| BP-MFC-037 | CONFIRMED | S32 p.2 §2(e): "Development Permit Compliance Letter (original seal and signature) from the Architect … Cloud changes on the plans to reference the checklist" | — |
| BP-MFC-038 | CONFIRMED | S32 p.2 §2(e): "Vancouver Coastal Health construction permit letter/stamped plans (2 sets), if applicable … food handling, recreational, personal service, and daycare" | — |
| BP-MFC-039 | CONFIRMED | S32 p.2 §2(e): "Metro Vancouver grease interceptor compliance letter. Pojects installing and connecting fixtures to a grease interceptor"; §3 "MV 604-432-6200" | — |
| BP-MFC-040 | CONFIRMED | S32 p.2 §2(e): "11" x 17" floor plans of each level with the type of development (defined by Regional Transportation DCC Bylaw)" | — |
| BP-MFC-041 | CONFIRMED | S32 p.2 §2(e): "Architect to provide specifications of wall assemblies and STC ratings not outlined in the BCBC" | — |
| BP-TI-001 | CONFIRMED | S32 p.2 §3: "Note: This may not be a complete list. Further review of the application, drawings or documents may reveal additional requirements" | — |
| BP-TI-002 | CONFIRMED | S32 p.1: "I understand a hazmat survey is required for renovations in pre-1990 buildings and I will submit this before permit issuance." | — |
| BP-TI-007 | CONFIRMED | S32 p.2 §3: "Minimum scale: 1:50 … Location of exits and paths of travel … Location of emergency lighting and exit signage" | — |
| BP-TI-008 | CONFIRMED | S32 p.2 §3: "Part 9 buildings designed with common egress systems and firewalls BCBC 2018 Subsection 2.2.7., and buildings requiring an architect per the Architects Act" | — |
| BP-TI-009 | CONFIRMED | S32 p.2 §3: "DWV Building Code Classification Summary Sheet" | — |
| BP-TI-010 | CONFIRMED | S32 p.2 §3: "Registered Professional drawings sealed and signed, Schedule B Letters of Assurance, and DWV Declaration of Insurance Coverage (Schedule C)" | — |

### form-fields.md check (S32–S35 against the field list)

Every applicant-facing field on S32 p.1, S33, S34 and S35 is listed; the S32 AcroForm (no field is flagged required) and S01 comparison rows A29–A37 match the sources. Fixes applied, marked *Verifier*:
- §2: the list of matrix rows covering the S32 p.2 checklist omitted BP-ALL-001, -004, -015, -019, -026 and BP-MFC-007; added.
- §2: "Two items carry a count" was incomplete; the VCH stamped plans ("2 sets") and the 11"×17" DCC floor plans are also counted or formatted items.
- B4: the S33 PDF has printed blanks but no fillable fields for agent phone and email (it also has a duplicate overlapping set of fields); noted.
- C9 added: S34 (and S33) carry the FOIPPA collection notice.
- No wrong fields were found. The S32 hazmat checkbox (field "Check Box31") sits directly after the acknowledgement sentence, which confirms A8 is an applicant checkbox, not an office-use box.

## Re-verification batch 2 (2026-12-06)

Independent check of the rows marked PENDING-REVERIFY after batch 2 (S36–S71). Each was read against `/tmp/forms2/` (pdftotext; S65 rendered to an image; S70 OCP text cited by its printed "Page N" markers; S55 cited by PDF page). Spot-checked sha256 for S38, S55, S56, S66, S69: all match `sources.md`. Verdicts are in the `Verified` column of `requirements-matrix.md` ("(batch 2, 2026-12-06)"); fixes are applied in place and marked *Verifier*.

| Row | Verdict | Evidence (quote, page) | Fix |
|---|---|---|---|
| BP-ALL-009 | CONFIRMED | S38 p.1: "Permits & Inspections Department – Pre-review for Board of Variance"; S01 p.1 "BOV Yes No DVP Yes No … submit the SUMMARY OF ZONING VARIANCES FORM" | — |
| BP-ALL-015 | CONFIRMED | S63 p.1: "Any person may apply for an Alternative Solution … Four (4) copies of an Alternative Solution report"; p.2 fees $545/$390 | — |
| BP-ALL-026 | CONFIRMED | S57 p.1: "Construction Fire Safety Plans will not be charged a review fee"; p.4 "required prior to the commencement of construction, alteration, or demolition" | — |
| BP-ALL-027 | CONFIRMED | S58 p.1: "shall cease at 3pm each day and a minimum two-hour fire watch is required"; p.2 exemptions "with a construction fire safety plan (if required)" | — (lifting also allows "at HIGH on the Fire Chief's discretion") |
| BP-ALL-029 | CONFIRMED | S65 (image): "These Alternative Solutions have now been completed and installed in a satisfactory manner"; S64 "before final inspection"; S63 p.2 "prior to Final Occupancy" | — |
| BP-ALL-030 | CONFIRMED | S69 p.2 §C2: "picked up within six months of application date … completed within eighteen months from the date of permit issuance" | — |
| BP-ALL-031 | CONFIRMED | S69 p.2 §C3: "valid West Vancouver or North Shore Inter-Municipal Business Licence to apply for a permit"; S46/S51 "before Permit can be issued" | — |
| BP-SFD-001 | CONFIRMED | S36 p.1: "mandatory for Building Permit applications where new single family, duplex, secondary suite and/or detached secondary suites dwelling units are proposed" | — |
| BP-SFD-010 | CORRECTED | S59 p.1 Smax row: "0.441 0.544 0.855 1.14 1.2 1.2" (A, B, C, D, E, Unknown) | D is 1.14, not 1.2; inferred letter case widened from A–C to A–D |
| BP-SFD-018 | CONFIRMED | S54 p.5–6 §5: "Where gravity flow is not possible a duplex pump system must be installed … sized and specified by a Professional Engineer … alarm panel" | — |
| BP-SFD-022 | CORRECTED | S01 p.2 §4: "for all new houses and major construction projects over $500,000 in value"; S16 p.1 "mandatory for all new homes or alterations having a value exceeding $500,000"; S05 s.2.1 MCP = "Construction Value exceeding $500,000" | "Clearly/unambiguous" toned down; bylaw definition supports the every-new-house reading; bylaw has no such rule itself. Rule kept, medium for new house < $500k, Q-LD-2 stays |
| BP-SFD-036 | CONFIRMED | S39 p.1: "THIS CHART IS FOR GENERAL REFERENCE ONLY … The Zoning Bylaw MUST ALWAYS be consulted"; "Updated November 21, 2022" | — (RS6 parking prints "n/a") |
| BP-SFD-037 | CONFIRMED | S59 p.1: "Ground Snow Load Calculations over 360 meters: Ss (kPa) = - 5.86 + (0.0336 x Elevation…)"; "Revised March 2025" | — |
| BP-CH-001 | CONFIRMED | S36 p.1: "Detached Secondary Suite Only (Complete Section C)"; Section A has a "Detached secondary suite" line | — |
| BP-CH-002 | CONFIRMED | S70 BF-B 3.1 (Coach House Guidelines p.3): "applicable to: coach houses that are two storeys (with or without basement) and one storey plus basement; and coach houses requiring a zoning variance" | — |
| BP-SS-002 | CONFIRMED | S36 p.1: "Secondary Suite Only (Complete Section C)" | — |
| PRE-WF | CORRECTED | S70 printed p.81: "i. Subdivision of land, including alteration of land; or ii. … new Single or MultiFamily Dwelling, Duplex, or Detached Secondary Suite, with habitable space"; exemption: "covenant registered on title under Section 219 … Wildland Fire Management Requirements" | Trigger reworded: "alteration of land" is part of item i (subdivision); stand-alone land alteration not used as a trigger pending staff. Covenant exemption and no-additions finding confirmed |
| PRE-FS | CONFIRMED | S70 printed p.86: "2. Construction of, or alteration, or addition to a dwelling 3. … within 15 metres of the natural boundary of the ocean"; exemptions p.86–87 | — |
| PRE-ENV | CONFIRMED | S70 printed p.96: "iv. construction and maintenance activities carried out outside of 15 metres of top of watercourse bank or edge of wetland" | — |
| PRE-CH | CONFIRMED | S70 BF-B 3.1 p.3: exempt if "a one storey coach house without a basement that is zoning compliant" or "renovation or small addition … no material change" | — (heading says "in Existing Neighbourhoods") |
| PRE-DUP | CONFIRMED | S70 printed p.29: "duplex areas as defined and illustrated by the Duplex Development Permit Area Designation Maps BF-B 11 (1 through 3 inclusive)"; S06 "OCP Amendment to add a site to the Duplex DPA" $5,570 | — |
| PRE-FC | CORRECTED | S70 printed p.74 (BF-D1): "Category Local Government Act s. 488 (1)(a), (b), (e) and (f)"; exemption "iv. under s488 (1) (e) … single detached house or accessory buildings" | BF-D1 house exemption is from the (e) form-and-character element only. DPA list, BF-B8 (4 sites) and BF-C8 (8 sites) confirmed; BF-B3 Altamont is "for information purposes" only (correctly omitted) |
| PRE-HER-LC | CONFIRMED | S70 printed p.107: "An Alteration Permit shall not be required for: … demolition of an existing building or structure"; delegation list as stated | — |
| PRE-UL | CORRECTED | S70 printed p.100 (UL8): "Category … s.488 (1)(a), (b), (e) and (f)"; "v. under section s488 (1) (e) … single detached house"; p.94 NE6 "no subdivision application involved" | UL8 house exemption limited to (e). NE6 subdivision-only and NE5 no-exemption confirmed |
| PRE-SOIL | CORRECTED | S55 PDF p.7 s.5.1.2: "except Blasting or Rock-breaking … shown accurately on scaled drawings … Building Permit has been issued"; s.5.1.4 "does not exceed 1.2 metres; … or, for deposit of soil … fifteen percent" | Note added: s.5.1.4 conjunction ambiguous ("or,"); cumulative reading kept, staff to confirm. Fee $1,125 confirmed (S06) |
| PRE-ROCK | CONFIRMED | S55 PDF p.9 s.6.1.1: "(a) a total volume of 400m3 on lots less than 885m2 … (b) 600m3 on lots over and equal to 885m2 … (c) 800m3 on a new lot created by consolidating"; s.6.7 "up to a maximum of 15%" | — (s.6.5 crushing ban is "Excluding subdivision"; S06 also charges $100/m³ excess volume) |
| BP-SOL-001 | CONFIRMED | S43 p.1: "typically calculated based on the estimated value of the panel installation"; S06 PDF p.6 fn 3: "solar energy system shall be the minimum building permit fee" ($150) | — |
| BP-SOL-002 | CONFIRMED | S43 p.1: "Electrical Permit – required for Solar Photovoltaic Panel installation"; "no possibility of feedback into the grid" | — |
| BP-SOL-003 | CONFIRMED | S43 p.1: "Plumbing Permit – required for Solar Hot Water installation if any alteration to the plumbing system" | — |
| BP-SOL-004 | CONFIRMED | S43 p.1: "Schedule A if more than one Schedule B submitted"; "Structural drawings showing solar panel loads and anchoring details" | — |
| BP-SOL-005 | CONFIRMED | S43 p.1: "Electrical and Plumbing permits will not be issued prior to building permit issuance" | — |
| DEMO-003 | CONFIRMED | S37 p.1: "mandatory for Demolition Permit applications where existing multi-family units are proposed for demolition" (MF form now in hand) | — |
| DEMO-007 | CONFIRMED | S45 p.1: "To be signed by the Owner(s) or Owner's Agent and Demolition Contractor"; S05 s.16.3(e) "signed by the Owner and the Demolition Prime Contractor" | — |
| DEMO-012 | CORRECTED | S44 p.1: "I am the Builder/Contractor named on West Vancouver Demolition Permit Number"; "Receipts are attached (required)"; S02 p.1 "only the 'applicant' can submit" | Signer is the Builder/Contractor named on the permit (not necessarily the demolition contractor); S02 allows a Demolition Contractor applicant |
| DEMO-013 | CONFIRMED | S45 p.1: "within 15 days of demolition of the structure or removal of concrete footings & foundations"; S05 s.16.4(a) "immediately upon completion"; s.16.5 waiver | — |
| DEMO-016 | CONFIRMED | S37 p.1: tenure columns Owned … Co-op Housing; header "Total Number of New Units by Tenure" (copy error as noted) | — |
| DEMO-017 | CONFIRMED | S45 p.1: "We agree NOT TO EXCAVATE footings & foundations for new building unless a permit for new building has been issued"; "use the Performance Security and levy the property taxes" | — |
| EL-001 | CONFIRMED | S46 p.1: "Single Family / Multi Family / Commercial"; "Business Licence #: If Inter-Municipal please select"; "Is this an estimate only?" | — (S46 also prints "Site plan required showing equipment location" for heat pump/generator/AC/EV) |
| EL-002 | CONFIRMED | S46 p.1: "Contractor's valid Business Licence must be obtained before Permit can be issued … City of North Vancouver or District of North Vancouver" | — |
| EL-005 | CONFIRMED | S46: "A Load Calculation Form must be submitted along with application for an EV Charger"; S47 "Secondary Suite Wattage (at 65%)"; S48 p.2 "CEC 8-202(3)(a)" 100/65/40/25/10% | — |
| EL-010 | CONFIRMED | S50 p.1: "Annual Permits require above FSR information to be completed in full"; S06 PDF p.8 "$290.00 Plus $0.96 per kVA … maximum of $1820.00" | — |
| EL-014 | CONFIRMED | S49 p.1: "$145.00 up to 14 days / $425.00 up to 30 days"; "UNTIL THE ELECTRICAL PERMIT IS PROCESSED, FEES PAID AND GENERATOR INSPECTED"; S06 $150/$435/$1,155 | — |
| MECH-001 | CONFIRMED | S51 p.1: "TQ#"; fixture list; "Grease Interceptor"; "Sprinkler Head (new) / (relocated)"; "Input: ,000 BTU's"; drainage SFD tick boxes and commercial metres | — |
| MECH-002 | CONFIRMED | S51 p.1: "Schematic drawings are required for all commercial and multifamily units" | — |
| MECH-004 | CONFIRMED | S51 p.1: "Boiler Layout, Heat Loss Calculation, Certificate of Design, Project Reference Sheet" | — |
| MECH-005 | CONFIRMED | S51 p.1: "Contractor's valid Business Licence must be obtained before Permit can be issued"; "TQ#" | — |
| MECH-007 | CONFIRMED | S54 p.1: "drainage permit required to call for a dampproof inspection"; p.2 §3(a) "This permit must be in place to call a damp proofing inspection" | — |
| MECH-011 | CONFIRMED | S51 p.1: "Additional documents requirements for Geothermal Systems: P.Eng. Sched B & C, Insurance Declaration. For Ocean Systems an Environmental Coordinator approval is required" | — |
| MECH-012 | CONFIRMED | S52 checklists 1–4 "I hereby certify that the design and installation of the ventilation system complies with the 2012 B.C. Building Code"; no DWV source requiring them | — (stays low) |
| MECH-013 | CONFIRMED | S54 p.5 §5: "dry well approval must be obtained from the authority having jurisdiction before installation and an engineered design is required, complete with B-1, B-2 and C-B" | — |
| SPR-002 | CONFIRMED | S51 p.1: "Any installation with more than 20 new heads or 20 new and relocated heads, must provide drawings sealed and signed by a P.Eng. along with Schedule B" | — |
| SPR-003 | CONFIRMED | S51 p.1: "Sprinkler drawings are required for all sprinkler permits" | — |
| BP-MFC-008 | CONFIRMED | S61 p.1: "Are you aware of any contaminated soils on the property?"; S62 PDF p.4 §2.6 "The Development Permit must be approved"; p.6 §2.17 "minimum $1,000,000 per claim"; p.7 §2.19 "monthly site reviews" | — (S61 also has a Zone field) |
| BP-MFC-010 | CONFIRMED | S69 p.3 §D3: "Fire Department Site Plan Scale: 1/16" = 1'-0" (1:200) min. … Rollover curbs for all fire truck access routes" | — |
| BP-MFC-015 | CONFIRMED | S57 p.1: "$175.00 for the first two hours of review. After the first two hours, each additional hour will be charged at $175.00"; "Fire Safety Plan Box" | — |
| BP-MFC-019 | CONFIRMED | S69 p.1 §A5: "Strata Approval Letter, if applicable" | — |
| BP-MFC-027 | CONFIRMED | S60 p.2 §B3: "Erosion and Sediment Control complete with Confirmation of Commitment by ESC Supervisor"; S69 p.2 §B22 adds "Schedule B, and DWV Insurance Coverage Form" | — |
| BP-MFC-028 | CONFIRMED | S56 p.1: "submitted for acceptance by the Land Development Department prior to the issuance of a demolition/excavation/foundation/new construction permit"; p.3 "Traffic Report/Study completed by licensed Traffic Engineer/Planner" | — |
| BP-MFC-042 | CONFIRMED | S16 p.2 Part D: "typically only applies to commercial and major multifamily projects … site signage requirement must be satisfied prior to a building permit being issued" | — |
| BP-MFC-032 | CONFIRMED | S67 p.1: "BUILDING CODE AND ZONING SUMMARY SHEET … DP Adaptable Design Level … U/G Storage Garage 3.2.1.2." | — |
| BP-MFC-034 | CONFIRMED | S41 p.1: "To be submitted at time of Building Permit application, accompanied with Design Verification Report"; S42 p.1 "Energy Standard: NECB-2011 … ASHRAE 90.1-2010 … Energy Step Code" | — |
| BP-MFC-040 | CONFIRMED | S66 p.1: "A Building Permit will not be issued until the DCC is paid. If the amount owing is over $50,000, there is an option to pay 1/3 cash"; S69 §C4 three DCCs | — |
| BP-MFC-043 | CORRECTED | S60 p.1 items 9, 10, 13, 14: "Schedule CP-1 … Schedule CP-3 … CP Program Project Directory … DP Compliance Letter or Confirmation of Change Letter"; S62 appendix list PDF p.8, CP-1 PDF p.9 | S62 appendix page reference p.10 → p.8/p.9 |
| BP-MFC-044 | CONFIRMED | S69 p.2 §C1: "New developments require a unique municipal address. Prior to submitting a building permit application, email a site plan and floor plan(s)" | — |
| BP-MFC-045 | CONFIRMED | S60 p.2 §B8 and S69 p.2 §B27: "Works and Services Agreement" | — |
| BP-MFC-046 | CONFIRMED | S69 p.2 §C10: "must be applied for at the building permit stage … Issuance of Tree Permits will not be completed before the building permit is reviewed" | — |
| BP-MFC-047 | CONFIRMED | S69 p.1 §A7: "DWV BC Building Code Checklist (2018)"; S60 p.1 §7 "B.C. Building Code Checklist (EGBC/AIBC)" | — |
| BP-MFC-048 | CONFIRMED | S69 p.1 §A10: "BC Energy Step Code Part 9 Residential buildings: Design Verification Report (DWV form); BC Energy Compliance Report - Pre-construction; Energy Model Reports" | — |
| BP-MFC-049 | CONFIRMED | S69 p.2 §C9: "Sub-trade permits are taken out after the Building Permit issuance"; §C5 DP/DVP/rezoning "approved … prior to submission for Building Permit" | — |
| BP-TI-009 | CONFIRMED | S68 p.1: "BC BUILDING CODE CLASSIFICATION CODE SUMMARY SHEET … WASHROOM ANALYSIS … Universal Room reqd" | — |
| GAS-001 | CONFIRMED | S62 PDF p.6 §2.15: "The District does not issue trade permits for gas which are reviewed by Technical Safety BC" | — |

**Batch 2 totals:** 71 rows checked: 63 CONFIRMED, 8 CORRECTED, 0 UNSUPPORTED, 0 NEEDS-STAFF (open points stay in the existing staff questions Q-LD-2, Q-DP-1, Q-DP-7, Q-DEMO-1, Q-SFD-2, Q-MECH-3).

**Focus items:**
- *TMP "every new house":* kept. Neither S01 nor S16 is grammatically unambiguous, but Building Bylaw s.2.1 already defines a Major Construction Project as over $500,000, so S01's "all new houses and major construction projects over $500,000" most naturally covers every new house. The bylaw itself has no such rule. Medium confidence below $500k; Q-LD-2 open.
- *Wildfire DP:* trigger (new dwelling, duplex or detached suite with habitable space; subdivision) and the s.219 Wildland Fire Management covenant exemption confirmed (S70 printed p.81). "Alteration of land" is part of the subdivision item, not a stand-alone trigger; corrected.
- *Coach house (BF-B3.1), duplex (BF-B11, map-based), watercourse (NE13, 15 m), foreshore (NE2, 15 m):* triggers and exemptions confirmed word for word.
- *Form-and-character / Upper Lands:* the "single detached house" exemptions in BF-D1 and UL8 apply only to the s.488(1)(e) element; corrected.
- *Rock volume caps:* 400 m³ (< 885 m²), 600 m³ (≥ 885 m²), 800 m³ (lot consolidated after the bylaw), 45 m³ by splitting, +15% variance — confirmed (S55 PDF p.9–10).
- *DCC timing:* "A Building Permit will not be issued until the DCC is paid" (S66) — confirmed.
- *Demolition recycling report signer:* S44 declarant is "the Builder/Contractor named on … Demolition Permit"; corrected (not necessarily the demolition contractor).
- *Site class (S59):* Smax for Site Class D is 1.14, not 1.2; corrected.

### form-fields.md check, §7–§16 (batch 2 forms)

Checked §7 (S38), §8 (S36, S37), §9 (S41, S42), §10 (S44, S45), §11 (S46–S50), §12 (S51), §13 (S16, S54, S55), §14 (S61), §15 (S66), §16 (S64, S65) against the source text (S16 p.1 also rendered). Fixes applied, marked *Verifier*:
- §13 L4: S16 Part B gives the alternate/site supervisor only name, company (if different) and cell, and the owner name, cell, phone and email; the field list gave the alternate phone and email. Corrected.
- §10 H12: added that the S44 declarant is the "Builder/Contractor named on" the Demolition Permit.
- No other wrong or missing applicant fields found. Minor: S46 also prints "Site plan required showing equipment location" for heat pump/generator/AC/EV (already EL-004 via J7); S65 requires the professional seal outright, while S64 says "if applicable" (P5 lists both together).
