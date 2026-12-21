import { expect, type Page } from '@playwright/test';

// Independent citation expectations: do not import the renderer's data here.
const citations = [
  ['Sign & Verify, Compare, How It Works.', 'FIPS 204: Module-Lattice-Based Digital Signature Standard', '10.6028/NIST.FIPS.204', 'CL11488'],
  ['PQC Trio: key establishment.', 'FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard', '10.6028/NIST.FIPS.203', 'CL11489'],
  ['PQC Trio: hash-based signatures.', 'FIPS 205: Stateless Hash-Based Digital Signature Standard', '10.6028/NIST.FIPS.205', 'CL11486'],
] as const;

export async function expectFurtherReading(page: Page): Promise<void> {
  const section = page.locator('#further-reading');
  await expect(section).toHaveCount(1);
  await expect(section).toBeVisible();
  await expect(section.getByRole('heading', { name: 'Further reading', exact: true })).toBeVisible();
  await expect(section).toHaveText([
    'Further reading',
    'These standards define the signature and key-establishment methods named in the tabs above.',
    ...citations.map(([label, title, doi]) => `${label} National Institute of Standards and Technology (US). ${title}. NIST, 2024. doi:${doi}`),
  ].join(' '), { useInnerText: true });
  expect(await section.evaluate((el) => el.closest('main, details, [hidden]') === null)).toBe(true);
  expect(await section.evaluate((el) => {
    const footer = document.querySelector('footer');
    return footer !== null && Boolean(el.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING);
  })).toBe(true);
  const items = section.getByRole('listitem');
  await expect(items).toHaveCount(citations.length);
  for (const [index, [, , doi, catalogId]] of citations.entries()) {
    await expect(items.nth(index)).toHaveAttribute('data-paper-id', catalogId);
    const link = items.nth(index).getByRole('link', { name: `doi:${doi}`, exact: true });
    await expect(link).toHaveAttribute('href', `https://doi.org/${doi}`);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
}
