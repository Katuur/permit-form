import { expect, test } from '@playwright/test';
import {
  answer,
  answerRest,
  choosePermit,
  continueStep,
  declareAndDownload,
  fillApplicant,
  pageErrors,
  pickAddress,
  radio,
  start,
  uploadAllMissing,
} from './helpers';

test.afterEach(async ({ page }) => {
  expect(pageErrors(page)).toEqual([]);
});

test('new house on a wildfire lot: wildfire DP gate, demolition, package', async ({ page }) => {
  await start(page);
  await pickAddress(page, '4230 Rockridge Cres', '4230 Rockridge Crescent');
  const card = page.locator('#propcard');
  await expect(card).toContainText('RS3');
  await expect(card).toContainText('Wildfire hazard development permit area');
  await expect(card).toContainText('1979');
  await expect(card).toContainText('as of 2026-12-06');
  await expect(card.getByRole('link', { name: /RS3/ })).toHaveAttribute('href', /ZONING_BYLAW/);
  await continueStep(page, 'What are you applying for?');

  await choosePermit(page, 'BP', 'architect_designer');
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'new');
  await answer(page, 'demolish_existing', 'yes');
  await answer(page, 'demolition_structure', 'sfd');
  await answer(page, 'construction_value', '1850000');
  await answer(page, 'storeys', '2');
  await answer(page, 'building_floor_area_m2', '412');
  await answer(page, 'includes_secondary_suite', 'yes');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');

  await answer(page, 'variance', 'none');
  await answer(page, 'wildfire_covenant', 'no');
  await answer(page, 'rock_removal', 'none');
  await answer(page, 'energy_path', 'step_code');
  await answer(page, 'storm_outlet', 'sewer');
  await answer(page, 'geothermal', 'none');
  // Applicant walkthrough M8: who builds the new home.
  await answer(page, 'home_warranty_route', 'licensed_builder');
  await page.locator('#qf-registered_professionals input[value="structural"]').check();
  await answerRest(page);
  // The wildfire development permit appears as an approval needed first.
  await expect(page.locator('#aside')).toContainText('Wildfire');
  await continueStep(page, 'Who is involved?');

  await fillApplicant(page, { name: 'Alex Fraser', email: 'fraser@example.com', phone: '604-555-0188' });
  await page.getByRole('button', { name: 'Add another owner' }).click();
  await page.fill('#owner-1-name', 'Lee Fraser');
  // A new house: the Registered Professionals the scope needs are asked for, by discipline.
  const pros = page.locator('#professionals-block');
  await expect(pros).toContainText('Structural Registered Professional');
  await expect(pros).toContainText('Geotechnical Registered Professional');
  await page.fill('#pro-structural-name', 'Sid Structural');
  await page.fill('#pro-structural-company', 'Sid Engineering Ltd.');
  // Contractor optional for a building permit; the demolition is mentioned.
  await expect(page.locator('#contractor-block .why')).toContainText('recycling and disposal report');
  await expect(page.locator('#contractor-name')).not.toHaveAttribute('aria-required', 'true');
  // Applicant walkthrough M3: an architect applying is the architect by default.
  await expect(page.locator('#designer_is_applicant-0')).toBeChecked();
  await continueStep(page, 'Permits and documents');

  // Applicant walkthrough C1: the District form is written from the answers, not uploaded.
  const form = page.locator('#doc-application-form');
  await expect(form).toContainText('Included in your package');
  await expect(form.locator('input[type=file]')).toHaveCount(0);
  await expect(page.locator('#permit-list')).toContainText('Building permit');
  await expect(page.locator('#permit-DEMO')).toBeVisible();
  await expect(page.locator('#pre-PRE-WF')).toContainText('Must be approved before the permit is issued');
  await expect(page.locator('#pre-PRE-WF .badge.staff')).toBeVisible();
  await uploadAllMissing(page);
  await continueStep(page, 'Check and download');

  await expect(page.locator('#fees-h')).toContainText('Estimate');
  await expect(page.locator('#fee-label')).toContainText('Estimate only');
  const { manifest, fileName, entries } = await declareAndDownload(page, 'Jordan Tester');
  expect(fileName).toMatch(/^dwv-permit-application-4230-rockridge-crescent-\d{4}-\d{2}-\d{2}\.zip$/);
  expect(manifest.format).toBe('dwv-permit-package/1');
  expect(manifest.complete).toBe(true);
  expect(manifest.missingDocuments).toEqual([]);
  expect(manifest.parcel?.address_label).toBe('4230 Rockridge Crescent');
  expect(manifest.parcel?.wildfire_dpa).toBe(true);
  expect(manifest.answers.permit).toBe('BP');
  expect(manifest.answers.work).toBe('new');
  expect(manifest.answers.owners?.map((o) => o.name)).toEqual(['Alex Fraser', 'Lee Fraser']);
  expect(manifest.answers.professionals).toEqual({ structural: { name: 'Sid Structural', company: 'Sid Engineering Ltd.' } });
  const permits = manifest.evaluation.permits.map((p) => p.id);
  expect(permits).toEqual(expect.arrayContaining(['BP', 'DEMO', 'SPR']));
  expect(manifest.evaluation.prerequisites.map((p) => p.id)).toContain('PRE-WF');
  const docs = manifest.evaluation.documents.map((d) => d.id);
  expect(docs).toEqual(expect.arrayContaining(['owner-authorization', 'title-search', 'hazmat-survey']));
  expect(manifest.uploads.length).toBeGreaterThan(5);
  expect(entries).toContain('manifest.json');
  expect(entries).toContain('summary.html');
  expect(entries.some((e) => e.startsWith('uploads/title-search/'))).toBe(true);
  expect(entries).toContain('forms/S01-building-permit-application.html');
  expect(manifest.answers.designer?.name).toBe('Jordan Tester');
});

