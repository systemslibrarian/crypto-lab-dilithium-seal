/**
 * DOM rendering for the teaching visualizations:
 *   1. Fiat-Shamir-with-aborts animator (Signing step)
 *   2. Module-LWE "add / remove the error" visual (Why quantum-hard)
 *
 * All math is delegated to fiat-shamir-viz.ts (real, live-computed). This file
 * only paints coefficient bar plots and drives the reject→retry animation.
 */

import { runSign, rerollSecret, FS_PARAMS, type SignAttempt } from './fiat-shamir-viz';
import { fidelityBadge } from './fidelity';
import { cite } from './provenance';
import { bySet } from '../data/parameters';

// ── Coefficient bar plot ────────────────────────────────────────────────────
// A signed row of bars centred on a zero baseline. Values above `bound` (when
// given) are flagged red so an oversized z reads at a glance.
function coeffBars(
  coeffs: number[],
  opts: { max: number; bound?: number; accent?: string } = { max: 1 },
): string {
  const { max, bound, accent } = opts;
  const bars = coeffs
    .map((v) => {
      const frac = Math.min(1, Math.abs(v) / max);
      const h = Math.round(frac * 100);
      const over = bound !== undefined && Math.abs(v) >= bound;
      const cls = over ? 'coeff-bar over' : accent ? `coeff-bar ${accent}` : 'coeff-bar';
      const up = v >= 0;
      // `data-coeff-height` rather than `style="height:…"`: the height is a
      // measured value and has to be inline, but an inline style ATTRIBUTE would
      // force the CSP to `style-src 'unsafe-inline'`. `applyCoeffHeights` writes
      // it through the CSSOM once the markup is in the document, which CSP does
      // not govern. Every caller that inserts these bars must call it — the
      // bars render at zero height otherwise, which the e2e gate catches.
      return `
        <div class="coeff-col" role="img" aria-label="coefficient ${v}">
          <div class="coeff-half top">${up ? `<span class="${cls}" data-coeff-height="${h}"></span>` : ''}</div>
          <div class="coeff-axis"></div>
          <div class="coeff-half bot">${!up ? `<span class="${cls}" data-coeff-height="${h}"></span>` : ''}</div>
          <div class="coeff-val">${v}</div>
        </div>`;
    })
    .join('');
  return `<div class="coeff-plot">${bars}</div>`;
}

/**
 * Write the heights the coefficient bars were rendered with.
 *
 * Called on the subtree immediately after it is inserted. See `coeffBars` for
 * why the value travels as a data attribute instead of an inline style.
 */
function applyCoeffHeights(root: ParentNode): void {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-coeff-height]'))) {
    el.style.height = `${el.dataset.coeffHeight}%`;
  }
}

function attemptCard(a: SignAttempt, idx: number): string {
  const { GAMMA1, REJECT_BOUND } = FS_PARAMS;
  const verdict = a.accepted
    ? `<span class="badge badge-pass">✓ ACCEPT — ‖z‖∞ = ${a.zNorm} &lt; ${REJECT_BOUND}</span>`
    : `<span class="badge badge-fail">✗ REJECT — ‖z‖∞ = ${a.zNorm} ≥ ${REJECT_BOUND} (would leak s₁)</span>`;
  return `
    <div class="fs-attempt ${a.accepted ? 'ok' : 'rej'}">
      <div class="fs-attempt-head">
        <span class="fs-attempt-n">Attempt ${idx + 1}</span> ${verdict}
      </div>
      <div class="fs-grid">
        <div class="fs-cell">
          <div class="fs-cap"><strong>y</strong> — random mask <span class="text-muted">(‖y‖∞ ≤ γ₁=${GAMMA1})</span></div>
          ${coeffBars(a.y, { max: GAMMA1, accent: 'mask' })}
        </div>
        <div class="fs-cell">
          <div class="fs-cap"><strong>c·s₁</strong> — secret's contribution <span class="text-muted">(small)</span></div>
          ${coeffBars(a.cs1, { max: GAMMA1, accent: 'secret' })}
        </div>
        <div class="fs-cell">
          <div class="fs-cap"><strong>z = y + c·s₁</strong> — response <span class="text-muted">(reject if any |coef| ≥ ${REJECT_BOUND})</span></div>
          ${coeffBars(a.z, { max: GAMMA1, bound: REJECT_BOUND })}
        </div>
      </div>
    </div>`;
}

