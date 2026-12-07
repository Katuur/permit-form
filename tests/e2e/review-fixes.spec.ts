/**
 * Regression tests for the UI fixes from docs/reviews/code-review.md (C2, C3,
 * C8, N7) and docs/reviews/accessibility-review.md (A1–A7, P1, P4, P5, nits).
 */
import { expect, test } from '@playwright/test';
import { answer, answerRest, choosePermit, continueStep, fillApplicant, pageErrors, pickAddress, radio, start } from './helpers';

const KEY = 'dwv-permit-form-draft-v1';

test.afterEach(async ({ page }) => {
  expect(pageErrors(page)).toEqual([]);
});

test('C2: a malformed saved draft does not stop the form from loading', async ({ page }) => {
  // start() waits until the app has loaded its data (and saved its own blank draft).
  await start(page);
  await page.evaluate((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        step: 2,
        address: 5,
        parcel: { foo: 1 },
        owners: 'Pat',
        values: { permit: 'BP', building_type: 'commercial', work: 'new', occupancy_classes: 'A1', registered_professionals: 5, mech: { utility_services_m: 30 } },
        declaration: null,
        attempted: 'all',
      }),
    );
  }, KEY);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'What are you applying for?' })).toBeVisible();
  await expect(page.locator('input[name="permit"][value="BP"]')).toBeChecked();
});

test('C3: a draft saved with an older data snapshot is refreshed from the current data', async ({ page }) => {
  await start(page);
  await pickAddress(page, '4230 Rockridge Cres', '4230 Rockridge Crescent');
  await expect(page.locator('#propcard')).toContainText('RS3');
  await page.evaluate((key) => {
    const d = JSON.parse(localStorage.getItem(key) ?? '{}');
    d.parcel.zone = 'XX9';
    d.parcel.data_as_of = '2020-01-01';
    d.address.dataAsOf = '2020-01-01';
    localStorage.setItem(key, JSON.stringify(d));
  }, KEY);
  await page.reload();
  await expect(page.locator('#address-status')).toContainText('refreshed from the latest District data');
  await expect(page.locator('#propcard')).toContainText('RS3');
  await expect(page.locator('#propcard')).not.toContainText('XX9');
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), KEY);
  expect(stored.parcel.data_as_of).not.toBe('2020-01-01');
});

test('contacts step: phone group, required mailing address, autocomplete; role hint (A4, A5, A6, C8)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'work', 'alteration_interior');
  await page.locator('#rail-people').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Who is involved?' })).toBeFocused();

  // A6: who is applying is asked at the top of the contacts step (workflow audit M16); its hint is part of the group's description.
  // Tenants are offered only where they can apply (Table F), so the hint shows for a commercial building.
  await expect(page.locator('input[name="applicant_role"][value="tenant"]')).toHaveCount(0);
  await page.locator('#rail-project').click();
  await answer(page, 'building_type', 'commercial');
  await page.locator('#rail-people').click();
  await expect(page.locator('#applicant_role')).toHaveAttribute('aria-describedby', /applicant_role-hint/);
  await expect(page.locator('#applicant_role-hint')).toContainText('tenant improvement');

  // A5: autofill tokens for the applicant only.
  await expect(page.locator('#applicant-name')).toHaveAttribute('autocomplete', 'name');
  await expect(page.locator('#applicant-email')).toHaveAttribute('autocomplete', 'email');
  await expect(page.locator('#applicant-phone')).toHaveAttribute('autocomplete', 'tel');
  await expect(page.locator('#applicant-cell')).toHaveAttribute('autocomplete', 'mobile tel');
  await expect(page.locator('#applicant-address')).toHaveAttribute('autocomplete', 'street-address');
  await expect(page.locator('#applicant-postal')).toHaveAttribute('autocomplete', 'postal-code');
  await expect(page.locator('#owner-0-name')).toHaveAttribute('autocomplete', 'off');

  // A4: phone and cell are one group, "at least one", and neither says "(optional)".
  const phones = page.locator('#applicant-phones');
  await expect(phones).toContainText('Enter at least one phone number');
  await expect(phones).not.toContainText('(optional)');
  // Mailing address: optional for an owner, required (with the reason) for anyone else.
  await radio(page, 'applicant_role', 'owner');
  await expect(page.locator('label[for="applicant-address"]')).toContainText('(optional)');
  await radio(page, 'applicant_role', 'agent');
  await expect(page.locator('label[for="applicant-address"]')).not.toContainText('(optional)');
  await expect(page.locator('#applicant-address')).toHaveAttribute('aria-required', 'true');
  await expect(page.locator('#applicant-address-hint')).toContainText('not the owner');

  // C8: no MyDistrict access code field.
  await expect(page.locator('#mydistrict_access_code')).toHaveCount(0);
});

test('tenant rule is checked on the contacts step, next to who is applying', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  // A tenant applies for a commercial building, then the work changes to a deck on a house.
  await choosePermit(page, 'BP', 'tenant');
  await answer(page, 'building_type', 'commercial');
  await answer(page, 'work', 'alteration_interior');
  await page.locator('#rail-people').click();
  await radio(page, 'applicant_role', 'tenant');
  await page.locator('#rail-project').click();
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'deck');
  await page.locator('#rail-people').click();
  // The current choice stays visible even though it is no longer offered (Table F), and Continue reports it.
  await expect(page.locator('input[name="applicant_role"][value="tenant"]')).toBeChecked();
  await page.getByRole('button', { name: 'Continue' }).click();
  const sum = page.locator('#errsum');
  await expect(sum).toContainText('A tenant can apply only for commercial, multi-family, institutional or industrial buildings, or tenant improvements. Change who is applying, or change the building or the work on the Permit and work step.');
  await expect(sum).not.toContainText('Applicant step');
  await sum.getByRole('link', { name: /A tenant can apply/ }).click();
  await expect(page.locator('#applicant_role-0')).toBeFocused();
  await expect(page.locator('#applicant_role-err')).toContainText('A tenant can apply only');
});

