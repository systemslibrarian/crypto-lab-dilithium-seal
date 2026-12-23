import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

// Independent citation expectations: do not import the generator's data here.
// [label, citation, doi, catalogId, note], in reading order.
const citations = [
  ['Sign & Verify, Compare, How It Works', 'National Institute of Standards and Technology (US). FIPS 204: Module-Lattice-Based Digital Signature Standard. NIST, 2024.', '10.6028/NIST.FIPS.204', 'CL11488', 'The ML-DSA standard this lab runs: key generation, signing and verification, and the three parameter sets whose key and signature sizes the Sign & Verify and Compare tabs print.'],
  ['Original CRYSTALS-Dilithium paper', 'Léo Ducas, Eike Kiltz, Tancrède Lepoint, Vadim Lyubashevsky, Peter Schwabe, Gregor Seiler and Damien Stehlé. CRYSTALS-Dilithium: A Lattice-Based Digital Signature Scheme. IACR Transactions on Cryptographic Hardware and Embedded Systems (TCHES), 2018(1), 2018.', '10.46586/tches.v2018.i1.238-268', 'CL234', "Presents Dilithium, the lattice-based signature scheme submitted to NIST's post-quantum call that ML-DSA was standardized from, designed to avoid discrete Gaussian sampling; the Attribution card in How It Works and the standards-status panel on the About tab show where final ML-DSA departs from it."],
  ['Original Fiat-Shamir with aborts paper', 'Vadim Lyubashevsky. Fiat-Shamir with Aborts: Applications to Lattice and Factoring-Based Signatures. Advances in Cryptology (ASIACRYPT), 2009.', '10.1007/978-3-642-10366-7_35', 'CL15989', "Introduces Fiat-Shamir with aborts for lattice-based and factoring-based signatures, the abort-and-retry signing that ML-DSA's rejection loop comes from: the loop that the How It Works tab animates and times."],
  ['Lattice-reduction estimates for MSIS', 'Xiaohan Zhang, Zijian Zhou and Longjiang Qu. Refined Approx-SVP Rank Reduction Conditions and Adaptive Lattice Reduction for MSIS Security Estimation. IACR Transactions on Cryptographic Hardware and Embedded Systems (TCHES), 2026(4), 2026.', '10.46586/tches.v2026.i4.397-422', 'CL1451', 'Refines the cost model for lattice reduction against the MSIS problem and, applied to Dilithium, gives model-dependent estimates 3.65 to 6.09 bits below the conservative Core-SVP baseline: the research update in the How It Works tab, an estimate rather than a key recovery.'],
  ['Side-channel key recovery from rejected signatures', 'Yuanyuan Zhou, Weijia Wang, Yiteng Sun and Yu Yu. Rejected Signatures’ Challenges Pose New Challenges: Key Recovery of CRYSTALS-Dilithium via Side-Channel Attacks. IACR Transactions on Cryptographic Hardware and Embedded Systems (TCHES), 2025(4), 2025.', '10.46586/tches.v2025.i4.817-847', 'CL1465', "Recovers the Dilithium private key from the challenges and responses of rejected signing attempts, read from single power traces of an ARM Cortex-M4: the attempts that the How It Works loop throws away must stay secret too, and the loop's timing is not its only leak."],
  ['Key recovery from randomness leakage', 'Simon Damm, Nicolai Kraus, Alexander May, Julian Nowakowski and Jonas Thietke. One (Noisy) Bit to Rule Them All: Key Recovery from Randomness Leakage in ML-DSA. Journal of Cryptology 39(4), 2026.', '10.1007/s00145-026-09584-7', 'CL35548', "Recovers a 256-dimensional part of an ML-DSA-44 secret key from one leaked bit of the masking vector y per signature, even when that bit is noisy, by turning the leaks into an Integer LWE problem: the kind of leakage-assisted attack the About tab's implementation leakage card describes and this browser demo does not reproduce."],
  ['PQC Trio: key establishment', 'National Institute of Standards and Technology (US). FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard. NIST, 2024.', '10.6028/NIST.FIPS.203', 'CL11489', 'The ML-KEM standard, the lattice key-establishment method that the PQC Trio tab pairs with ML-DSA signatures.'],
  ['PQC Trio: hash-based signatures', 'National Institute of Standards and Technology (US). FIPS 205: Stateless Hash-Based Digital Signature Standard. NIST, 2024.', '10.6028/NIST.FIPS.205', 'CL11486', 'The SLH-DSA standard, the hash-based signature that the Compare and PQC Trio tabs set beside ML-DSA as the backup that relies only on hash-function security.'],
] as const;

const INTRO =
  'The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.';

// The catalog identity of each entry lives in src/reading.json (the generated markup
// carries no catalog id), so it is checked there, entry by entry, in reading order.
const records = JSON.parse(readFileSync(new URL('../src/reading.json', import.meta.url), 'utf8')) as {
  doi: string;
  catalogId: string;
}[];

export async function expectFurtherReading(page: Page): Promise<void> {
  expect(records.map((r) => [r.doi, r.catalogId])).toEqual(citations.map(([, , doi, catalogId]) => [doi, catalogId]));
  const section = page.locator('#further-reading');
  await expect(section).toHaveCount(1);
  await expect(section).toBeVisible();
  await expect(section.getByRole('heading', { name: 'Further reading', exact: true })).toBeVisible();
  await expect(section).toHaveText([
    'Further reading',
    INTRO,
    ...citations.map(([label, citation, doi, , note]) => `${label}. ${citation} doi:${doi}. ${note}`),
  ].join(' '), { useInnerText: true });
  expect(await section.evaluate((el) => el.closest('main, details, [hidden]') === null)).toBe(true);
  expect(await section.evaluate((el) => {
    const footer = document.querySelector('footer');
    return footer !== null && Boolean(el.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING);
  })).toBe(true);
  const items = section.getByRole('listitem');
  await expect(items).toHaveCount(citations.length);
  for (const [index, [, , doi]] of citations.entries()) {
    const link = items.nth(index).getByRole('link', { name: `doi:${doi}`, exact: true });
    await expect(link).toHaveAttribute('href', `https://doi.org/${doi}`);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
}
