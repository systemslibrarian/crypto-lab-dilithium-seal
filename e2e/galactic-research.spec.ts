import { test, expect } from '@playwright/test';

test('galactic module-lattice note is visible and scoped to asymptotic parameters', async ({ page }) => {
  await page.goto('./');
  await page.locator('#tab-btn-how-it-works').click();
  await page.locator('#step-btn-4').click();
  const note = page.locator('#galactic-research-note');
  await expect(note).toBeVisible();
  await expect(note).toContainText('November 2026');
  await expect(note).toContainText('not practical for the parameter sets of ML-KEM and ML-DSA');
  await expect(note).toContainText('does not change FIPS 204 security categories');
  await expect(note.locator('a')).toHaveAttribute(
    'href',
    /github\.com\/anthropics\/formal-math\/blob\/[0-9a-f]{40}\/lattices\/papers\/01-quasi-polynomial-quantum-algorithms\.pdf$/
  );
  // The retired absolute claim must not come back.
  await expect(page.locator('body')).not.toContainText('no known quantum algorithm faster than classical');
  await expect(page.locator('body')).not.toContainText("No known quantum algorithm beats classical by more than Grover's quadratic factor");
});