export function signRunSummary(run: { attempts: Pick<SignAttempt, 'accepted'>[] }): string {
  const accepted = run.attempts.at(-1)?.accepted === true;
  const rejects = run.attempts.filter((attempt) => !attempt.accepted).length;
  if (!accepted) {
    return `Stopped at the safety cap after <strong>${rejects}</strong> rejected attempts; this run did not produce an accepted response.`;
  }
  if (rejects === 0) return 'Accepted on the first try (0 rejects this run).';
  return `This illustrative loop rejected <strong>${rejects}</strong> oversized response${rejects === 1 ? '' : 's'}, then accepted attempt ${run.attempts.length}.`;
}

/**
 * Toy parameters beside the real ones, so the gap is a number rather than an
 * adjective. "Illustrative" means nothing next to q=257 if the reader has never
 * seen q=8380417.
 */
function scaleTable(): string {
  const { N, Q, GAMMA1, BETA, TAU, ETA, REJECT_BOUND } = FS_PARAMS;
  const real = bySet('ml-dsa-65');
  const rows: [string, string, string][] = [
    ['Coefficients per polynomial (n)', String(N), '256'],
    ['Modulus (q)', String(Q), '8,380,417'],
    ['Module dimensions (k, ℓ)', '(1, 1) — a single polynomial', `(${real.k}, ${real.l})`],
    ['Secret bound (η)', String(ETA), String(real.eta)],
    ['Mask bound (γ₁)', String(GAMMA1), '2¹⁹ = 524,288'],
    ['Challenge weight (τ)', String(TAU), String(real.tau)],
    ['β = τ·η', String(BETA), String(real.beta)],
    ['Rejection bound (γ₁ − β)', String(REJECT_BOUND), (524288 - real.beta).toLocaleString()],
    ['Challenge c', 'drawn at random', 'derived by hashing μ ‖ w₁ (Fiat-Shamir)'],
    ['Hint, public key t, verification', 'not modelled', 'all present'],
  ];
  return `
    <table class="comparison-table table-prose fs-scale-table" tabindex="0">
      <caption class="sr-only">The reduced parameters used by this visualization compared with the real ML-DSA-65 values from FIPS 204.</caption>
      <thead>
        <tr>
          <th scope="col">Parameter</th>
          <th scope="col">This visualization</th>
          <th scope="col">Real ML-DSA-65</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            ([label, toy, real2]) =>
              `<tr><th scope="row">${label}</th><td class="text-yellow">${toy}</td><td>${real2}</td></tr>`
          )
          .join('')}
      </tbody>
    </table>`;
}

