/**
 * Visual check of the key screens: property card, contacts step, documents
 * step and review. Each screen is asserted, then captured at deviceScaleFactor 2.
 * Screenshots go to the test output folder, or to $SHOTS when it is set.
 */
import { expect, test } from '@playwright/test';
import { join } from 'node:path';
import { answer, answerRest, choosePermit, continueStep, fillApplicant, pageErrors, pickAddress, start, uploadAllMissing } from './helpers';

test.use({ deviceScaleFactor: 2, viewport: { width: 1280, height: 900 } });

test('key screens: property card, contacts, documents, review', async ({ page }, info) => {
  const shot = (name: string) => (process.env.SHOTS ? join(process.env.SHOTS, name) : info.outputPath(name));

  await start(page);
  await pickAddress(page, '4230 Rockridge Cres', '4230 Rockridge Crescent');
  const card = page.locator('#propcard');
  await expect(card).toContainText('RS3');
  await expect(card).toContainText('Year built');
  await card.scrollIntoViewIfNeeded();
  await page.evaluate(() => { document.getElementById('propcard')?.scrollIntoView(); window.scrollBy(0, -260); });
  await page.screenshot({ path: shot('01-property-card.png') });

  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'architect_designer');
  // The building type is filled from District records (workflow audit C1).
  await expect(page.locator('#qf-building_type.record')).toContainText('Single family house');
  await answer(page, 'work', 'new');
  await answer(page, 'demolish_existing', 'yes');
  await answer(page, 'demolition_structure', 'sfd');
  await answer(page, 'construction_value', '1850000');
  await answer(page, 'storeys', '2');
  await answer(page, 'building_floor_area_m2', '412');
  await answerRest(page);
  // Workflow audit: what District records say is shown with a Change control.
  await expect(page.locator('#qf-building_type.record')).toContainText('From District records');
  await page.evaluate(() => { document.getElementById('qf-building_type')?.scrollIntoView(); window.scrollBy(0, -200); });
  await page.screenshot({ path: shot('05-permit-and-work-step.png') });
  await continueStep(page, 'Tell us about the work');
  await answer(page, 'variance', 'none');
  await answer(page, 'wildfire_covenant', 'unknown');
  await answer(page, 'rock_removal', 'none');
  await answer(page, 'energy_path', 'step_code');
  await answer(page, 'storm_outlet', 'sewer');
  await answer(page, 'home_warranty_route', 'licensed_builder');
  if (await page.locator('#qf-geothermal').count()) await answer(page, 'geothermal', 'none');
  await answerRest(page);
  // The description is written from the answers at the end of the step (workflow audit C4).
  await expect(page.locator('#description')).not.toHaveValue('');
  await page.evaluate(() => { document.getElementById('summary-block')?.scrollIntoView(); window.scrollBy(0, -200); });
  await page.screenshot({ path: shot('06-summary-of-work.png') });
  await continueStep(page, 'Who is involved?');

  await fillApplicant(page, { name: 'Alex Fraser', email: 'fraser@example.com' });
  await page.fill('#pro-structural-name', 'Sid Structural');
  await expect(page.locator('#professionals-block')).toContainText('Geotechnical Registered Professional');
  await expect(page.locator('#contractor-block .why')).toContainText('Optional now');
  await page.evaluate(() => { document.getElementById('professionals-block')?.scrollIntoView(); window.scrollBy(0, -120); });
  await page.screenshot({ path: shot('04-contacts-step.png') });
  await continueStep(page, 'Permits and documents');

  // Leave the last document missing so the screen shows both states.
  await uploadAllMissing(page);
  await page.locator('li.doc button[data-action=remove-file]').last().click();
  await expect(page.locator('li.doc .state.miss')).toHaveCount(1);
  await expect(page.locator('.badge.staff').first()).toBeVisible();
  await page.evaluate(() => { document.getElementById('docs-h')?.scrollIntoView(); window.scrollBy(0, -40); });
  await page.screenshot({ path: shot('02-documents-step.png') });
  // Walkthrough 2, P2-1: "Staff to confirm" documents are a separate, optional group.
  const staffGroup = page.getByRole('heading', { name: 'Staff may ask for these' });
  await expect(staffGroup).toBeVisible();
  await expect(page.locator('li.doc .state.later', { hasText: 'Optional: staff may ask' }).first()).toBeVisible();
  await staffGroup.evaluate((el) => { el.scrollIntoView(); window.scrollBy(0, -40); });
  await page.screenshot({ path: shot('07-staff-may-ask.png') });

  await uploadAllMissing(page);
  await continueStep(page, 'Check and download');
  await expect(page.locator('#fees-h')).toContainText('Estimate');
  await expect(page.getByRole('button', { name: 'Download application package' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: shot('03-review-step.png') });

  expect(pageErrors(page)).toEqual([]);
});
