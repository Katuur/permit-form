/**
 * Workflow audit (docs/reviews/workflow-audit.md): the form uses what District
 * records say about the property. The owner's report (C1–C4) and the
 * vacant-lot, strata-unit, commercial and demolition cases.
 */
import { expect, test } from '@playwright/test';
import { answer, answerRest, choosePermit, continueStep, pageErrors, pickAddress, radio, start } from './helpers';

test.afterEach(async ({ page }) => {
  expect(pageErrors(page)).toEqual([]);
});

test('owner report: 2586 Nelson Avenue + Electrical permit → house pre-filled, no "New construction", no description on Project', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'EL', 'owner');

  // C1: the building type comes from District records, with a visible Change control.
  const card = page.locator('#qf-building_type.record');
  await expect(card).toContainText('Single family house');
  await expect(card).toContainText('From District records');
  await expect(card.getByRole('button', { name: /Change/ })).toBeVisible();
  // C2: a trade permit asks where the work is; it never offers construction work types.
  await expect(page.locator('input[name="q-work"]')).toHaveCount(0);
  await expect(page.locator('#form')).not.toContainText('New construction');
  await expect(page.locator('#qf-trade_where')).toBeVisible();
  // C4: no free-text description on this step.
  await expect(page.locator('#description')).toHaveCount(0);

  // Change: the full list opens, and choosing something else is noted for staff.
  await card.getByRole('button', { name: /Change/ }).click();
  await expect(page.locator('input[name="q-building_type"][value="sfd"]')).toBeChecked();
  await radio(page, 'q-building_type', 'duplex');
  await expect(page.locator('#q-building_type-rec')).toContainText('staff will check it');
  await radio(page, 'q-building_type', 'sfd');

  await answer(page, 'trade_where', 'existing_building');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  // M8/M9: one list of electrical work; the EV charger is asked once.
  await page.locator('#qf-el_scope input[value="ev_charger"]').check();
  // Applicant walkthrough m1: the value is asked after the scope.
  await answer(page, 'electrical_value', '12000');
  await page.locator('#qf-el_scope input[value="heat_pump"]').check();
  await expect(page.locator('#qf-ev_charger')).toHaveCount(0);
  await expect(page.locator('#qf-heat_pump_generator_ac_ev')).toHaveCount(0);
  await answerRest(page);
  // C4: the description is written from the answers at the end of the step.
  await expect(page.locator('#description')).toHaveValue(/2586 Nelson Avenue/);
  await expect(page.locator('#description')).toHaveValue(/EV charger/i);
  await expect(page.locator('#notes')).toBeVisible();
});

test('vacant lot: no work on an existing building is offered; "My project isn\'t listed" shows the rest', async ({ page }) => {
  await start(page);
  await pickAddress(page, '7255 Arbutus', '7255 Arbutus Place');
  await expect(page.locator('#propcard')).toContainText(/vacant|bare land|no building/i);
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await expect(page.locator('input[name="q-work"][value="new"]')).toHaveCount(1);
  await expect(page.locator('input[name="q-work"][value="alteration_interior"]')).toHaveCount(0);
  await expect(page.locator('#qf-built_pre_1990')).toHaveCount(0);
  // M4: the applicant can still choose any work; staff confirm it.
  await page.locator('#more-work').click();
  await expect(page.locator('input[name="q-work"][value="alteration_interior"]')).toHaveCount(1);
  await radio(page, 'q-work', 'alteration_interior');
  await expect(page.locator('#project-warnings')).toContainText(/District records/);

  // Demolition on a vacant lot: only structures that can be there are listed.
  await radio(page, 'permit', 'DEMO');
  await expect(page.locator('#vacant-demo-note')).toBeVisible();
  await expect(page.locator('input[name="q-demolition_structure"][value="sfd"]')).toHaveCount(0);
});

test('strata unit: interior-only work skips the site questions; other work asks them', async ({ page }) => {
  await start(page);
  await pickAddress(page, '201-475 13th St', '201-475 13th Street');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'work', 'alteration_interior');
  // Applicant walkthrough M10: "interior only" is the work type itself, so it is not asked again.
  await expect(page.locator('#qf-interior_only')).toHaveCount(0);
  await answer(page, 'construction_value', '40000');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  // M12: no lot questions for work inside the unit.
  for (const f of ['variance', 'creek_on_site', 'excavation_depth_m', 'protected_trees_to_cut']) await expect(page.locator(`#qf-${f}`)).toHaveCount(0);
  await expect(page.locator('#warn-interior-only-work')).toBeVisible();

  // "Not sure" keeps the stricter reading: the site questions come back.
  // A repair can be inside or outside, so it is asked.
  await page.locator('#rail-project').click();
  await answer(page, 'work', 'repair');
  await answer(page, 'interior_only', 'unknown');
  await page.locator('#rail-scope').click();
  await expect(page.locator('#qf-variance')).toBeVisible();
});

test('commercial building: building type from records; house-only work hidden until asked', async ({ page }) => {
  await start(page);
  await pickAddress(page, '1403 Marine', '1403 Marine Drive');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'tenant');
  await expect(page.locator('#qf-building_type.record')).toContainText('From District records');
  await expect(page.locator('input[name="q-work"][value="tenant_improvement"]')).toHaveCount(1);
  await expect(page.locator('input[name="q-work"][value="secondary_suite"]')).toHaveCount(0);
  await answer(page, 'work', 'tenant_improvement');
  await page.locator('#rail-people').click();
  // Table F: a tenant may apply for a tenant improvement in a commercial building.
  await expect(page.locator('input[name="applicant_role"][value="tenant"]')).toHaveCount(1);
  await expect(page.locator('#qf-homeowner_doing_own_work')).toHaveCount(0);
});

test('demolition: the structure comes from District records; only demolishing? switch from a building permit', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await page.getByRole('button', { name: 'Apply for a demolition permit instead' }).click();
  await expect(page.locator('input[name="permit"][value="DEMO"]')).toBeChecked();
  const card = page.locator('#qf-demolition_structure.record');
  await expect(card).toContainText('From District records');
  await expect(page.locator('#qf-building_type')).toHaveCount(0);
  await answer(page, 'construction_value', '45000');
  await answerRest(page);
  await continueStep(page, 'Tell us about the work');
  await answerRest(page);
  await expect(page.locator('#description')).toHaveValue(/Demoli/);
  await continueStep(page, 'Who is involved?');
  // Table F: the roles that can apply for a demolition permit.
  await expect(page.locator('input[name="applicant_role"][value="demolition_contractor"]')).toHaveCount(1);
  await expect(page.locator('input[name="applicant_role"][value="tenant"]')).toHaveCount(0);
});
