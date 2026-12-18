import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

test('document edits, signer edits and rekeying retire the previous seal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('.');
  const keygen = page.locator('#btn-keygen');
  const seal = page.locator('#btn-seal');
  const exportSeal = page.locator('#btn-export-seal');
  const doc = page.locator('#doc-input');
  const signer = page.locator('#signer-name');
  const output = page.locator('#seal-output');

  await keygen.press('Enter');
  await doc.fill('Initial classroom draft');
  await seal.press('Enter');
  await expect(output.getByText(/SEALED & VERIFIED/)).toBeVisible();
  await expect(exportSeal).toBeEnabled();
  await doc.fill('Revised classroom café 🧪');
  await expect(output).toBeEmpty();
  await expect(exportSeal).toBeDisabled();
  await expect(page.locator('#btn-tamper-seal')).toBeDisabled();
  await expect(page.locator('#btn-forge-seal')).toBeDisabled();

  await seal.press('Enter');
  await expect(exportSeal).toBeEnabled();
  const downloading = page.waitForEvent('download');
  await exportSeal.press('Enter');
  const downloaded = JSON.parse(await readFile((await (await downloading).path())!, 'utf8'));
  expect(downloaded.content).toBe('Revised classroom café 🧪');
  expect(downloaded.contentHash.toLowerCase()).toBe(createHash('sha256').update(downloaded.content).digest('hex'));
  await signer.fill('Classroom author');
  await expect(output).toBeEmpty();
  await expect(exportSeal).toBeDisabled();

  await seal.press('Enter');
  await expect(exportSeal).toBeEnabled();
  await keygen.press('Enter');
  await expect(output).toBeEmpty();
  await expect(exportSeal).toBeDisabled();
  const scan = await new AxeBuilder({ page }).include('#seal-output').include('#btn-seal')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('a delayed seal check cannot restore evidence for an edited document', async ({ page }) => {
  await page.goto('.');
  await page.locator('#btn-keygen').press('Enter');
  await expect(page.locator('#btn-seal')).toBeEnabled();
  await page.evaluate(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    let calls = 0;
    Object.defineProperty(crypto.subtle, 'digest', { value: async (algorithm: AlgorithmIdentifier, bytes: BufferSource) => {
      const result = await digest(algorithm, bytes);
      if (++calls === 2) {
        await new Promise<void>(resolve => {
          window.addEventListener('continue-seal-check', () => resolve(), { once: true });
          document.documentElement.dataset.sealCheckPending = 'true';
        });
      }
      return result;
    }});
  });
  await page.locator('#doc-input').fill('Initial draft');
  await page.locator('#btn-seal').press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-seal-check-pending', 'true');
  await page.locator('#doc-input').fill('New draft');
  await page.evaluate(async () => {
    window.dispatchEvent(new Event('continue-seal-check'));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  await expect(page.locator('#seal-output')).toBeEmpty();
  await expect(page.locator('#btn-export-seal')).toBeDisabled();
  await page.locator('#btn-seal').press('Enter');
  await expect(page.locator('#seal-output .badge-pass')).toContainText('CONTENT ONLY');
  await expect(page.locator('#btn-export-seal')).toBeEnabled();
});

for (const width of [1280, 380, 320]) {
  test(`normal seal verdict scopes unsigned metadata at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    // Meta-delivered frame-ancestors is a documented browser warning, tested
    // separately by the existing CSP suite; retain that limitation.
    await page.setViewportSize({ width, height: 900 });
    await page.goto('.');
    for (const variant of ['44', '65', '87']) {
      await page.locator('#variant-pills .pill', { hasText: `ML-DSA-${variant}` }).click();
      await page.locator('#btn-keygen').click();
      await expect(page.locator('#btn-seal')).toBeEnabled();
      await page.locator('#doc-input').fill('hello');
      await page.locator('#signer-name').fill('Alice');
      await page.locator('#btn-seal').click();
      await expect(page.locator('#seal-output')).toContainText('Signer label and timestamp are unsigned/unverified');
      await expect(page.locator('#seal-output .badge-pass')).toContainText('CONTENT ONLY');
      const downloading = page.waitForEvent('download');
      await page.locator('#btn-export-seal').click();
      const download = await downloading;
      const doc = JSON.parse(await readFile((await download.path())!, 'utf8'));
      doc.signerLabel = 'Mallory'; doc.timestamp = '1900-01-01';
      await page.locator('#seal-json-input').fill(JSON.stringify(doc));
      await page.locator('#btn-verify-seal').click();
      const output = page.locator('#seal-verify-output');
      await expect(output.locator('.badge-pass')).toHaveText('✓ VERIFIED — CONTENT ONLY');
      await expect(output).toContainText('valid under the included public key');
      await expect(output).toContainText('Signer label and timestamp are unsigned/unverified');
      await expect(output).toContainText('not bound to a trusted identity');
      await expect(output).not.toContainText('Signed by');
      await expect(output).not.toContainText('Mallory');
      await expect(output).not.toContainText('1900-01-01');
      doc.content = 'changed content';
      await page.locator('#seal-json-input').fill(JSON.stringify(doc));
      await page.locator('#btn-verify-seal').click();
      await expect(output.locator('.badge-fail')).toHaveText('✗ FAILED');
      await expect(output.locator('.badge-pass')).toHaveCount(0);
      await expect(output).toContainText('Signer label and timestamp are unsigned/unverified');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('sealing does not paint a success badge when its immediate verification fails', async ({ page }) => {
  await page.addInitScript(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    let checks = 0;
    Object.defineProperty(crypto.subtle, 'digest', { value: async (algorithm: AlgorithmIdentifier, bytes: BufferSource) => {
      const result = await digest(algorithm, bytes);
      const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
      if (name.toUpperCase() === 'SHA-256' && ++checks === 2) {
        // A controlled mismatch between the stored convenience hash and its
        // immediate verification. Signing/ML-DSA verification remain real.
        const changed = new Uint8Array(result); changed[0] ^= 1;
        return changed.buffer;
      }
      return result;
    }});
  });
  await page.goto('.');
  await page.locator('#btn-keygen').click();
  await expect(page.locator('#btn-seal')).toBeEnabled();
  await page.locator('#btn-seal').click();
  await expect(page.locator('#seal-output .badge-fail')).toHaveText('✗ SEAL VERIFICATION FAILED');
  await expect(page.locator('#seal-output .badge-pass')).toHaveCount(0);
  await expect(page.locator('#seal-output')).toContainText('recorded hash or content may have changed');
  await expect(page.locator('#btn-export-seal')).toBeDisabled();
});
