import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { enterDemo, go } from './characterize';

// The report a sister makes for her doctor: choose, preview, download. Made in the browser.

test('chooses, previews and downloads the PDF report', async ({ page }) => {
  await enterDemo(page, { as: 'sister' });
  await go(page, '/cycle/analytics');
  await page.getByRole('button', { name: 'PDF report' }).click();
  const dialog = page.getByRole('dialog', { name: 'PDF report' });
  await expect(dialog.getByRole('switch', { name: 'Total cycles tracked' })).toBeChecked();
  // Her name is never in it unless she adds it.
  await expect(dialog.getByRole('switch', { name: 'Name' })).not.toBeChecked();

  await dialog.getByRole('button', { name: 'Custom' }).click();
  await dialog.getByLabel('Number of latest cycles').fill('0');
  await expect(dialog.getByRole('button', { name: 'Preview' })).toBeDisabled();
  await dialog.getByLabel('Number of latest cycles').fill('2');
  await dialog.getByRole('switch', { name: 'Mood' }).uncheck();
  await dialog.getByRole('button', { name: 'Preview' }).click();

  const first = dialog.getByRole('img', { name: /^Page 1 of/ });
  await expect(first).toBeVisible();
  expect(await first.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1785);

  const downloading = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download PDF' }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toMatch(/^rayhanah-cycle-report-\d{4}-\d\d-\d\d\.pdf$/);
  const pdf = (await readFile(await file.path())).toString('latin1');
  expect(pdf.startsWith('%PDF-1.4')).toBe(true);
  expect(pdf).toContain('(Menstrual cycle report) Tj');
  expect(pdf).toContain('(Symptoms, by days noted) Tj');
  expect(pdf).not.toContain('(Mood, by days noted) Tj');
});
