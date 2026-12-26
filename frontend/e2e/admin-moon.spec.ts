import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { adminRead } from './adminData.js';
import { mockAdmin, openPanel } from './adminMock.js';

// Step 4 of the Hijri date plan: the moon-sighting form with the two possible
// dates. Records are test fixtures, not real committee decisions.

test.use({ serviceWorkers: 'block' });

const PAGE = '/admin/practice/general/admin/moon-sighting';
const form = (page: Page) => page.getByTestId('moon-form');
const radio = (page: Page, name: RegExp | string) => form(page).getByRole('radio', { name });
const save = (page: Page) => form(page).getByRole('button', { name: 'Add record' });

test('two dates from the last record, none chosen; entered, changed, and never 31 days', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-01-08T19:30:00+06:00'));
  await page.goto(PAGE);
  const month = form(page).getByLabel('Hijri month and year');

  // No record yet: the month before is missing, so the date is typed.
  await month.selectOption({ label: 'Rajab' });
  await expect(form(page)).toContainText(
    'Jumada al-Akhirah 1448, the month before, has not been entered.'
  );
  await form(page)
    .getByLabel(/^The 1st of Rajab 1448/)
    .fill('2026-12-11');
  await save(page).click();
  await expect(form(page)).toContainText('Rajab 1448 is already entered.');

  // Opened again on the 29th: Sha'ban, with its two dates and nothing chosen.
  await month.selectOption({ label: "Sha'ban" });
  await expect(form(page)).toContainText('Rajab 1448 began on Friday 11 December 2026');
  await expect(radio(page, /^Saturday 9 January 2027/)).not.toBeChecked();
  await expect(radio(page, /^Sunday 10 January 2027/)).not.toBeChecked();
  await expect(save(page)).toBeDisabled();

  // A date that would give Rajab 31 days cannot be saved.
  await radio(page, 'Another date').check();
  await form(page)
    .getByLabel(/^The 1st of Sha'ban 1448/)
    .fill('2027-01-11');
  await expect(page.getByRole('alert')).toContainText('Rajab would then have 31 days');
  await expect(save(page)).toBeDisabled();

  await radio(page, /^Sunday 10 January 2027/).check();
  await expect(form(page).getByLabel(/^Note shown to users/)).toHaveValue(
    "National Moon Sighting Committee: Sha'ban 1448 begins on Sunday 10 January 2027."
  );
  await expect(save(page)).toBeEnabled();
  await expect(page.getByTestId('moon-preview')).toContainText(
    "in Bangladesh, Saturday 9 January shows as 30 Rajab and Sunday 10 January as 1 Sha'ban."
  );
  // Colours are measured once the button has faded in.
  await expect
    .poll(() =>
      page.evaluate(() => document.getAnimations().filter((x) => x instanceof CSSTransition).length)
    )
    .toBe(0);
  const { violations } = await new AxeBuilder({ page })
    .include('[data-testid="moon-form"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await save(page).click();
  await expect(form(page)).toContainText('It began on Sunday 10 January 2027 (Rajab had 30 days).');

  // A wrong entry is changed in one step; the old one stays in the list.
  await form(page).getByRole('button', { name: 'Change the date' }).click();
  await expect(radio(page, /^Sunday 10 January 2027.*entered now/)).not.toBeChecked();
  await radio(page, /^Saturday 9 January 2027/).check();
  await form(page).getByRole('button', { name: 'Save the new date' }).click();
  await expect(form(page)).toContainText('It began on Saturday 9 January 2027 (Rajab had 29 days)');
  await expect(page.getByText('(deactivated)')).toHaveCount(1);

  // Ramadan is next, but not before the 29th of Sha'ban is it offered.
  await month.selectOption({ label: 'Shawwal' });
  await form(page).getByRole('button', { name: 'Enter Ramadan 1448 first' }).click();
  await expect(radio(page, /^Sunday 7 February 2027/)).toBeVisible();
});

test('opens on the month that is due, and a change names the record it replaces', async ({
  page,
}) => {
  const rec = (id: string, hijriMonth: number, startDate: string) => ({
    _id: id.repeat(24),
    country: 'BD',
    hijriYear: 1448,
    hijriMonth,
    startDate,
    note: 'Fixture',
    active: true,
    createdBy: 'ansar@example.test',
    createdAt: '2027-01-01T00:00:00Z',
  });
  const records = [rec('a', 7, '2026-12-11')];
  await page.clock.install({ time: new Date('2027-01-09T09:00:00+06:00') });
  await mockAdmin(page, {
    api: (path, method) =>
      path.endsWith('/admin/moon-sighting')
        ? method === 'POST'
          ? [409, { ok: false, error: 'This record was changed meanwhile.' }]
          : [200, { ok: true, records }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/moon-sighting');
  // Umm al-Qura would say Ramadan here.
  await expect(form(page)).toContainText("The first day of Sha'ban 1448 in Bangladesh");

  records.unshift(rec('b', 8, '2027-01-10'));
  await page.reload();
  await form(page).getByRole('button', { name: 'Change the date' }).click();
  await radio(page, /^Saturday 9 January 2027/).check();
  const request = page.waitForRequest((r) => r.method() === 'POST');
  await form(page).getByRole('button', { name: 'Save the new date' }).click();
  expect((await request).postDataJSON()).toMatchObject({
    startDate: '2027-01-09',
    replaces: 'b'.repeat(24),
  });
  await expect(page.getByRole('alert')).toContainText('This record was changed meanwhile.');
});
