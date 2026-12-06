<script lang="ts">
  import { onMount } from 'svelte';
  import SwatchFan from '../lib/components/SwatchFan.svelte';
  import SpecimenCard from '../lib/components/SpecimenCard.svelte';
  import RegionSelect from '../lib/components/RegionSelect.svelte';
  import PowerCurve from '../lib/components/PowerCurve.svelte';
  import ForecastChart from '../lib/components/ForecastChart.svelte';
  import Icon from '../lib/components/Icon.svelte';
  import { computeSci } from '../lib/engine/sci';
  import { labelCode } from '../lib/engine/codec';
  import { checkClaims, EXAMPLE_CLAIMS } from '../lib/engine/claims';
  import { bestWindow, type LiveSeries } from '../lib/engine/forecast';
  import { TEMPLATES, quickLabel } from '../lib/data/templates';
  import { fetchLive, currentPoint } from '../lib/live';
  import { labelLinks } from '../lib/links';
  import { router } from '../lib/router.svelte';
  import { count, massText } from '../lib/engine/format';

  // --- quick weigh --------------------------------------------------------
  let requestsM = $state(10);
  let servers = $state(4);
  let grid = $state('aws:us-east-1');
  let quick = $derived(quickLabel(Math.max(0.001, requestsM) * 1_000_000, Math.max(1, Math.round(servers)), grid));
  let quickResult = $derived(computeSci(quick));

  const specimens = TEMPLATES.slice(0, 3).map((t) => {
    const label = t.build();
    return { t, label, result: computeSci(label) };
  });

  const leaves = [{ id: 'yours', title: 'Your service' }, ...specimens.map((s) => ({ id: s.t.id, title: s.t.title }))];
  let selected = $state('yours');

  async function openInStudio() {
    const { studio } = await labelLinks(quick);
    router.go(new URL(studio).pathname + new URL(studio).hash);
  }

  // --- anatomy ------------------------------------------------------------
  const anatomy = specimens[0];
  let anatomyCode = $state('');
  onMount(async () => {
    anatomyCode = await labelCode(anatomy.label);
  });

  // --- hardware: amortisation ----------------------------------------------
  let lifeYears = $state(4);
  const SERVER_KG = 4000;
  const amortised = $derived(SERVER_KG / lifeYears);

  // --- carbon awareness: live strip ---------------------------------------
  let live = $state<LiveSeries | null>(null);
  let liveError = $state('');
  onMount(() => {
    fetchLive('gb')
      .then((s) => (live = s))
      .catch((e: Error) => (liveError = e.message));
  });
  const liveNow = $derived(live ? currentPoint(live) : null);
  const nextDay = $derived(live ? live.points.filter((p) => p.t >= Date.now() - live!.step * 60_000 && p.t <= Date.now() + 24 * 3_600_000) : []);
  const cleanest = $derived(live ? bestWindow(live.points, 3, Date.now(), Date.now() + 24 * 3_600_000) : null);
  const timeFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

  // --- claims --------------------------------------------------------------
  const claims = checkClaims(EXAMPLE_CLAIMS).filter((c) => ['carbon-neutral', 'net-zero-achieved', 'cfe-247'].includes(c.id));
  const verdictWord = { supported: 'Supported', conditional: 'With conditions', 'not-supported': 'Not supported', unknown: 'Not enough data' } as const;

  // --- badge preview -------------------------------------------------------
  const host = location.host;
  let badgeSrc = $state('');
  onMount(async () => {
    badgeSrc = (await labelLinks(anatomy.label)).badge;
  });
</script>