test('error summary: focused, not an alert, frozen while fixing; title says Error (A2, N4)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await page.getByRole('button', { name: 'Continue' }).click();
  const sum = page.locator('#errsum');
  await expect(sum).toBeFocused();
  await expect(sum).not.toHaveAttribute('role', 'alert');
  await expect(page).toHaveTitle(/^Error: Step 2 of 6: Permit and work/);
  await expect(sum).toContainText('Choose which permit');
  const before = await sum.innerText();
  await radio(page, 'permit', 'BP');
  // The inline message goes away at once, the summary keeps its list until the next Continue.
  await expect(page.locator('#permit-err')).toHaveCount(0);
  expect(await sum.innerText()).toBe(before);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(sum).not.toContainText('Choose which permit');
  await expect(sum).toContainText('type of work');
});

test('staff toggletip: outside click closes it; no internal ids shown (A1, P1)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '4230 Rockridge Cres', '4230 Rockridge Crescent');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'new');
  await answer(page, 'construction_value', '900000');
  await answer(page, 'storeys', '2');
  await answer(page, 'building_floor_area_m2', '300');
  await answer(page, 'demolish_existing', 'no');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  const badge = page.locator('#scope-warnings .badge.staff').first();
  await expect(badge).toBeVisible();
  const tt = badge.locator('xpath=..');
  await expect(tt).toHaveAttribute('data-rows', /\S/);
  await badge.click();
  const tip = tt.locator('.tip');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText("You don't need to do anything now");
  await expect(tip).not.toContainText(/Rows:|Q-[A-Z]+-\d/);
  await page.locator('h1').click();
  await expect(tip).toBeHidden();
  await expect(badge).toHaveAttribute('aria-expanded', 'false');
});

test('"Not sure" never forces a made-up number (A7)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'addition');
  await answer(page, 'construction_value', '200000');
  await answer(page, 'addition_area_m2', '30');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  await expect(page.locator('#step-scope .lede')).toContainText('Where you see “Not sure”');
  await answer(page, 'protected_trees_to_cut', 'unknown');
  await expect(page.locator('label[for="q-protected_trees_count"]')).toContainText('(optional)');
  await answer(page, 'variance', 'none');
  await answer(page, 'rock_removal', 'none');
  await answer(page, 'storm_outlet', 'sewer');
  await answer(page, 'geothermal', 'none');
  await answerRest(page);
  await expect(page.locator('#q-protected_trees_count')).toHaveValue('');
  await continueStep(page, 'Who is involved?');
  await fillApplicant(page);
  await continueStep(page, 'Permits and documents');
});

test('fees panel before a permit is chosen; demolition cost label (P4, P5)', async ({ page }) => {
  await start(page);
  await expect(page.locator('#fee-empty')).toContainText('Choose a permit');
  await expect(page.locator('#aside')).not.toContainText('$0.00');
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'DEMO', 'owner');
  await expect(page.locator('label[for="q-construction_value"]')).toContainText('Cost of the demolition work');
  await answer(page, 'demolition_structure', 'sfd');
  await answerRest(page);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toContainText('Enter the cost of the demolition work in dollars');
});

test('plumbing quantities: an unreadable list is reported, not dropped (N7)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'MECH', 'owner');
  // Workflow audit C2/M1: a trade permit asks where the work is; the plumbing work is chosen from a list (M10).
  await answer(page, 'trade_where', 'existing_building');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  await page.locator('#qf-mech_scope input[value="water_service"]').check();
  // Geothermal is asked only when it is ticked in the list (workflow audit M10).
  await expect(page.locator('#qf-geothermal')).toHaveCount(0);
  if (await page.locator('#qf-storm_outlet').count()) await answer(page, 'storm_outlet', 'sewer');
  await answerRest(page);
  await page.fill('#mech-utility_services_m', '12; abc');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toContainText('Utility service lines');
  await expect(page.locator('#mech-utility_services_m')).toHaveValue('12; abc');
  await page.fill('#mech-utility_services_m', '1,500; 12');
  await continueStep(page, 'Who is involved?');
  await fillApplicant(page);
  await answer(page, 'homeowner_doing_own_work', 'no');
  // Not a homeowner doing the work: the plumbing contractor and their TQ number are required.
  await page.fill('#contractor-name', 'North Shore Plumbing');
  await page.fill('#contractor-trade', 'TQ-88231');
  await continueStep(page, 'Permits and documents');
  await page.locator('#rail-review').click();
  await expect(page.locator('#fees')).toContainText('Utility service');
});

test('address choice is announced once, in the status region (A3, N11)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '4230 Rockridge Cres', '4230 Rockridge Crescent');
  await expect(page.locator('#address-status')).toContainText('Selected 4230 Rockridge Crescent');
  await expect(page.locator('#live')).not.toContainText('Selected');
  await expect(page.locator('#project-warnings, #scope-warnings')).toHaveCount(0);
  // The arrow-key instructions are in the static hint, not repeated in the live count.
  await expect(page.locator('#address-search-hint')).toContainText('up and down arrow keys');
});

test('requirements are announced once, after answers settle, as a change (A3)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'building_type', 'sfd');
  // Arrow through the work options quickly: one announcement after the last change.
  await page.locator('#q-work-0').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('#live')).toContainText(/Requirements updated: .*(more|fewer)/, { timeout: 4000 });
  await expect(page.locator('#project-warnings')).not.toHaveAttribute('aria-live', /.*/);
});
