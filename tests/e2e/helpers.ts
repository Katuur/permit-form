import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import type { PackageManifest } from '../../src/rules/contract';

/** A tiny valid-looking PDF. */
export const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

export async function start(page: Page): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Where is the work?' })).toBeVisible();
  await expect(page.locator('#address-search')).toBeEnabled();
  // Wait for the address list to load.
  await expect(page.locator('#address-status')).not.toContainText('Loading');
  (page as unknown as { __errors: string[] }).__errors = errors;
}

export function pageErrors(page: Page): string[] {
  return (page as unknown as { __errors?: string[] }).__errors ?? [];
}

/** Type an address and choose the option with this exact label using the keyboard. */
export async function pickAddress(page: Page, typed: string, label: string): Promise<void> {
  const box = page.locator('#address-search');
  await box.click();
  await box.pressSequentially(typed, { delay: 10 });
  const option = page.getByRole('option', { name: label, exact: false }).first();
  await expect(option).toBeVisible();
  const labels = await page.getByRole('option').allInnerTexts();
  const idx = labels.findIndex((t) => t.startsWith(label));
  expect(idx, `option ${label} in ${labels.join(' | ')}`).toBeGreaterThanOrEqual(0);
  for (let i = 0; i <= idx; i++) await box.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-activedescendant', `addr-opt-${idx}`);
  await box.press('Enter');
  await expect(page.locator('#propcard, #parcel-pick').first()).toBeVisible();
}

export async function continueStep(page: Page, expectedTitle: string): Promise<void> {
  await page.getByRole('button', { name: 'Continue' }).click();
  const errsum = page.locator('#errsum');
  if (await errsum.isVisible().catch(() => false)) {
    throw new Error(`Step has errors: ${await errsum.innerText()}`);
  }
  await expect(page.getByRole('heading', { level: 1, name: expectedTitle })).toBeFocused();
}

export interface PersonInput {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
}

export async function fillPerson(page: Page, prefix: string, p: PersonInput): Promise<void> {
  await page.fill(`#${prefix}-name`, p.name);
  if (p.company) await page.fill(`#${prefix}-company`, p.company);
  if (p.email) await page.fill(`#${prefix}-email`, p.email);
  if (p.phone) await page.fill(`#${prefix}-phone`, p.phone);
  if (p.address) await page.fill(`#${prefix}-address`, p.address);
}

export async function radio(page: Page, name: string, value: string): Promise<void> {
  await page.locator(`input[name="${name}"][value="${value}"]`).check();
}

export async function answer(page: Page, field: string, value: string): Promise<void> {
  const r = page.locator(`input[name="q-${field}"][value="${value}"]`);
  if (await r.count()) {
    await r.check();
    return;
  }
  await page.fill(`#q-${field}`, value);
}

/**
 * Answer every still-unanswered yes/no question on the step with `fallback`
 * ("no" by default), after the explicit answers. Questions can appear as
 * answers change, so this loops.
 */
export async function answerRest(page: Page, fallback = 'no'): Promise<void> {
  for (let round = 0; round < 30; round++) {
    const names = await page.locator('#form fieldset.yn').evaluateAll((sets) =>
      sets
        .filter((s) => !s.querySelector('input:checked'))
        .map((s) => s.querySelector('input')?.getAttribute('name'))
        .filter((n): n is string => !!n),
    );
    if (!names.length) return;
    await page.locator(`input[name="${names[0]}"][value="${fallback}"]`).check();
  }
}

/** Upload a small PDF to every document that is still missing. */
export async function uploadAllMissing(page: Page): Promise<string[]> {
  const done: string[] = [];
  for (let i = 0; i < 80; i++) {
    const input = page.locator('li.doc:has(.state.miss) input[type=file]').first();
    if (!(await input.count())) break;
    const doc = (await input.getAttribute('data-doc')) ?? '';
    await input.setInputFiles({ name: `${doc.replace(/[^a-z0-9]+/gi, '-')}.pdf`, mimeType: 'application/pdf', buffer: PDF });
    await expect(page.locator(`li.doc[id="doc-${doc.replace(/[^a-zA-Z0-9_-]/g, '-')}"] .state.ok`)).toBeVisible();
    done.push(doc);
  }
  return done;
}

export async function declareAndDownload(page: Page, signature: string): Promise<{ manifest: PackageManifest; fileName: string; entries: string[]; summary: string }> {
  await page.locator('#decl-truthful').check();
  await page.fill('#decl-signature', signature);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download application package' }).click()]);
  const path = await download.path();
  const files = unzipSync(new Uint8Array(readFileSync(path)));
  const manifest = JSON.parse(strFromU8(files['manifest.json'] as Uint8Array)) as PackageManifest;
  await expect(page.locator('#package-status')).toContainText('Nothing has been sent');
  return { manifest, fileName: download.suggestedFilename(), entries: Object.keys(files), summary: strFromU8(files['summary.html'] as Uint8Array) };
}

/** The contacts step: the applicant (who is applying is chosen on the Project step) and the first owner. */
export async function fillApplicant(page: Page, owner?: PersonInput & { kind?: 'person' | 'company' | 'strata' }): Promise<void> {
  await fillPerson(page, 'applicant', { name: 'Jordan Tester', email: 'jordan@example.com', phone: '604-555-0142', address: '100 Example Street, Vancouver BC' });
  if (owner) {
    if (owner.kind && owner.kind !== 'person') await radio(page, 'owner-0-kind', owner.kind);
    await fillPerson(page, 'owner-0', owner);
  } else {
    await fillPerson(page, 'owner-0', { name: 'Alex Owner', email: 'alex@example.com' });
  }
}

/** Project step: the permit and who is applying. */
export async function choosePermit(page: Page, permit: string, role: string): Promise<void> {
  await radio(page, 'permit', permit);
  await radio(page, 'applicant_role', role);
}