<!-- ============ HERO: the swatch book on cobalt stock ============ -->
<section class="hero stock stock--cobalt" aria-labelledby="hero-title">
  <div class="wrap hero__grid">
    <h1 id="hero-title" class="hero__title">Software, weighed by&nbsp;the&nbsp;gram.</h1>
    <div class="hero__copy">
      <p class="hero__lede">
        Customers and procurement teams now ask what your product emits. Grammage answers in grams of CO₂e per request, per user or per
        minute, using the Green Software Foundation’s SCI method, and prints the working on the back of the label.
      </p>
      <div class="hero__actions">
        <a class="btn btn--primary" href="/studio">Make a label <Icon name="arrow-right" size={17} /></a>
        <a class="btn" href="/method">How it is calculated</a>
      </div>

    </div>

    <div class="hero__book">
      <SwatchFan {leaves} bind:selected>
        {#snippet card(leaf, top)}
          {#if leaf.id === 'yours'}
            <SpecimenCard label={quick} result={quickResult} stock="pristine" flippable={top}>
              {#snippet controls()}
                <div class="qw form-grid">
                  <label class="field">
                    <span class="field__label">Requests a month <span class="unit">(millions)</span></span>
                    <input class="control" type="number" inputmode="decimal" min="0.001" step="any" bind:value={requestsM} />
                  </label>
                  <label class="field">
                    <span class="field__label">Servers <span class="unit">(8 vCPU)</span></span>
                    <input class="control" type="number" inputmode="numeric" min="1" max="10000" step="1" bind:value={servers} />
                  </label>
                  <label class="field qw__region">
                    <span class="field__label">Region</span>
                    <RegionSelect bind:value={grid} countries={false} />
                  </label>
                  <button class="btn btn--ink qw__go" type="button" onclick={openInStudio}>
                    Build the full label <Icon name="arrow-right" size={16} />
                  </button>
                </div>
              {/snippet}
            </SpecimenCard>
          {:else}
            {@const s = specimens.find((x) => x.t.id === leaf.id)!}
            <SpecimenCard label={s.label} result={s.result} stock={s.t.stock} specimen flippable={top} />
          {/if}
        {/snippet}
      </SwatchFan>
      <p class="hero__note">Specimens are synthetic examples. The top card is yours: change its inputs and the weight resettles from real grid data. Drag, swipe or use the arrow keys to riffle the book.</p>
    </div>

    <div class="index">
      <ol aria-label="Swatch book index">
        {#each leaves as l, i (l.id)}
          {@const r = l.id === 'yours' ? quickResult : specimens.find((s) => s.t.id === l.id)!.result}
          {@const unit = l.id === 'yours' ? quick.unit.name : specimens.find((s) => s.t.id === l.id)!.label.unit.name}
          <li>
            <button type="button" aria-pressed={selected === l.id} onclick={() => (selected = l.id)}>
              <span class="index__no num">{String(i + 1).padStart(2, '0')}</span>
              <span class="index__name">{l.title}</span>
              <span class="index__w num">{massText(r.sci)} <span>/ {unit}</span></span>
            </button>
          </li>
        {/each}
      </ol>
    </div>
  </div>
</section>

<!-- ============ ANATOMY ============ -->
<section class="anatomy stock stock--pristine" aria-labelledby="anatomy-title">
  <div class="wrap">
    <header class="sec-head">
      <h2 id="anatomy-title" class="section-title">A label someone can check.</h2>
      <p class="lede">
        The front carries the number a buyer compares. The back lists every input and grid value with its source, so anyone holding
        the link can redo the arithmetic.
      </p>
    </header>

    <div class="anatomy__spread">
      <figure>
        <SpecimenCard label={anatomy.label} result={anatomy.result} code={anatomyCode} stock="pristine" specimen headingLevel={3} />
        <figcaption>
          <ol class="callouts">
            <li><strong>Weight per unit.</strong> The SCI score: total carbon divided by the functional unit you choose.</li>
            <li><strong>Operational and embodied.</strong> Electricity burned versus the share of hardware manufacturing used up.</li>
            <li><strong>Grid, with its source.</strong> Annual intensity for the region, tagged with where it came from.</li>
            <li><strong>Boundary.</strong> What was counted and what was left out. The SCI asks you to say why.</li>
          </ol>
        </figcaption>
      </figure>
      <figure>
        <SpecimenCard label={anatomy.label} result={anatomy.result} code={anatomyCode} stock="mist" specimen startFlipped headingLevel={3} />
        <figcaption>
          <ol class="callouts" start="5">
            <li><strong>The equation, filled in.</strong> E, I, M and R for the month.</li>
            <li><strong>Every component.</strong> Measured or calculated, energy, intensity and embodied share.</li>
            <li><strong>GHG Protocol scope.</strong> Owned servers land in scope 2, cloud and customer devices in scope 3.</li>
          </ol>
        </figcaption>
      </figure>
    </div>
  </div>
</section>

<!-- ============ LEVERS ============ -->
<section class="levers stock stock--mist" aria-labelledby="levers-title">
  <div class="wrap">
    <header class="sec-head">
      <h2 id="levers-title" class="section-title">Three ways the number goes down.</h2>
      <p class="lede">
        Only three actions cut what software emits: use less energy, use less hardware, and use cleaner electricity. Each instrument
        below runs on the same engine as the studio.
      </p>
    </header>

    <div class="levers__grid">
      <article class="instrument sheet">
        <h3>Busy servers waste less.</h3>
        <p class="instrument__text">
          Power does not fall to zero when work does. One server at full load beats five at 20%, because each of the five pays the
          idle draw.
        </p>
        <PowerCurve />
        <p class="instrument__src">Energy efficiency · power curve from Teads measurements</p>
      </article>

      <article class="instrument sheet">
        <h3>Hardware already made is carbon already spent.</h3>
        <p class="instrument__text">
          Manufacturing emissions are spread over a machine’s life. Keep a 4,000 kg server one more year and its yearly share falls from
          1,000 kg to 800 kg.
        </p>
        <div class="amort" aria-hidden="true">
          {#each Array.from({ length: lifeYears }) as _, i (i)}
            <span class="amort__year" style="--h:{amortised / 2000}"><span class="num">{i + 1}</span></span>
          {/each}
        </div>
        <label class="field">
          <span class="field__label">Service life <strong class="num">{lifeYears} years</strong></span>
          <input type="range" min="2" max="8" step="1" bind:value={lifeYears} />
        </label>
        <p class="instrument__read">
          <strong class="num">{Math.round(amortised).toLocaleString('en-GB')} kg</strong> CO₂e a year attributed to the server.
        </p>
        <p class="instrument__src">Hardware efficiency · amortisation, as in the SCI’s M term</p>
      </article>

      <article class="instrument instrument--wide sheet">
        <div class="instrument__head">
          <h3>The same kilowatt-hour weighs more at teatime.</h3>
          {#if live && liveNow}
            <p class="instrument__text">
              Great Britain’s grid is at <strong class="num">{Math.round(liveNow.g)} g/kWh</strong> right now.
              {#if cleanest}
                The cleanest three hours in the next day start <strong>{timeFmt.format(cleanest.start)}</strong> at
                <strong class="num">{Math.round(cleanest.mean)} g/kWh</strong>{#if liveNow.g > cleanest.mean}, {Math.round((1 - cleanest.mean / liveNow.g) * 100)}% cleaner than now{/if}.
              {/if}
            </p>
          {:else if liveError}
            <p class="instrument__text">{liveError} The annual averages in the studio still work.</p>
          {:else}
            <p class="instrument__text">Loading the live forecast for Great Britain…</p>
          {/if}
        </div>
        {#if live}
          <ForecastChart points={nextDay.length > 4 ? nextDay : live.points} stepMinutes={live.step} highlight={cleanest} height={200} label="Great Britain grid intensity, next 24 hours" />
          <p class="instrument__src">
            Carbon awareness · live from the {live.source.name} ({live.source.license}){#if live.stale}, cached copy{/if} ·
            <a href="/grid">Plan a job on the grid page</a>
          </p>
        {:else}
          <div class="chart-placeholder" aria-hidden="true"></div>
        {/if}
      </article>
    </div>
  </div>
</section>

<!-- ============ OFFSETS ============ -->
<section class="offsets stock stock--vermilion" aria-labelledby="offsets-title">
  <div class="wrap offsets__grid">
    <div>
      <h2 id="offsets-title" class="section-title">Offsets never move the number.</h2>
      <p class="lede">
        Certificates and credits can support a claim like “carbon neutral”. They cannot lower an SCI score, because they remove nothing
        your software emits. Grammage keeps the two apart: the label shows what you emit, and the claims checker tests what you can say.
      </p>
      <a class="btn offsets__btn" href="/claims">Check a claim <Icon name="arrow-right" size={16} /></a>
    </div>
    <div class="verdicts sheet" role="group" aria-label="Example claims check">
      <p class="verdicts__head"><span class="tag tag--ink">Example figures</span> A company with 2,500 t CO₂e, annual RECs and 400 t of avoidance credits.</p>
      <ul>
        {#each claims as c (c.id)}
          <li>
            <span class="verdict verdict--{c.verdict}">{verdictWord[c.verdict]}</span>
            <div>
              <strong>{c.claim}</strong>
              <p>{c.because}</p>
            </div>
          </li>
        {/each}
      </ul>
    </div>
  </div>
</section>

<!-- ============ SOURCES / API ============ -->
<section class="open stock stock--pristine" aria-labelledby="open-title">
  <div class="wrap open__grid">
    <div>
      <h2 id="open-title" class="section-title">Open method, cited data.</h2>
      <p class="lede">Every number traces to a published source. Nothing is stored about you or your software; a label lives in its own link.</p>
      <dl class="sources">
        <div><dt>Method</dt><dd>Software Carbon Intensity specification, ISO/IEC 21031:2024</dd></div>
        <div><dt>Grid, annual</dt><dd>Ember and Our World in Data for {count(232)} countries; Electricity Maps values for 46 cloud regions</dd></div>
        <div><dt>Grid, live</dt><dd>NESO Carbon Intensity API for Great Britain; Fraunhofer ISE Energy-Charts for 15 European countries</dd></div>
        <div><dt>Coefficients</dt><dd>Teads CPU power curve; Cloud Carbon Footprint memory, storage and network factors</dd></div>
      </dl>
    </div>
    <div class="api sheet">
      <h3>Put the badge in your README.</h3>
      <p>Every label has a badge that links back to its working. Teams can also post a label from CI and fail a build when the score climbs.</p>
      {#if badgeSrc}
        <img class="api__badge" src={badgeSrc} alt="Badge reading: SCI 2.32 mg CO2e per request" height="22" />
      {/if}
      <pre class="api__code"><code><span class="ln">HOST={host}</span><span class="ln">curl --json @label.json \</span><span class="ln ln--cont">https://$HOST/api/sci</span></code></pre>
      <a href="/method#api">API reference <Icon name="arrow-right" size={14} /></a>
    </div>
  </div>
</section>

<!-- ============ CLOSE ============ -->
<section class="close stock stock--citrine" aria-labelledby="close-title">
  <div class="wrap close__row">
    <h2 id="close-title">Put a number on it before someone else guesses.</h2>
    <a class="btn btn--ink" href="/studio">Make a label <Icon name="arrow-right" size={17} /></a>
  </div>
</section>

<style>
  /* HERO */
  /* The fanned leaves run past the hero edges on purpose; the hero clips them
     so the page itself never scrolls sideways. */
  .hero {
    padding-block: clamp(1.5rem, 4vw, 3.5rem) clamp(3.5rem, 7vw, 6rem);
    overflow: clip;
  }
  .hero__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'title'
      'copy'
      'book'
      'index';
    gap: clamp(2rem, 4vw, 3.5rem);
  }
  .hero__title {
    grid-area: title;
  }
  .hero__copy {
    grid-area: copy;
  }
  .hero__book {
    grid-area: book;
  }
  .index {
    grid-area: index;
  }
  .hero__title {
    font-size: var(--fs-display);
    font-weight: 840;
    font-stretch: 116%;
    letter-spacing: -0.04em;
    line-height: 0.94;
    max-width: 13ch;
  }
  .hero__lede {
    max-width: 48ch;
    font-size: clamp(1.05rem, 0.98rem + 0.35vw, 1.22rem);
    color: var(--on-cobalt-2);
  }
  .hero__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-3);
    margin-top: var(--s-5);
  }
  .hero__actions .btn:not(.btn--primary) {
    --btn-bd: rgba(255, 255, 255, 0.45);
  }
  .hero__book {
    display: grid;
    gap: var(--s-4);
    align-content: start;
  }

  /* The swatch book's index: one row per card, its weight set in tabular figures. */
  .index {
    max-width: 34rem;
  }
  .index ol {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--on-cobalt-rule);
  }
  .index li {
    border-bottom: 1px solid var(--on-cobalt-rule);
  }
  .index button {
    width: 100%;
    display: grid;
    grid-template-columns: 2rem minmax(0, 1fr) auto;
    gap: var(--s-3);
    align-items: baseline;
    padding: 0.7rem 0.2rem;
    border: 0;
    background: transparent;
    color: var(--on-cobalt-2);
    text-align: left;
    font-size: 0.98rem;
    transition:
      color 160ms var(--ease-out),
      padding 220ms var(--ease-out);
  }
  .index button:hover {
    color: #fff;
  }
  .index button[aria-pressed='true'] {
    color: #fff;
  }
  .index__no {
    justify-self: start;
    padding: 0.05rem 0.3rem;
    border-radius: 2px;
    font-size: 0.74rem;
    opacity: 0.7;
    transition:
      background-color 180ms var(--ease-out),
      color 180ms var(--ease-out);
  }
  .index button[aria-pressed='true'] .index__no {
    opacity: 1;
    background: var(--citrine);
    color: var(--ink);
    font-weight: 700;
  }
  .index__name {
    font-weight: 600;
  }
  .index__w {
    font-weight: 700;
    white-space: nowrap;
  }
  .index__w span {
    font-weight: 400;
    opacity: 0.75;
    font-size: 0.85em;
  }

  .hero__note {
    font-size: var(--fs-micro);
    color: var(--on-cobalt-2);
    max-width: 46ch;
  }
  .qw {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-3);
  }
  .qw__region,
  .qw__go {
    grid-column: 1 / -1;
  }
  .unit {
    font-weight: 400;
    color: var(--ink-3);
  }

  /* Desktop: the headline runs the full width; the swatch book sits under its
     right-hand end, riveted low, and the supporting copy stays small beside it. */
  @media (min-width: 64rem) {
    .hero {
      padding-bottom: 0;
    }
    .hero__grid {
      grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.18fr);
      grid-template-areas:
        'title title'
        'copy book'
        'index book';
      grid-template-rows: auto auto 1fr;
      column-gap: clamp(2rem, 5vw, 5rem);
      row-gap: 0;
    }
    .hero__title {
      max-width: none;
      font-size: clamp(3.5rem, 1rem + 5.6vw, 6rem);
    }
    .hero__copy {
      align-self: start;
      padding-top: var(--s-6);
    }
    .index {
      align-self: start;
      padding-top: var(--s-7);
      padding-bottom: var(--s-8);
    }
    .hero__book {
      margin-top: var(--s-6);
      padding-bottom: clamp(4rem, 9vw, 9rem);
      justify-items: start;
    }
  }

  /* shared section heads */
  .sec-head {
    display: grid;
    gap: var(--s-4);
    margin-bottom: clamp(2rem, 4vw, 3.5rem);
    max-width: 56rem;
  }

  /* ANATOMY */
  .anatomy {
    --hole: var(--pristine);
    padding-block: var(--s-9) var(--s-8);
  }
  .anatomy__spread {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
    gap: clamp(2rem, 5vw, 4.5rem);
    align-items: start;
  }
  figure {
    margin: 0;
    display: grid;
    gap: var(--s-5);
  }
  .callouts {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: var(--s-2);
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .callouts strong {
    color: var(--ink);
  }
  .callouts li::marker {
    font-weight: 700;
    color: var(--cobalt);
    font-variant-numeric: tabular-nums;
  }

  /* LEVERS */
  .levers {
    padding-block: var(--s-9);
  }
  .levers__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-5);
  }
  .instrument {
    display: grid;
    gap: var(--s-4);
    align-content: start;
    padding: clamp(1.25rem, 3vw, 2rem);
  }
  .instrument--wide {
    grid-column: 1 / -1;
  }
  .instrument h3 {
    font-size: var(--fs-h3);
  }
  .instrument__text {
    color: var(--ink-2);
    max-width: 60ch;
  }
  .instrument__text strong {
    color: var(--ink);
  }
  .instrument__read {
    font-size: var(--fs-small);
  }
  .instrument__src {
    font-size: var(--fs-micro);
    color: var(--ink-3);
    border-top: 1px solid var(--rule);
    padding-top: var(--s-3);
  }
  .instrument__head {
    display: grid;
    gap: var(--s-3);
  }
  .amort {
    display: flex;
    align-items: flex-end;
    gap: 3px;
    height: 132px;
    padding-bottom: 1.3rem;
    border-bottom: 1px solid var(--rule-strong);
    position: relative;
  }
  .amort__year {
    flex: 1 1 0;
    height: calc(var(--h) * 100%);
    min-height: 8px;
    background: var(--data-embodied);
    border-radius: 2px 2px 0 0;
    position: relative;
    transition: height 450ms var(--ease-out);
  }
  .amort__year span {
    position: absolute;
    bottom: -1.3rem;
    left: 50%;
    transform: translateX(-50%);
    font-size: 0.7rem;
    color: var(--ink-3);
  }
  .chart-placeholder {
    height: 200px;
    border-radius: 4px;
    background: repeating-linear-gradient(90deg, transparent 0 39px, var(--rule) 39px 40px);
  }

  /* OFFSETS */
  .offsets {
    padding-block: var(--s-9);
  }
  .offsets__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: clamp(2rem, 5vw, 4.5rem);
    align-items: start;
  }
  .offsets .lede {
    margin-top: var(--s-4);
    color: #fff;
  }
  .offsets__btn {
    margin-top: var(--s-6);
    --btn-bd: rgba(255, 255, 255, 0.6);
  }
  .verdicts {
    color: var(--ink);
    padding: clamp(1.25rem, 3vw, 1.9rem);
    display: grid;
    gap: var(--s-4);
  }
  .verdicts__head {
    font-size: var(--fs-small);
    color: var(--ink-2);
    display: flex;
    gap: var(--s-3);
    align-items: baseline;
    flex-wrap: wrap;
  }
  .verdicts ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
  }
  .verdicts li {
    display: grid;
    grid-template-columns: 8.5rem minmax(0, 1fr);
    gap: var(--s-4);
    padding-block: var(--s-4);
    border-top: 1px solid var(--rule);
  }
  .verdicts li p {
    font-size: var(--fs-small);
    color: var(--ink-2);
    margin-top: 0.2rem;
  }
  .verdict {
    align-self: start;
    justify-self: start;
    padding: 0.2rem 0.5rem;
    border-radius: 2px;
    font-size: 0.72rem;
    font-weight: 700;
    font-stretch: 82%;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    border: 1.5px solid currentColor;
  }
  .verdict--supported {
    color: var(--cobalt);
  }
  .verdict--conditional {
    color: #6b5a00;
    background: rgba(230, 207, 46, 0.35);
  }
  .verdict--not-supported {
    color: var(--vermilion-ink);
  }
  .verdict--unknown {
    color: var(--ink-3);
  }

  /* OPEN */
  .open {
    padding-block: var(--s-9);
  }
  .open__grid {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: clamp(2rem, 5vw, 4.5rem);
    align-items: start;
  }
  .open .lede {
    margin-top: var(--s-4);
  }
  .sources {
    margin: var(--s-6) 0 0;
    display: grid;
  }
  .sources div {
    display: grid;
    grid-template-columns: 8.5rem minmax(0, 1fr);
    gap: var(--s-4);
    padding-block: var(--s-3);
    border-top: 1px solid var(--rule);
  }
  .sources dt {
    font-weight: 650;
    font-size: var(--fs-small);
  }
  .sources dd {
    margin: 0;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .api {
    padding: clamp(1.25rem, 3vw, 2rem);
    display: grid;
    gap: var(--s-4);
    background: #fff;
  }
  .api h3 {
    font-size: var(--fs-h3);
  }
  .api p {
    color: var(--ink-2);
    font-size: var(--fs-small);
  }
  .api__badge {
    height: 22px;
    width: auto;
  }
  /* One block per command line. Long lines wrap only at spaces and the wrapped
     part hangs under its own line, so a narrow screen never splits a token. */
  .api__code .ln {
    display: block;
    padding-left: 2ch;
    text-indent: -2ch;
    white-space: pre-wrap;
    overflow-wrap: normal;
  }
  .api__code .ln--cont {
    padding-left: 4ch;
  }
  @media (max-width: 30rem) {
    .api .api__code {
      font-size: 0.68rem;
      padding: var(--s-3);
    }
  }
  .api__code {
    margin: 0;
    padding: var(--s-4);
    background: var(--ink);
    color: var(--pristine);
    border-radius: 4px;
    overflow-x: auto;
    font-size: 0.78rem;
    line-height: 1.6;
  }
  .api a {
    font-weight: 600;
    font-size: var(--fs-small);
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
  }

  /* CLOSE */
  .close {
    padding-block: var(--s-8);
  }
  .close__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-5);
  }
  .close h2 {
    font-size: var(--fs-h1);
    font-weight: 820;
    font-stretch: 114%;
    letter-spacing: -0.035em;
    max-width: 22ch;
  }

  @media (max-width: 56rem) {
    .levers__grid,
    .offsets__grid,
    .open__grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .verdicts li {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--s-2);
    }
    .sources div {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.1rem;
    }
  }
</style>
