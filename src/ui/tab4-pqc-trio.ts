/**
 * Tab 4 — NIST PQC Trio Completion Panel
 * Reference: NIST FIPS 204 — https://csrc.nist.gov/pubs/fips/204/final
 */

import { cite } from './provenance';
import { fidelityBadge } from './fidelity';

const CRYPTO_COMPARE_BASE = 'https://github.com/systemslibrarian/crypto-compare';

export function renderPQCTrio(container: HTMLElement): void {
  container.innerHTML = `
    <div class="card">
      <h2>The NIST Post-Quantum Cryptography Trio</h2>
      <p class="text-sm text-muted mb-1">Three standards published in August 2024 cover two different jobs: establishing shared secrets and authenticating data with signatures. Secure applications also need symmetric encryption, key management, and a defined protocol.</p>

      <div class="trio-grid">
        <div class="trio-card">
          <h3>ML-KEM</h3>
          <div class="fips">FIPS 203 — Key Encapsulation</div>
          <p>Lattice-based key encapsulation mechanism for establishing shared secrets. Based on Module-LWE.</p>
          <p class="mt-1"><a href="${CRYPTO_COMPARE_BASE}" target="_blank" rel="noopener">→ kyber-vault demo</a></p>
        </div>
        <div class="trio-card current">
          <h3>ML-DSA</h3>
          <div class="fips">FIPS 204 — Digital Signatures ← this demo</div>
          <p>Lattice-based digital signatures for authentication and integrity. Based on MLWE and SelfTargetMSIS assumptions. A signature authenticates data; it does not encrypt it.</p>
        </div>
        <div class="trio-card">
          <h3>SLH-DSA</h3>
          <div class="fips">FIPS 205 — Hash-Based Signatures</div>
          <p>Stateless hash-based signatures. Conservative backup — relies only on hash function security.</p>
          <p class="mt-1"><a href="${CRYPTO_COMPARE_BASE}" target="_blank" rel="noopener">→ sphincs-ledger demo</a></p>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>How Key Establishment and Signatures Fit Together</h2>
      ${fidelityBadge('concept', 'workflow')}
      <p class="text-sm text-muted mb-1">This conceptual workflow combines ML-KEM, ML-DSA, and AES-GCM. It sketches their roles rather than specifying a complete protocol. SLH-DSA is a separate signature option, not a required extra step. The parties must first obtain trusted verification keys.</p>

      <div class="workflow">
        <div class="wf-step"><span class="wf-text">Bob publishes his <strong>ML-DSA verification key</strong> and <strong>ML-KEM encapsulation key</strong>.</span></div>
        <div class="wf-step"><span class="wf-text">Using a trusted copy of Bob's verification key, Alice checks his <strong>ML-DSA signature</strong> binding his ML-KEM key to the intended identity and protocol context.</span></div>
        <div class="wf-step"><span class="wf-text">Alice <strong>encapsulates a shared secret</strong> using Bob's ML-KEM public key (kyber-vault).</span></div>
        <div class="wf-step"><span class="wf-text">The protocol derives an <strong>AES-256-GCM</strong> key from the shared secret and context. Alice encrypts with a nonce unique for that key.</span></div>
        <div class="wf-step"><span class="wf-text">Alice <strong>signs the ciphertext</strong> with her ML-DSA private key.</span></div>
        <div class="wf-step"><span class="wf-text">Bob <strong>verifies</strong> Alice's signature, <strong>decapsulates</strong> the shared secret, <strong>decrypts</strong> the message.</span></div>
        <div class="wf-step"><span class="wf-text"><strong>Goal:</strong> authenticated, confidential communication. Achieving it also depends on transcript binding, replay handling, trusted keys, and secure implementations.</span></div>
      </div>
      <p class="text-sm text-muted mt-1">For KEM composition and authentication requirements, see <a href="https://doi.org/10.6028/NIST.SP.800-227">NIST SP 800-227, §§4 and 5.2</a>.</p>
    </div>

    <div class="card">
      <h2>Where These Standards Are Deployed</h2>
      <div class="info-grid">
        <div class="info-item info-item-left">
          <div class="label">ML-KEM (FIPS 203)</div>
          <p class="text-sm text-muted mt-1">Deployed in browser and CDN TLS key exchange and in messaging key agreement.</p>
        </div>
        <div class="info-item info-item-left">
          <div class="label">ML-DSA (FIPS 204)</div>
          <p class="text-sm text-muted mt-1">Being profiled for X.509 certificates, code signing and protocol authentication.</p>
        </div>
        <div class="info-item info-item-left">
          <div class="label">SLH-DSA (FIPS 205)</div>
          <p class="text-sm text-muted mt-1">Positioned for long-lived signatures where a conservative, hash-only assumption is preferred.</p>
        </div>
      </div>
      <p class="text-sm text-muted mt-1">
        Deployment moves faster than any citation this page could pin, so the descriptions above are
        deliberately general: they are not sourced to a primary document and should not be read as
        current product claims. NIST's <strong>final transition report (27 October 2026)</strong>
        deprecates quantum-vulnerable public-key algorithms after 2030 and disallows their use
        under NIST standards and guidelines after 2035 ${cite('transition')}. Earlier targets
        remain for prioritized federal systems: key establishment by 31 December 2030 and
        signatures by 31 December 2031. These are not universal private-sector deadlines.
      </p>
      <p class="text-sm text-muted mt-1"><em>On publication NIST described FIPS 204 as "intended as the primary standard for protecting digital signatures" and FIPS 205 as "intended as a backup method in case ML-DSA proves vulnerable."</em> ${cite('primaryStandard')}</p>
    </div>

    <div class="card">
      <h2>NIST PQC Timeline</h2>
      ${fidelityBadge('concept', 'timeline')}
      <div class="timeline">
        <div class="tl-item"><span class="tl-year">2016</span> — NIST announces Post-Quantum Cryptography standardization process</div>
        <div class="tl-item"><span class="tl-year">2017</span> — First round: 82 submissions received, 69 of them accepted as complete and proper first-round candidates, including CRYSTALS-Dilithium ${cite('firstRoundCounts')}</div>
        <div class="tl-item"><span class="tl-year">2019</span> — Second round: 26 candidates advance</div>
        <div class="tl-item"><span class="tl-year">2020</span> — Third round: 7 finalists and 8 alternates selected</div>
        <div class="tl-item"><span class="tl-year">2022</span> — CRYSTALS-Dilithium, CRYSTALS-Kyber, and SPHINCS+ selected for standardization</div>
        <div class="tl-item"><span class="tl-year">Aug 2024</span> — <strong>FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA)</strong> published as final standards. The submissions were <em>renamed and revised</em> in the process: ML-DSA is not a relabelled CRYSTALS-Dilithium ${cite('lineage')}.</div>
      </div>
    </div>
  `;
}