test('strata unit tenant improvement: unit search, tenant applicant, Part 3 TI documents', async ({ page }) => {
  await start(page);
  await pickAddress(page, '203-215 14th St', '203-215 14th Street');
  const card = page.locator('#propcard');
  await expect(card).toContainText('Strata lot');
  await expect(card).toContainText('AC1');
  await expect(card).toContainText('whole strata lot');
  await continueStep(page, 'What are you applying for?');

  await choosePermit(page, 'BP', 'tenant');
  await answer(page, 'building_type', 'commercial');
  await answer(page, 'work', 'tenant_improvement');
  await answer(page, 'code_part', '3');
  await page.locator('#qf-occupancy_classes input[value="D"]').check();
  await page.fill('#q-business_name', 'Ambleside Dental');
  await page.fill('#q-operation_type', 'Dental office');
  await answer(page, 'construction_value', '240000');
  await answer(page, 'built_pre_1990', 'yes');
  await page.locator('#q-hazmat_acknowledged').check();
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');

  await answer(page, 'variance', 'none');
  await answerRest(page);
  await continueStep(page, 'Who is involved?');

  await fillApplicant(page, { name: 'Owners of Strata Plan LMS 1234', kind: 'strata', email: 'council@example.com' });
  // Part 3 tenant improvement: a registered architect is required; the tenant is the applicant, so no tenant block.
  await expect(page.locator('#designer-block > legend')).toContainText('Architect');
  await expect(page.locator('#designer-block > legend')).toContainText('Required');
  await expect(page.locator('#tenant-block')).toHaveCount(0);
  await expect(page.locator('#strata-approval-note')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toContainText('Enter the name of the architect.');
  await page.fill('#designer-name', 'Ada Architect');
  await continueStep(page, 'Permits and documents');
  await expect(page.locator('#doc-ti-drawings')).toBeVisible();
  await expect(page.locator('#doc-strata-agm-minutes')).toBeVisible();
  await uploadAllMissing(page);
  await continueStep(page, 'Check and download');

  const { manifest, fileName } = await declareAndDownload(page, 'Jordan Tester');
  expect(fileName).toMatch(/^dwv-permit-application-203-215-14th-street-/);
  expect(manifest.complete).toBe(true);
  expect(manifest.parcel?.is_strata_unit).toBe(true);
  expect(manifest.parcel?.unit).toBe('203');
  expect(manifest.answers.applicant_role).toBe('tenant');
  expect(manifest.answers.tenant?.name).toBe('Jordan Tester');
  expect(manifest.answers.designer?.name).toBe('Ada Architect');
  expect(manifest.answers.owner_is_strata_corporation).toBe('yes');
  expect(manifest.answers.occupancy_classes).toEqual(['D']);
  const docs = manifest.evaluation.documents.map((d) => d.id);
  expect(docs).toEqual(expect.arrayContaining(['ti-drawings', 'strata-agm-minutes', 'owner-authorization', 'hazmat-survey']));
  expect(manifest.uploads.some((u) => u.requirementId === 'ti-drawings')).toBe(true);
});

test('demolition of a pre-1990 house: separate demolition permit with hazmat survey', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await expect(page.locator('#propcard')).toContainText('Built 1922');
  await continueStep(page, 'What are you applying for?');

  await choosePermit(page, 'DEMO', 'owner');
  await answer(page, 'demolition_structure', 'sfd');
  await answer(page, 'construction_value', '45000');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  await answerRest(page);
  await continueStep(page, 'Who is involved?');

  await fillApplicant(page, { name: 'Robin Owner', email: 'robin@example.com', phone: '604-555-0110' });
  // A separate demolition permit needs the demolition contractor; no designer is asked.
  await expect(page.locator('#contractor-block > legend')).toContainText('Demolition contractor');
  await expect(page.locator('#contractor-block .why')).toContainText('Required for demolition permits');
  await expect(page.locator('#designer-block')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toContainText('Enter the name of the demolition contractor.');
  await page.fill('#contractor-name', 'Nelson Demolition Ltd.');
  await page.fill('#contractor-licence', 'NS-IMBL-5521');
  await continueStep(page, 'Permits and documents');

  await expect(page.locator('#permit-DEMO')).toContainText('You are applying for this');
  await expect(page.locator('#doc-hazmat-survey')).toContainText('Needed before the permit is issued');
  await uploadAllMissing(page);
  // An optional before-issuance document can be uploaded now too.
  await page.locator('#file-hazmat-survey').setInputFiles({ name: 'Hazmat Survey (final).PDF', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n%%EOF') });
  await expect(page.locator('#doc-hazmat-survey .files')).toContainText('Hazmat Survey (final).PDF');
  await continueStep(page, 'Check and download');

  const { manifest, entries } = await declareAndDownload(page, 'Robin Owner');
  expect(manifest.complete).toBe(true);
  expect(manifest.answers.permit).toBe('DEMO');
  expect(manifest.answers.contractor).toEqual({ name: 'Nelson Demolition Ltd.', business_licence: 'NS-IMBL-5521' });
  expect(manifest.parcel?.year_built).toBe(1922);
  expect(manifest.evaluation.permits.find((p) => p.role === 'primary')?.id).toBe('DEMO');
  const docs = manifest.evaluation.documents.map((d) => d.id);
  expect(docs).toEqual(expect.arrayContaining(['demolition-application-form', 'housing-form-demolition', 'hazmat-survey', 'title-search']));
  expect(entries).toContain('uploads/hazmat-survey/01-hazmat-survey-final.pdf');
  expect(manifest.evaluation.nextSteps.map((n) => n.id)).toContain('demolition-recycling-report');
});

test('commercial C1 alteration: corporate owner, gas work pointer to Technical Safety BC', async ({ page }) => {
  await start(page);
  await pickAddress(page, '6665 Royal Ave', '6665 Royal Avenue');
  await expect(page.locator('#propcard')).toContainText('C1');
  await expect(page.locator('#unit-note')).toContainText('strata units');
  await continueStep(page, 'What are you applying for?');

  await choosePermit(page, 'BP', 'contractor');
  await answer(page, 'building_type', 'commercial');
  await answer(page, 'work', 'alteration_interior');
  await answer(page, 'code_part', '9');
  await page.locator('#qf-occupancy_classes input[value="E"]').check();
  await answer(page, 'construction_value', '120000');
  await page.locator('#q-hazmat_acknowledged').check();
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  // Applicant walkthrough M10: interior-only work does not ask the lot questions.
  await expect(page.locator('#qf-variance')).toHaveCount(0);
  await answer(page, 'gas_work', 'yes');
  await answerRest(page);
  await continueStep(page, 'Who is involved?');

  await fillApplicant(page, { name: 'Royal Holdings Ltd.', kind: 'company', email: 'office@example.com' });
  // Who is applying is asked on the contacts step now (workflow audit M16), with the owner-authorization note.
  await expect(page.locator('#owner-authorization-note')).toContainText("Registered Owner's Authorization Letter");
  await expect(page.locator('#owner-0')).toContainText('corporate search');
  // Applicant walkthrough M3: a contractor applying is the contractor by default.
  await expect(page.locator('#contractor_is_applicant-0')).toBeChecked();
  await expect(page.locator('#contractor-me')).toBeVisible();
  await page.fill('#contractor-licence', 'WV-BL-20417');
  await continueStep(page, 'Permits and documents');

  const gas = page.locator('#permit-TSBC_GAS');
  await expect(gas).toContainText('Not a District permit');
  await expect(gas.getByRole('link', { name: /Technical Safety BC/ })).toHaveAttribute('href', 'https://www.technicalsafetybc.ca/');
  await expect(page.locator('#doc-corporate-search')).toBeVisible();
  await uploadAllMissing(page);
  await continueStep(page, 'Check and download');

  const { manifest } = await declareAndDownload(page, 'Jordan Tester');
  expect(manifest.complete).toBe(true);
  expect(manifest.parcel?.zone).toBe('C1');
  expect(manifest.answers.owner_is_corporation).toBe('yes');
  expect(manifest.answers.owners?.[0]?.signing_officer).toBe(true);
  expect(manifest.answers.contractor?.business_licence).toBe('WV-BL-20417');
  expect(manifest.answers.contractor?.name).toBe('Jordan Tester');
  const permits = manifest.evaluation.permits.map((p) => p.id);
  expect(permits).toEqual(expect.arrayContaining(['BP', 'TSBC_GAS']));
  expect(manifest.evaluation.documents.map((d) => d.id)).toContain('corporate-search');
  expect(manifest.evaluation.fees.length).toBeGreaterThan(0);
  expect(manifest.feeEstimateLabel).toMatch(/^Estimate only/);
});

test('address not found: manual address, no parcel, map questions asked instead', async ({ page }) => {
  await start(page);
  const box = page.locator('#address-search');
  await box.pressSequentially('9999 Nowhere Road', { delay: 10 });
  await expect(page.locator('#address-status')).toContainText('No matching address');
  // Continuing without an address shows the error summary linked to the field.
  await page.getByRole('button', { name: 'Continue' }).click();
  const errsum = page.locator('#errsum');
  await expect(errsum).toBeFocused();
  await errsum.getByRole('link').first().click();
  await expect(box).toBeFocused();

  await page.getByRole('button', { name: "I can't find the address" }).click();
  await expect(page.locator('#manual-street')).toBeFocused();
  await expect(page.locator('#manual-street')).toHaveValue('9999 Nowhere Road');
  await page.fill('#manual-postal', 'V7S 9Z9');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'alteration_interior');
  await answer(page, 'construction_value', '80000');
  await answer(page, 'alteration_area_m2', '30');
  await answer(page, 'built_pre_1990', 'unknown');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  await expect(page.locator('#qf-wildfire_dpa')).toBeVisible();
  await answer(page, 'wildfire_dpa', 'unknown');
  // Applicant walkthrough M10: interior-only work does not ask the lot questions.
  await expect(page.locator('#qf-variance')).toHaveCount(0);
  await answerRest(page);
  await expect(page.locator('#scope-warnings')).toContainText('No property was matched');
  await continueStep(page, 'Who is involved?');
  await fillApplicant(page, { name: 'Sam Owner', email: 'sam@example.com', phone: '604-555-0100' });
  await continueStep(page, 'Permits and documents');
  // Pre-1990 answered "Not sure": the hazmat survey is listed, flagged for staff.
  const hazmat = page.locator('#doc-hazmat-survey');
  const badge = hazmat.locator('.badge.staff');
  await expect(badge).toBeVisible();
  // Toggletip (accessibility review A1): Enter opens it, Escape closes it and keeps focus on the button.
  await badge.focus();
  await expect(badge).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  const tip = hazmat.locator('.tip');
  await expect(badge).toHaveAttribute('aria-expanded', 'true');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Was the existing building built before 1990?');
  // Plain-language review P1: no internal row or question ids in what applicants see.
  await expect(tip).not.toContainText(/\b(BP|Q)-[A-Z]+-\d/);
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(badge).toBeFocused();
  await uploadAllMissing(page);
  await continueStep(page, 'Check and download');

  const { manifest, fileName, summary } = await declareAndDownload(page, 'Sam Owner');
  // Code review N8: a typed address names the package (no longer "no-address").
  expect(fileName).toMatch(/^dwv-permit-application-9999-nowhere-road-v7s-9z9-/);
  expect(manifest.parcel).toBeNull();
  expect(manifest.answers.site_address).toBe('9999 Nowhere Road, V7S 9Z9');
  expect(manifest.answers.wildfire_dpa).toBe('unknown');
  expect(manifest.evaluation.warnings.map((w) => w.id)).toContain('no-parcel');
  expect(manifest.complete).toBe(true);
  expect(summary).toContain('No address matched');
  expect(summary).toContain('9999 Nowhere Road');
  // Code review C1: the declaration is in the package.
  expect(manifest.declaration?.truthful).toBe(true);
  expect(manifest.declaration?.signature).toBe('Sam Owner');
  expect(summary).toContain('The applicant declared that');
});

test('contacts follow the permit and scope: electrical, homeowner, building permit, Part 3', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');

  // Electrical permit, owner not doing the work: the contractor is required.
  // Workflow audit C2/M1: a trade permit asks where the work is, not the type of construction work.
  await choosePermit(page, 'EL', 'owner');
  await expect(page.locator('#qf-building_type')).toContainText('Single family house');
  await expect(page.locator('input[name="q-work"]')).toHaveCount(0);
  await answer(page, 'trade_where', 'existing_building');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  await page.locator('#qf-el_scope input[value="ev_charger"]').check();
  // Applicant walkthrough m1: the value is asked after the scope.
  await answer(page, 'electrical_value', '3000');
  await answerRest(page);
  await continueStep(page, 'Who is involved?');
  await fillApplicant(page, { name: 'Robin Owner', email: 'robin@example.com', phone: '604-555-0110' });
  // The homeowner question is on the contacts step, next to who is applying (M14).
  await answer(page, 'homeowner_doing_own_work', 'no');
  const contractor = page.locator('#contractor-block');
  await expect(contractor.locator('> legend')).toContainText('Electrical contractor');
  await expect(contractor.locator('> legend')).toContainText('Required');
  await expect(contractor.locator('.why')).toContainText('Required for electrical permits');
  await expect(page.locator('#contractor-name')).toHaveAttribute('aria-required', 'true');
  await expect(page.locator('label[for="contractor-trade"]')).toContainText('Electrical contractor licence number');
  await expect(page.locator('#fsr-block')).toBeVisible();
  await expect(page.locator('#designer-block')).toHaveCount(0);
  await expect(page.locator('#site_contact-name')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue' }).click();
  const errsum = page.locator('#errsum');
  await expect(errsum).toContainText('Enter the name of the electrical contractor doing the work. A homeowner doing their own work can say so above.');
  await expect(errsum).toContainText("Enter the contractor's electrical contractor licence number.");

  // The homeowner does the work: no contractor.
  await answer(page, 'homeowner_doing_own_work', 'yes');
  await expect(page.locator('#contractor-homeowner')).toContainText('no contractor is needed');
  await expect(page.locator('#contractor-block')).toHaveCount(0);
  await continueStep(page, 'Permits and documents');

  // A homeowner's building permit for a deck: contractor and designer optional, site contact asked.
  await page.locator('#rail-project').click();
  await radio(page, 'permit', 'BP');
  await answer(page, 'work', 'deck');
  await page.locator('#rail-people').click();
  await expect(page.locator('#contractor-block > legend')).not.toContainText('Required');
  await expect(page.locator('#contractor-block .why')).toContainText('Optional now');
  await expect(page.locator('#contractor-trade')).toHaveCount(0);
  await expect(page.locator('#designer-block > legend')).toContainText('Architect or designer');
  await expect(page.locator('#site_contact-name')).toBeVisible();
  await expect(page.locator('#professionals-block')).toHaveCount(0);

  // A new Part 3 commercial building: the architect and the Registered Professionals.
  await page.locator('#rail-project').click();
  await answer(page, 'building_type', 'commercial');
  await answer(page, 'work', 'new');
  await answer(page, 'code_part', '3');
  await page.locator('#rail-people').click();
  await expect(page.locator('#designer-block > legend')).toContainText('Required');
  const pros = page.locator('#professionals-block');
  for (const d of ['Structural', 'Mechanical', 'Electrical', 'Geotechnical', 'Fire suppression']) await expect(pros).toContainText(`${d} Registered Professional`);
  await expect(pros).toContainText('coordinating Registered Professional on Schedule A');
});

test('a draft saved under the old step order opens on the same step', async ({ page }) => {
  await start(page);
  // Version 1 drafts had Applicant and contacts as step index 1.
  await page.evaluate(() => {
    localStorage.setItem(
      'dwv-permit-form-draft-v1',
      JSON.stringify({
        version: 1,
        step: 1,
        address: { query: '', label: null, rows: [], manual: true, manualStreet: '1 Test Road' },
        parcel: null,
        values: { permit: 'EL', applicant_role: 'contractor', applicant: { name: 'Jordan Tester' } },
        owners: [{ kind: 'person', name: 'Alex Owner' }],
        attempted: [0, 1],
      }),
    );
  });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Who is involved?' })).toBeVisible();
  await expect(page.locator('#eyebrow')).toContainText('Step 4 of 6: Applicant and contacts');
  await expect(page.locator('#applicant-name')).toHaveValue('Jordan Tester');
  // Who is applying is on this step now (workflow audit M16).
  await expect(page.locator('input[name="applicant_role"][value="contractor"]')).toBeChecked();
  // The old step 1 was attempted: it is the contacts step now, and its errors show there (contractor missing).
  await expect(page.locator('#rail-people')).toHaveClass(/cur/);
  await expect(page.locator('#contractor-name-err')).toBeVisible();
  await page.locator('#rail-project').click();
  await expect(page.locator('input[name="permit"][value="EL"]')).toBeChecked();
});
