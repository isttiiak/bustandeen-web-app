import { expect, test } from '@playwright/test';

// The bars of "By Day of Week" (salat analytics) once had no height: their
// percentages showed, but nothing drew. The DOM baselines cannot see that, so
// this measures the bars in a real browser.
//
// The page opens on the current month, so the demo data depends on the day of the
// month: on 2 January 2027 a bar had 0%. Hence the start, middle and end of a month.
for (const day of ['2027-01-01', '2027-01-02', '2027-01-15', '2027-01-31']) {
  test(`salat analytics: each weekday bar is as tall as its percentage (${day})`, async ({
    page,
    context,
  }) => {
    await page.clock.setFixedTime(new Date(`${day}T14:00:00+06:00`));
    await context.route(
      (url) => url.hostname !== 'localhost',
      (route) => route.abort()
    );
    await page.goto('/demo/brother');
    await expect(page.getByText('Demo Mode')).toBeVisible();
    await page.evaluate(() => {
      window.history.pushState({}, '', '/salat/analytics');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    const chart = page
      .getByRole('heading', { name: 'By Day of Week' })
      .locator('xpath=following-sibling::div');
    const columns = chart.locator('[data-tip]');
    await expect(columns).toHaveCount(7);

    // Polled: the bars grow for half a second.
    await expect(async () => {
      const bars = await columns.evaluateAll((els) =>
        els.map((el) => {
          const bar = el.querySelector<HTMLElement>('.bg-brand-emerald')!;
          return {
            percent: Number(/(\d+)%/.exec(el.getAttribute('data-tip') ?? '')?.[1]),
            height: bar.getBoundingClientRect().height,
            full: bar.parentElement!.getBoundingClientRect().height,
          };
        })
      );
      for (const { percent, height, full } of bars) {
        expect(full).toBeGreaterThan(40);
        expect(percent).toBeGreaterThan(6);
        expect(percent).toBeLessThanOrEqual(100);
        expect(Math.abs(height - (full * percent) / 100)).toBeLessThan(1);
      }
    }).toPass({ timeout: 10_000 });
  });
}
