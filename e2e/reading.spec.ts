import { test, expect } from '@playwright/test';
import { expectFurtherReading } from './reading-check';

for (const width of [1280, 380, 320]) {
  test(`reading remains available across tabs and OS preferences at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const colorScheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto('./');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      for (const tab of ['sign-verify', 'compare', 'how-it-works', 'pqc-trio', 'about']) {
        await page.locator(`#tab-btn-${tab}`).click();
        await expectFurtherReading(page);
      }
      await page.locator('#further-reading').scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
