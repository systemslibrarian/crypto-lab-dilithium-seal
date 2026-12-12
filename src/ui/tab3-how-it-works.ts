/**
 * Tab 3 — How ML-DSA Works (Interactive Stepper)
 * Reference: NIST FIPS 204 — https://csrc.nist.gov/pubs/fips/204/final
 *
 * Progressive disclosure: a plain-language "zero-knowledge intuition" card comes
 * first (the scaffold), then the five algebra steps expand on demand. Two steps
 * carry live, honest visualizations (Fiat-Shamir aborts; Module-LWE).
 */

import { renderFiatShamir, renderModuleLWE } from './viz-render';
import { renderTimingVariability } from './timing-variability';
import { cite } from './provenance';
import { fidelityBadge, fidelityLegend } from './fidelity';
import { FIPS_204_EDITION, formatDate } from '../data/sources';

interface StepInfo {
  title: string;
  body: string;
  /** id of an empty mount point in `body` to fill with an interactive viz. */
  viz?: 'fiat-shamir' | 'module-lwe';
}

const STEPS: StepInfo[] = [
  {
    title: 'The Two Hard Problems',
    body: `
      <p>Two lattice-problem families explain ML-DSA's foundation. FIPS 204, §3.2 names MLWE and the SelfTargetMSIS variant of MSIS as its computational assumptions:</p>
      <div class="math-block">
        <div class="label-tag">Module-LWE (Learning With Errors)</div>
        Given random matrix <strong>A</strong> and vector <strong>t = As + e (mod q)</strong>, recover <strong>s</strong>.
        Entries are polynomials, arithmetic wraps modulo q, and the small error e is unknown. Appropriate parameters are believed to make recovery hard for classical and quantum attackers.
      </div>
      <div class="math-block">
        <div class="label-tag">Module-SIS (Short Integer Solution)</div>
        Given random matrix <strong>A</strong>, find a short, <strong>nonzero</strong> vector <strong>x</strong> such that <strong>Ax = 0 (mod q)</strong>.
        "Short" means a specified norm bound; the zero vector is excluded. Hardness depends on the parameters. This plain MSIS equation introduces the family, not the complete SelfTargetMSIS assumption used for ML-DSA.
      </div>
      <p class="mt-1">At ML-DSA's parameter sets, no known quantum algorithm solves either problem efficiently. Shor's algorithm, which breaks RSA and ECDSA, does not apply to lattice problems. This is why ML-DSA is considered post-quantum secure. Quantum algorithms that are asymptotically fast on these problems were published in November 2026, but only as the ring degree grows far beyond ML-DSA's n = 256 ${cite('galacticModule')}. (See step 5 for an interactive "why" and what that result does and does not change.)</p>
    `,
  },
  {
    title: 'Key Generation',
    body: `
      <p>KeyGen produces a public key for verification and a secret key for signing.</p>
      <div class="math-block">
        <div class="label-tag">Secret vectors</div>
        Sample <strong>s₁</strong> and <strong>s₂</strong> with small coefficients
        (each coefficient drawn uniformly from −η to η by rejection sampling) ${cite('secretSampling')}
      </div>
      <div class="math-block">
        <div class="label-tag">Public key computation</div>
        <strong>t = As₁ + s₂ (mod q)</strong><br>
        where <strong>A</strong> is a public random matrix derived from a seed ρ
      </div>
      <div class="math-block">
        <div class="label-tag">Keys</div>
        Public key: <strong>(ρ, t₁)</strong> — where t₁ is the high-order bits of t<br>
        Secret key: <strong>(ρ, K, tr, s₁, s₂, t₀)</strong> — includes low-order bits t₀
      </div>
      <p class="mt-1">Recovering s₁ from (A, t) requires solving the Module-LWE problem — believed hard for both classical and quantum computers.</p>
    `,
  },
  {
    title: 'Signing (Fiat-Shamir with Aborts)',
    viz: 'fiat-shamir',
    body: `
      <p>ML-DSA uses the "Fiat-Shamir with aborts" paradigm. The abort mechanism is what distinguishes it from schoolbook Schnorr — it prevents signatures from leaking the private key. <strong>Run the visualization below to watch the reject-and-retry loop happen for real</strong>, then read the exact algebra beneath it.</p>

      <div id="mount-fiat-shamir" class="viz-mount"></div>

      <h3 class="mt-2">The loop you cannot see, measured</h3>
      <div id="mount-timing-variability" class="viz-mount"></div>

      <p class="mt-1 annot" id="exact-signer-note"><span class="annot-label">Research update — 8 December 2026 (theoretical preprint · bounds conditional on the stated query budget):</span> Garg's audit of lattice-based signatures ${cite('gargExactSigner')} asks whether real signers sample exactly the distribution their security proofs assume. For ML-DSA as standardized in FIPS 204, they do: the masking vector y is drawn uniformly from a box and the abort test is an integer comparison, and the paper reports that "All three errors for standardized ML-DSA are zero." The approximation gaps it measures concern other designs, namely Falcon's Gaussian sampler and hyperball or discrete-Gaussian variants of Dilithium such as Dilithium-G, not the ML-DSA implemented here. The paper reports no attack or forgery, and this demo does not execute its analysis.</p>

      <details class="math-details">
        <summary>Show the exact FIPS 204 algebra</summary>
        <div class="math-block">
          <div class="label-tag">1. Mask</div>
          Sample a random masking vector <strong>y</strong> with coefficients bounded by γ₁
        </div>
        <div class="math-block">
          <div class="label-tag">2. Commit</div>
          Compute commitment <strong>w = Ay (mod q)</strong>
        </div>
        <div class="math-block">
          <div class="label-tag">3. Challenge</div>
          Hash the message and commitment: <strong>c̃ = H(μ ∥ w₁)</strong><br>
          Derive challenge polynomial <strong>c</strong> from c̃ (exactly τ coefficients of ±1)
        </div>
        <div class="math-block">
          <div class="label-tag">4. Respond (with possible abort)</div>
          Compute <strong>z = y + cs₁</strong><br>
          If ‖z‖∞ ≥ γ₁ − β → <strong>ABORT and retry</strong> (z too large, would leak s₁)<br>
          Check hint conditions → if they fail → <strong>ABORT and retry</strong>
        </div>
        <div class="math-block">
          <div class="label-tag">5. Output</div>
          Signature: <strong>(c̃, z, h)</strong> where h is a hint vector
        </div>
        <p class="mt-1">The abort–retry loop runs a handful of times on average. FIPS 204 Table 1 gives expected repetitions of <strong>4.25, 5.1 and 3.85</strong> for ML-DSA-44, -65 and -87 ${cite('repetitions')}. NIST's errata spreadsheet records that these "are not quite accurate" — line 28 of Algorithm 7 had not been accounted for — and that the table <em>will be</em> updated to <strong>4.36, 5.14 and 3.91</strong>. That correction is not yet an official change to the standard, so the published figures are shown above and the pending ones here. Without aborts, statistical analysis of many signatures could recover s₁.</p>
      </details>
    `,
  },
  {
    title: 'Verification',
    body: `
      <p>Verification checks that the signature was created by someone who knows s₁, without revealing s₁.</p>
      <div class="math-block">
        <div class="label-tag">1. Recompute commitment</div>
        Compute <strong>w'₁ = UseHint(h, Az − ct₁·2^d, 2γ₂)</strong><br>
        This recovers the high-order bits of the original commitment
      </div>
      <div class="math-block">
        <div class="label-tag">2. Recompute challenge</div>
        Compute <strong>c̃' = H(μ ∥ w'₁)</strong>
      </div>
      <div class="math-block">
        <div class="label-tag">3. Check</div>
        Verify <strong>c̃' = c̃</strong> (challenge matches)<br>
        Verify <strong>‖z‖∞ &lt; γ₁ − β</strong> (response is short enough)<br>
        Verify hint <strong>h</strong> has at most ω non-zero entries
      </div>
      <p class="mt-1">If all checks pass, the signature is valid. The verifier is convinced the signer knew s₁ because only someone with s₁ could produce a short z that satisfies the challenge equation.</p>
    `,
  },
  {
    title: 'What Post-Quantum Security Means',
    viz: 'module-lwe',
    body: `
      <p>Shor's algorithm supplies efficient quantum algorithms for <strong>factoring</strong> and <strong>discrete logarithms</strong>, which threaten RSA and ECDSA on sufficiently capable hardware. That result does not settle the difficulty of ML-DSA's lattice assumptions. <strong>Drag the error slider below</strong> to see how unknown errors change a tiny modular system. This illustrates the problem; it cannot demonstrate quantum resistance.</p>

      <div id="mount-module-lwe" class="viz-mount"></div>

        <p class="mt-1 annot" id="galactic-research-note"><span class="annot-label">Research update — November 2026:</span> A paper from Anthropic gives quantum algorithms for search Module-LWE and Module-SIS over the same kind of ring ML-DSA uses, Z[x]/(xⁿ + 1), that are quasi-polynomial as n grows ${cite('galacticModule')}. ML-DSA fixes n = 256 and gains security by raising the module rank instead, and the authors state the algorithms are galactic: "not practical for the parameter sets of ML-KEM and ML-DSA". At these parameters they are far slower than the attacks already known. It does not change FIPS 204 security categories, and this demo does not execute it. What it does change is the statement, common until now, that no quantum algorithm does better than a modest, Grover-style speedup on these problems: asymptotically, one does.</p>

        <p class="mt-1 annot" id="msis-research-note"><span class="annot-label">Research update — 16 October 2026:</span> Zhang, Zhou and Qu report Dilithium attack-cost estimates 3.65–6.09 bits below their conservative Core-SVP baseline ${cite('refinedMsis')}. This revision of TCHES 2026 research is model-dependent extrapolation supported by lattice experiments, not demonstrated production-key recovery. It does not change FIPS 204 security categories. Do not subtract that difference from the unrelated historical estimates below. This demo does not execute the research attack.</p>

      <details class="math-details">
        <summary>Show the complexity comparison</summary>
        <div class="math-block">
          <div class="label-tag">Classical schemes (broken by quantum)</div>
          RSA: security ← factoring N = p·q → Shor's solves in O((log N)³)<br>
          ECDSA: security ← discrete log on elliptic curves → Shor's solves in O((log p)³)
        </div>
        <div class="math-block">
          <div class="label-tag">ML-DSA (quantum resistant)</div>
          Module-LWE / Module-SIS at ML-DSA's parameters (n = 256): no known practical quantum attack<br>
          Best known quantum speedup at these sizes: Grover-style, on lattice sieving — modest, not Shor-like<br>
          Asymptotically, as the ring degree n grows: quasi-polynomial quantum algorithms (November 2026) — galactic, not practical for ML-DSA ${cite('galacticModule')}
        </div>
        <p class="mt-1"><strong>ML-DSA-65 is claimed to be in NIST security strength category 3</strong> ${cite('categories')}. It is tempting to restate that as a bit count, and FIPS 204 explicitly declines to: "security strength is not described by a single number, such as '128 bits of security'" ${cite('notOneNumber')}. A category is a claim that breaking the scheme costs at least as much as breaking a named block cipher or hash, under any realistic model of computation.</p>
        <p class="mt-1 annot"><span class="annot-label">Where the "165-bit" figure some pages quote comes from:</span> the round-3 <em>CRYSTALS-Dilithium</em> submission, whose Table 1 lists Quantum Core-SVP estimates of 112, 165 and 229 bits for NIST levels 2, 3 and 5 ${cite('round3CoreSvp')}. That is a competition-era estimate for the submission, not a property FIPS 204 states about ML-DSA, and this page does not present it as one.</p>
      </details>
    `,
  },
];

