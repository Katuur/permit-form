import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { answer, answerRest, choosePermit, continueStep, fillApplicant, pageErrors, pickAddress, start, uploadAllMissing } from './helpers';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function axe(page: Page, label: string): Promise<void> {
  const res = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = res.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
  expect(summary, `axe violations on ${label}`).toEqual([]);
  expect(res.passes.length).toBeGreaterThan(10);
}

async function noHorizontalScroll(page: Page, label: string): Promise<void> {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over, `horizontal overflow on ${label}`).toBeLessThanOrEqual(0);
}

test.afterEach(async ({ page }) => {
  expect(pageErrors(page)).toEqual([]);
});

async function walk(page: Page, check: (label: string) => Promise<void>): Promise<void> {
  await start(page);
  await check('property (empty)');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toBeFocused();
  await check('property (error summary)');
  await pickAddress(page, '7145 Cliff Rd', '7145 Cliff Road');
  await expect(page.locator('#propcard')).toBeVisible();
  await check('property (card)');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'agent');
  await page.fill('#description', 'Addition at the rear of the house.');
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'addition');
  await answer(page, 'construction_value', '300000');
  await answer(page, 'addition_area_m2', '40');
  await check('project');
  await answerRest(page, 'unknown');
  await continueStep(page, 'Tell us about the scope');
  await answer(page, 'variance', 'dvp');
  await answer(page, 'creek_on_site', 'unknown');
  await answer(page, 'rock_removal', 'none');
  await answer(page, 'storm_outlet', 'sewer');
  await answer(page, 'geothermal', 'none');
  await answerRest(page, 'no');
  await check('scope');
  await continueStep(page, 'Who is involved?');
  await check('contacts');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toBeFocused();
  await check('contacts (error summary)');
  await fillApplicant(page, { name: 'Cliff Owner', kind: 'company' });
  // The addition needs Registered Professionals: their blocks are checked too.
  await expect(page.locator('#professionals-block')).toBeVisible();
  await page.locator('#professionals-block input[id$="-name"]').first().fill('Sid Structural');
  await check('contacts (filled)');
  await continueStep(page, 'Permits and documents');
  await check('documents');
  await uploadAllMissing(page);
  await continueStep(page, 'Check and download');
  await page.getByRole('button', { name: 'Download application package' }).click();
  await expect(page.locator('#errsum')).toBeFocused();
  await check('review (error summary)');
}

test('axe: no WCAG 2.1 A/AA violations on any step', async ({ page }) => {
  await walk(page, (label) => axe(page, label));
});

test('reflow: every step works at 320 px wide without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await walk(page, (label) => noHorizontalScroll(page, label));
});

test('200% zoom equivalent (640 px wide) has no horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await walk(page, (label) => noHorizontalScroll(page, label));
});

test('multi-parcel address: the applicant must choose the parcel by PID', async ({ page }) => {
  await start(page);
  await pickAddress(page, '101-2167 Bellevue', '101-2167 Bellevue Avenue');
  const pick = page.locator('#parcel-pick');
  await expect(pick).toContainText('More than one parcel');
  await expect(pick.locator('input[type=radio]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toContainText('Choose which parcel');
  await page.locator('#errsum a').first().click();
  await expect(page.locator('#parcel-pick-0')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('#propcard')).toContainText('101-2167 Bellevue Avenue');
  await expect(page.locator('#propcard')).toContainText(/\(PID\)\s*003-10/);
  await continueStep(page, 'What are you applying for?');
});

test('a unit that is not in the list falls back to the building with a note', async ({ page }) => {
  await start(page);
  await pickAddress(page, 'Unit 9 4230 Rockridge Cres', '4230 Rockridge Crescent');
  await expect(page.locator('#unit-note')).toContainText('could not find unit 9');
});

test('keyboard only: address, choices and continue without a mouse', async ({ page }) => {
  await start(page);
  await page.locator('#address-search').focus();
  await page.keyboard.type('2586 Nelson');
  await expect(page.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#propcard')).toBeVisible();
  // Tab to Continue and press Enter.
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    if ((await page.evaluate(() => document.activeElement?.id)) === 'continue') break;
  }
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'What are you applying for?' })).toBeFocused();
  // Radio groups take arrow keys.
  await page.locator('#applicant_role-0').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#applicant_role-1')).toBeChecked();
  await page.locator('#permit-0').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#permit-1')).toBeChecked();
});

test('stale answers are dropped when the scope changes (progressive disclosure)', async ({ page }) => {
  await start(page);
  await pickAddress(page, '4230 Rockridge Cres', '4230 Rockridge Crescent');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'BP', 'owner');
  await answer(page, 'building_type', 'sfd');
  await answer(page, 'work', 'new');
  await answer(page, 'demolish_existing', 'yes');
  await expect(page.locator('#aside')).toContainText('Demolition Permit Application');
  await answer(page, 'work', 'addition');
  await expect(page.locator('#qf-demolish_existing')).toHaveCount(0);
  await expect(page.locator('#aside')).not.toContainText('Demolition Permit Application');
  await expect(page.locator('#qf-addition_area_m2')).toBeVisible();
  // Changing back restores the earlier answer.
  await answer(page, 'work', 'new');
  await expect(page.locator('input[name="q-demolish_existing"][value="yes"]')).toBeChecked();
});

test('uploads: non-PDF files are rejected with a message; drafts survive a reload', async ({ page }) => {
  await start(page);
  await pickAddress(page, '2586 Nelson', '2586 Nelson Avenue');
  await continueStep(page, 'What are you applying for?');
  await choosePermit(page, 'DEMO', 'owner');
  await page.fill('#description', 'Demolish the house.');
  await answer(page, 'demolition_structure', 'sfd');
  await answer(page, 'construction_value', '30000');
  await answerRest(page);
  await continueStep(page, 'Tell us about the scope');
  await answerRest(page);
  await continueStep(page, 'Who is involved?');
  await fillApplicant(page);
  await page.fill('#contractor-name', 'Nelson Demolition Ltd.');
  // Code review C8: the MyDistrict access code is no longer collected.
  await expect(page.locator('#mydistrict_access_code')).toHaveCount(0);
  await continueStep(page, 'Permits and documents');

  const input = page.locator('#file-title-search');
  await input.setInputFiles({ name: 'title.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('PK') });
  await expect(page.locator('#doc-title-search-errors')).toContainText('title.docx');
  await input.setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('hello, not a pdf') });
  await expect(page.locator('#doc-title-search-errors')).toContainText('fake.pdf is not a PDF');
  await expect(page.locator('#doc-title-search .state.miss')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('#errsum')).toContainText('Land title search');

  const stored = await page.evaluate(() => localStorage.getItem('dwv-permit-form-draft-v1') ?? '');
  expect(stored).toContain('Demolish the house.');
  expect(stored).not.toContain('mydistrict_access_code');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Permits and documents' })).toBeVisible();
  await page.locator('#rail-project').click();
  await expect(page.locator('#description')).toHaveValue('Demolish the house.');
});