export function renderFiatShamir(host: HTMLElement): void {
  const { GAMMA1, BETA, TAU, ETA, REJECT_BOUND } = FS_PARAMS;
  host.innerHTML = `
    <div class="fs-viz">
      ${fidelityBadge('model', 'fiat-shamir')}
      <p class="text-sm text-muted">
        <strong>What this is not:</strong> it is not the signer. The signatures this site produces
        come from <span class="mono">@noble/post-quantum</span> running full FIPS 204 ML-DSA over a
        256-coefficient ring modulo 8,380,417. The loop below uses 8 coefficients modulo 257 so
        every number fits on screen. The rejection rule <span class="mono">‖z‖∞ &lt; γ₁ − β</span>
        and the equation <span class="mono">z = y + c·s₁</span> are faithful; the scale is not, and
        the challenge here is drawn at random rather than hashed from the commitment, so this is
        the interactive proof that Fiat-Shamir makes non-interactive, not Fiat-Shamir itself.
      </p>
      ${scaleTable()}
      <p class="text-sm text-muted">
        Press <strong>Run the signing loop</strong> to watch Fiat-Shamir <em>with aborts</em> happen for real.
        Each attempt draws a fresh random mask <strong>y</strong>, adds the secret's contribution
        <strong>c·s₁</strong>, and forms the response <strong>z</strong>. If any coefficient of z is too
        large it <strong>leaks information about s₁</strong>, so the signer throws that attempt away and
        retries. Only a "short enough" z is released.
      </p>
      <div class="fs-controls flex-row">
        <button class="btn" id="fs-run" type="button">Run the signing loop</button>
        <button class="btn btn-secondary" id="fs-reroll" type="button">New secret s₁</button>
        <span class="fs-stats text-sm" id="fs-stats" aria-live="polite"></span>
      </div>
      <div class="fs-scale text-sm text-muted">
        Reject bound in this model: γ₁−β = ${GAMMA1}−${BETA} = ${REJECT_BOUND} (τ=${TAU}, η=${ETA}).
        Nothing below is pre-baked: press the button and the loop runs.
      </div>
      <div class="fs-attempts" id="fs-attempts" aria-live="polite"></div>
    </div>`;

  const runBtn = host.querySelector<HTMLButtonElement>('#fs-run')!;
  const rerollBtn = host.querySelector<HTMLButtonElement>('#fs-reroll')!;
  const stats = host.querySelector<HTMLElement>('#fs-stats')!;
  const list = host.querySelector<HTMLElement>('#fs-attempts')!;

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function play(): void {
    runBtn.disabled = true;
    rerollBtn.disabled = true;
    list.innerHTML = '';
    stats.textContent = '';
    const run = runSign();
    const reveal = (i: number) => {
      if (i >= run.attempts.length) {
        stats.innerHTML = signRunSummary(run);
        runBtn.disabled = false;
        rerollBtn.disabled = false;
        return;
      }
      list.insertAdjacentHTML('beforeend', attemptCard(run.attempts[i], i));
      const cards = list.querySelectorAll('.fs-attempt');
      const card = cards[cards.length - 1];
      if (card) applyCoeffHeights(card);
      card?.scrollIntoView({ block: 'nearest' });
      if (reduce) reveal(i + 1);
      else setTimeout(() => reveal(i + 1), 650);
    };
    reveal(0);
  }

  runBtn.addEventListener('click', play);
  rerollBtn.addEventListener('click', () => {
    rerollSecret();
    list.innerHTML = '';
    stats.textContent = 'Fresh secret s₁ drawn. Run the loop to sign with it.';
  });
}