export function renderHowItWorks(container: HTMLElement): void {
  container.innerHTML = `
    <div class="card intuition-card">
      <h2>Start here: the one-sentence idea</h2>
      ${fidelityBadge('concept', 'intuition')}
      <p class="intuition-lead">
        A signature is a way to <strong>prove you know a secret</strong> without ever showing it.
      </p>
      <div class="intuition-flow" role="list">
        <div class="intuition-step" role="listitem">
          <span class="intuition-icon" aria-hidden="true">🔑</span>
          <strong>Hold a secret.</strong> The signer keeps a small secret vector
          <span class="mono">s₁</span>. Its "public key" reveals only a scrambled function of it.
        </div>
        <div class="intuition-step" role="listitem">
          <span class="intuition-icon" aria-hidden="true">🎲</span>
          <strong>Answer a random challenge.</strong> Each signature answers a fresh random
          challenge <span class="mono">c</span> tied to the message. Only someone holding
          <span class="mono">s₁</span> can answer correctly.
        </div>
        <div class="intuition-step" role="listitem">
          <span class="intuition-icon" aria-hidden="true">🎭</span>
          <strong>Hide behind a mask.</strong> The answer is blinded with a random mask
          <span class="mono">y</span>, so it proves knowledge of <span class="mono">s₁</span>
          without leaking it. If the mask ever fails to hide it, the signer throws the attempt
          away and retries — the "abort" loop.
        </div>
      </div>
      <p class="text-sm text-muted mt-1">
        That is the whole scheme. Everything below is that idea made precise — including two
        pieces you can drive yourself: the abort loop (step 3) and the lattice hardness (step 5).
        Beginners can stop at the intuition; the algebra is one expand away for anyone who wants it.
      </p>
    </div>

    ${fidelityLegend()}

    <div class="card">
      <h2>How ML-DSA Works</h2>
      ${fidelityBadge('concept', 'stepper')}
      <p class="text-sm text-muted mb-1">A five-step walkthrough of the Module-LWE + Module-SIS mathematical foundation. Click or press Enter on each step to expand. Steps 3 and 5 are interactive.</p>
      <div class="stepper" id="stepper"></div>
    </div>

    <div class="card">
      <h2>Attribution</h2>
      <p class="text-sm text-muted">CRYSTALS-Dilithium was designed by Léo Ducas, Eike Kiltz, Tancrède Lepoint, Vadim Lyubashevsky, Peter Schwabe, Gregor Seiler, and Damien Stehlé.</p>
      <p class="text-sm text-muted mt-1">Submitted to the NIST Post-Quantum Cryptography process in 2017. Selected as a third-round finalist in 2020, then chosen for standardization in 2022. NIST published <strong>ML-DSA</strong> from it in FIPS 204 on ${formatDate(FIPS_204_EDITION.published)} — a different document with different encodings, not a rename ${cite('lineage')}. What this demo executes is ML-DSA.</p>
      <p class="text-sm text-muted mt-1"><strong>Connection to ML-KEM:</strong> Both ML-DSA and ML-KEM (FIPS 203, demonstrated in <a href="https://github.com/systemslibrarian/crypto-compare" target="_blank" rel="noopener">kyber-vault</a>) use the Module-LWE problem — the same mathematical foundation applied to different cryptographic goals (signatures vs key encapsulation).</p>
    </div>
  `;

  const stepper = document.getElementById('stepper')!;
  STEPS.forEach((step, i) => {
    // A step is a container whose ONLY interactive trigger is the title <button>.
    // The body (which may itself contain buttons, a slider, a <details>) is a
    // sibling region — never nested inside the trigger — so there is no
    // nested-interactive WCAG violation once every step is expanded.
    const div = document.createElement('div');
    div.className = `step${i === 0 ? ' active' : ''}`;
    div.innerHTML = `
      <button type="button" class="step-title" id="step-btn-${i}"
              aria-expanded="${i === 0 ? 'true' : 'false'}" aria-controls="step-body-${i}">
        ${step.title}
      </button>
      <div class="step-body" id="step-body-${i}" role="region" aria-labelledby="step-btn-${i}">${step.body}</div>
    `;

    // Mount interactive vizzes once (they hold live state).
    if (step.viz === 'fiat-shamir') {
      const mount = div.querySelector<HTMLElement>('#mount-fiat-shamir');
      if (mount) renderFiatShamir(mount);
      // The real signer's timing, immediately below the toy model of the loop
      // that causes it: mechanism, then observable consequence.
      const timing = div.querySelector<HTMLElement>('#mount-timing-variability');
      if (timing) renderTimingVariability(timing);
    } else if (step.viz === 'module-lwe') {
      const mount = div.querySelector<HTMLElement>('#mount-module-lwe');
      if (mount) renderModuleLWE(mount);
    }

    const btn = div.querySelector<HTMLButtonElement>('.step-title')!;
    btn.addEventListener('click', () => {
      stepper.querySelectorAll('.step').forEach((s) => s.classList.remove('active'));
      stepper.querySelectorAll('.step-title').forEach((b) => b.setAttribute('aria-expanded', 'false'));
      div.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
    });
    stepper.appendChild(div);
  });
}