// ── Module-LWE "shrink the error" visual ────────────────────────────────────
// t = A·s + e. Real modular arithmetic; a slider scales the error e. At e=0 the
// system is a plain linear system. Nonzero e changes the equations, but this
// tiny displayed scalar instance remains easy and does not model attack cost.
export function renderModuleLWE(host: HTMLElement): void {
  const q = 97;
  const s = [3, 1, 2]; // secret (small)
  const A = [
    [12, 5, 41],
    [7, 33, 2],
    [19, 8, 27],
  ];
  const As = A.map((row) => row.reduce((sum, aij, j) => sum + aij * s[j], 0) % q);

  function render(errScale: number): void {
    // Deterministic small error pattern scaled by the slider (0..3).
    const ePattern = [1, -1, 1];
    const e = ePattern.map((x) => x * errScale);
    const t = As.map((v, i) => (((v + e[i]) % q) + q) % q);
    const solvable = errScale === 0;

    const eq = As.map(
      (as, i) =>
        `<div class="mlwe-row">
           <span class="mlwe-t">t<sub>${i + 1}</sub> = ${t[i]}</span>
           <span class="mlwe-eqls">=</span>
           <span class="mlwe-as">(A·s)<sub>${i + 1}</sub> = ${as}</span>
           <span class="mlwe-plus">+</span>
           <span class="mlwe-e ${e[i] !== 0 ? 'live' : 'zero'}">e<sub>${i + 1}</sub> = ${e[i]}</span>
         </div>`,
    ).join('');

    host.querySelector('#mlwe-eq')!.innerHTML = eq;
    const verdict = host.querySelector<HTMLElement>('#mlwe-verdict')!;
    if (solvable) {
      verdict.className = 'mlwe-verdict solvable';
      verdict.innerHTML =
        '<span class="badge badge-fail">✗ NO ERROR → BROKEN</span> ' +
        'With e = 0 this is just <strong>t = A·s</strong>: a plain linear system. Gaussian elimination recovers the secret s instantly — no security at all.';
    } else {
      verdict.className = 'mlwe-verdict hard';
      verdict.innerHTML =
        '<span class="badge badge-pass">ERROR PRESENT → NOISY EQUATIONS</span> ' +
        'Ignoring e now solves a different problem: A·x = t. When A is invertible its solution is x = s + A⁻¹e, not generally s. Here e and s are displayed and the toy remains easy. In real Module-LWE, small errors are secret, entries are polynomials, and hardness is a parameter-dependent assumption.';
    }
  }

  host.innerHTML = `
    <div class="mlwe-viz">
      ${fidelityBadge('model', 'module-lwe')}
      <p class="text-sm text-muted">
        ML-DSA's public key has the shape <strong>t = A·s₁ + s₂</strong>: a public matrix
        <strong>A</strong> times the secret, plus a small error. Drag the slider to see how the error
        changes the public equations. The slider does not turn this toy into a hard cryptographic instance.
      </p>
      <p class="text-sm text-muted">
        <strong>The numbers below are invented for legibility.</strong> This is a 3×3 integer system
        modulo <span class="mono">97</span> with a hand-picked secret and a fixed error pattern.
        Real ML-DSA-65 uses a public matrix <strong>A</strong> of
        <span class="mono">6×5</span> polynomials, each with 256 coefficients, modulo
        <span class="mono">8,380,417</span>, and a secret <strong>(s₁, s₂)</strong> of
        <span class="mono">5 + 6</span> such polynomials —
        <span class="mono">2,816</span> secret coefficients rather than three. Solving the toy
        system by hand is easy; that is the point of shrinking it, and it is also why nothing here
        is evidence about the real problem's hardness.
      </p>
      <div class="mlwe-slider-row">
        <label for="mlwe-err">Error size (‖e‖∞)</label>
        <input type="range" id="mlwe-err" min="0" max="3" step="1" value="1"
               aria-describedby="mlwe-verdict" />
        <output id="mlwe-err-out" for="mlwe-err">1</output>
      </div>
      <div class="mlwe-eq" id="mlwe-eq"></div>
      <div class="mlwe-verdict" id="mlwe-verdict" aria-live="polite"></div>
      <div class="mlwe-contrast">
        <div class="mlwe-contrast-col broken">
          <div class="mlwe-contrast-h">Shor <strong>breaks</strong></div>
          <p class="text-sm">RSA (factoring) and ECDSA (discrete log) — periodic structure a quantum computer finds in polynomial time.</p>
        </div>
        <div class="mlwe-contrast-col safe">
          <div class="mlwe-contrast-h">Lattice <strong>assumptions</strong></div>
          <p class="text-sm">Shor's factoring and discrete-log algorithms do not give an efficient attack on ML-DSA. Lattices are periodic mathematical objects, so "no periodic structure" would be misleading. The November 2026 quantum research improves asymptotic scaling in the ring degree but is impractical for current ML-DSA parameters ${cite('galacticModule')}. Future improvements remain a research question.</p>
        </div>
      </div>
    </div>`;

  const slider = host.querySelector<HTMLInputElement>('#mlwe-err')!;
  const out = host.querySelector<HTMLOutputElement>('#mlwe-err-out')!;
  slider.addEventListener('input', () => {
    out.textContent = slider.value;
    render(Number(slider.value));
  });
  render(Number(slider.value));
}
