<script lang="ts">
  /**
   * The label, printed as a swatch-book card.
   * Front: the weight per unit, the operational/embodied split, the boundary.
   * Back: the full working, every input and every source.
   */
  import type { Snippet } from 'svelte';
  import type { Label, SciResult } from '../engine/types';
  import { energy, intensity, mass, massText, percent, plural, count } from '../engine/format';
  import { intensityFor, zone } from '../engine/grid';
  import Settle from './Settle.svelte';
  import Ticket from './Ticket.svelte';
  import Icon from './Icon.svelte';

  type Stock = 'pristine' | 'citrine' | 'vermilion' | 'mist';

  let {
    label,
    result,
    code = '',
    stock = 'pristine',
    specimen = false,
    flippable = true,
    controls,
    headingLevel = 2,
    startFlipped = false,
  }: {
    label: Label;
    result: SciResult;
    code?: string;
    stock?: Stock;
    /** Marks the card as a synthetic example. */
    specimen?: boolean;
    flippable?: boolean;
    controls?: Snippet;
    headingLevel?: 2 | 3;
    startFlipped?: boolean;
  } = $props();

  // svelte-ignore state_referenced_locally
  let flipped = $state(startFlipped);

  let opShare = $derived(result.carbonG > 0 ? result.operationalG / result.carbonG : 0);
  let unit = $derived(label.unit.name || 'unit');
  let inside = $derived(result.components.filter((c) => c.included));
  let weightedI = $derived(result.energyKwh > 0 ? result.operationalG / result.energyKwh : 0);
  let estimated = $derived(result.measuredShare < 0.5);
  let primaryGrid = $derived.by(() => {
    const big = [...inside].sort((a, b) => b.energyKwh - a.energyKwh)[0];
    if (!big) return null;
    const comp = label.components.find((c) => c.id === big.id);
    if (!comp) return null;
    const z = zone(comp.grid);
    const src = intensityFor(comp.grid, comp.customIntensity);
    return { name: z ? `${z.label}${z.place && z.place !== z.label ? `, ${z.place}` : ''}` : comp.grid === 'custom' ? 'Custom intensity' : 'World average', g: src.g, source: src.source };
  });
  let sciMass = $derived(mass(result.sci));
</script>

<article class="card card--{stock}" class:flipped aria-label="Carbon label for {label.name || 'untitled software'}">
  <div class="card__inner">
    <!-- FRONT -->
    <div class="face face--front stock" inert={flipped} aria-hidden={flipped}>
      <header class="head">
        <div class="head__name">
          <svelte:element this={`h${headingLevel}`} class="name">{label.name || 'Untitled software'}</svelte:element>
          <p class="meta">
            {#if label.org}{label.org}&nbsp;·&nbsp;{/if}<time datetime={label.date}>{label.date}</time>
          </p>
        </div>
        <div class="head__tags">
          {#if specimen}<span class="tag tag--ink">Specimen</span>{/if}
          {#if code}<span class="code mono" title="Label code, derived from the inputs">{code}</span>{/if}
        </div>
      </header>

      <div class="weight">
        <p class="weight__line">
          <span class="weight__value"><Settle grams={result.sci} /></span><span class="weight__unit">{sciMass.unit}</span>
        </p>
        <p class="weight__per">CO<sub>2</sub>e per {unit} <Ticket label="Working" text="SCI = ((E × I) + M) / R for one month: {massText(result.carbonG)} over {count(result.units)} {plural(unit, result.units)}." /></p>
      </div>

      <div class="split" aria-label="Operational {percent(opShare)}, embodied {percent(1 - opShare)}">
        <div class="split__bar" aria-hidden="true">
          <span class="split__op" style="flex-grow:{Math.max(opShare, 0.0001)}"></span>
          <span class="split__emb" style="flex-grow:{Math.max(1 - opShare, 0.0001)}"></span>
        </div>
        <dl class="split__legend">
          <div><dt><i class="sw sw--op"></i>Operational</dt><dd class="num">{percent(opShare)}</dd></div>
          <div><dt><i class="sw sw--emb"></i>Embodied</dt><dd class="num">{percent(1 - opShare)}</dd></div>
        </dl>
      </div>

      <dl class="facts">
        <div>
          <dt>Energy <Ticket text={result.measuredShare >= 0.5 ? `Mostly measured energy (${percent(result.measuredShare)}), PUE included.` : `Calculated with the Teads CPU power curve, memory, storage and network coefficients, PUE included. ${percent(result.measuredShare)} measured.`} /></dt>
          <dd class="num">{energy(result.energyKwh)} <span class="per">a month</span></dd>
        </div>
        <div>
          <dt>Grid {#if primaryGrid}<Ticket text="{primaryGrid.name}: {Math.round(primaryGrid.g)} g/kWh. {primaryGrid.source}." />{/if}</dt>
          <dd class="num">{intensity(weightedI)}</dd>
        </div>
        <div>
          <dt>Boundary</dt>
          <dd>{inside.length} in{#if result.excluded.length}, {result.excluded.length} out{/if}</dd>
        </div>
        <div>
          <dt>Volume <Ticket text="Functional unit R for one month, supplied by the label author." /></dt>
          <dd class="num">{count(result.units)} {plural(unit, result.units)}</dd>
        </div>
      </dl>

      {#if controls}
        <div class="controls">{@render controls()}</div>
      {/if}

      <footer class="foot">
        <span class="foot__std">SCI<span class="foot__iso"> · ISO/IEC 21031</span></span>
        {#if estimated}<span class="tag tag--estimate" title="Most energy in this label is calculated from a model rather than measured">Estimated</span>{/if}
        {#if flippable}
          <button class="flip" type="button" aria-pressed={flipped} onclick={() => (flipped = true)}>
            <Icon name="flip" size={16} /> The working
          </button>
        {/if}
      </footer>
      <span class="rivet" aria-hidden="true"></span>
    </div>

    <!-- BACK -->
    {#if flippable}
      <div class="face face--back stock" inert={!flipped} aria-hidden={!flipped}>
        <header class="back__head">
          <p class="formula mono">SCI = ((E × I) + M) / R</p>
          <button class="flip" type="button" onclick={() => (flipped = false)}>
            <Icon name="flip" size={16} /> Front
          </button>
        </header>
        <dl class="terms mono">
          <div><dt>E</dt><dd>{energy(result.energyKwh)}</dd></div>
          <div><dt>I</dt><dd>{intensity(weightedI)}</dd></div>
          <div><dt>M</dt><dd>{massText(result.embodiedG)}</dd></div>
          <div><dt>R</dt><dd>{count(result.units)}</dd></div>
        </dl>
        <div class="table-scroll">
          <table class="working">
            <caption class="visually-hidden">Per-component working, one month</caption>
            <thead>
              <tr><th scope="col">Component</th><th scope="col">E</th><th scope="col">I</th><th scope="col" class="col-ei">E×I</th><th scope="col">M</th><th scope="col" class="col-scope">Scope</th></tr>
            </thead>
            <tbody>
              {#each result.components as c (c.id)}
                <tr class:out={!c.included}>
                  <th scope="row">
                    {c.name}
                    <span class="how">{c.included ? c.method : 'excluded'}<span class="how__scope"> · scope {c.operationalScope}/{c.embodiedScope}</span></span>
                  </th>
                  <td class="num">{energy(c.energyKwh)}</td>
                  <td class="num">{Math.round(c.intensity)}</td>
                  <td class="num col-ei">{massText(c.operationalG)}</td>
                  <td class="num">{massText(c.embodiedG)}</td>
                  <td class="num col-scope">{c.operationalScope}/{c.embodiedScope}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if result.excluded.length}
          <ul class="excluded">
            {#each result.excluded as e (e.name)}
              <li><strong>Out of boundary:</strong> {e.name}{#if e.note}. {e.note}{/if}</li>
            {/each}
          </ul>
        {/if}
        <p class="notes">
          Monthly figures. Scope shows GHG Protocol scope for energy/embodied from the vendor’s view. Offsets and certificates are not part of the SCI and cannot lower this score.
        </p>
        <span class="rivet" aria-hidden="true"></span>
      </div>
    {/if}
  </div>
</article>

<style>
  .card {
    --card-ink: var(--ink);
    --card-ink-2: var(--ink-2);
    --card-rule: var(--rule);
    perspective: 1800px;
    color: var(--card-ink);
    container-type: inline-size;
  }
  .card__inner {
    display: grid;
    transform-style: preserve-3d;
    transition: transform 760ms var(--ease-out);
  }
  .flipped .card__inner {
    transform: rotateY(180deg);
  }
  .face {
    grid-area: 1 / 1;
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    padding: clamp(1.1rem, 4cqi, 1.75rem) clamp(1.1rem, 4.5cqi, 1.9rem) clamp(1.3rem, 4cqi, 1.6rem) clamp(1.1rem, 4.5cqi, 1.9rem);
    border-radius: var(--radius-card);
    background: var(--face-bg, var(--pristine));
    box-shadow: var(--shadow-card);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    min-width: 0;
  }
  .face--back {
    transform: rotateY(180deg);
    gap: var(--s-3);
  }
  /* Only the face in view sizes the card; the other lies over it. */
  .card:not(.flipped) .face.face--back,
  .card.flipped .face.face--front {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .card--pristine {
    --face-bg: var(--pristine);
  }
  .card--citrine {
    --face-bg: var(--citrine);
    --card-ink-2: #3d3a22;
    --card-rule: rgba(22, 24, 29, 0.2);
  }
  .card--vermilion {
    --face-bg: var(--vermilion-stock);
    --card-ink: #fff;
    --card-ink-2: #fff3ef;
    --card-rule: rgba(255, 255, 255, 0.3);
  }
  .card--mist {
    --face-bg: var(--mist);
    --card-ink-2: #2f3a40;
    --card-rule: rgba(22, 24, 29, 0.18);
  }

  .head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--s-3);
  }
  .head__name {
    min-width: 0;
  }
  .name {
    font-size: clamp(1.05rem, 0.9rem + 1.2cqi, 1.3rem);
    font-weight: 700;
    font-stretch: 100%;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .meta {
    margin-top: 0.15rem;
    font-size: var(--fs-micro);
    color: var(--card-ink-2);
  }
  .head__tags {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.35rem;
    flex: none;
  }
  .code {
    font-size: 0.64rem;
    letter-spacing: 0.02em;
    color: var(--card-ink-2);
  }

  .weight {
    padding-block: clamp(0.25rem, 2cqi, 0.9rem) 0;
  }
  .weight__line {
    display: flex;
    align-items: baseline;
    gap: 0.12em;
    line-height: 0.86;
    white-space: nowrap;
  }
  .weight__value {
    font-size: clamp(3.4rem, 17cqi, 6rem);
    font-weight: 860;
    font-stretch: 122%;
    letter-spacing: -0.045em;
  }
  .weight__unit {
    font-size: clamp(1.6rem, 7.5cqi, 2.6rem);
    font-weight: 760;
    font-stretch: 112%;
    letter-spacing: -0.02em;
  }
  .weight__per {
    margin-top: 0.45rem;
    font-size: clamp(1rem, 0.9rem + 1cqi, 1.2rem);
    font-weight: 600;
    color: var(--card-ink-2);
  }

  .split__bar {
    display: flex;
    gap: 2px;
    height: 10px;
  }
  .split__bar span {
    flex-basis: 0;
    border-radius: 2px;
    transition: flex-grow 500ms var(--ease-out);
  }
  .split__op {
    background: var(--data-operational);
  }
  .split__emb {
    background: var(--data-embodied);
  }
  .card--vermilion .split__emb {
    background: #fff;
  }
  .card--vermilion .split__op {
    background: var(--cobalt);
  }
  .split__legend {
    display: flex;
    gap: var(--s-5);
    margin: 0.5rem 0 0;
    font-size: var(--fs-micro);
  }
  .split__legend div {
    display: flex;
    gap: 0.4rem;
  }
  .split__legend dt {
    color: var(--card-ink-2);
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .split__legend dd {
    margin: 0;
    font-weight: 650;
  }
  .sw {
    width: 9px;
    height: 9px;
    border-radius: 2px;
  }
  .sw--op {
    background: var(--data-operational);
  }
  .sw--emb {
    background: var(--data-embodied);
  }
  .card--vermilion .sw--op {
    background: var(--cobalt);
  }
  .card--vermilion .sw--emb {
    background: #fff;
  }

  .facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 0;
    border-top: 1px solid var(--card-rule);
  }
  .facts div {
    padding: 0.55rem 0;
    border-bottom: 1px solid var(--card-rule);
    min-width: 0;
  }
  .facts div:nth-child(odd) {
    padding-right: var(--s-3);
  }
  .facts div:nth-child(even) {
    padding-left: var(--s-3);
    border-left: 1px solid var(--card-rule);
  }
  .facts dt {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem;
    min-height: 1.25rem;
    font-size: 0.66rem;
    font-weight: 650;
    font-stretch: 80%;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--card-ink-2);
  }
  .facts dd {
    margin: 0.1rem 0 0;
    font-size: 0.92rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .per {
    font-weight: 400;
    color: var(--card-ink-2);
  }

  .controls {
    display: grid;
    gap: var(--s-3);
  }

  .foot {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    margin-top: auto;
    padding-left: 1.6rem;
    font-size: var(--fs-micro);
    color: var(--card-ink-2);
  }
  .foot__std {
    font-weight: 650;
    font-stretch: 85%;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    margin-right: auto;
  }
  .flip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-height: 2rem;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--card-rule);
    border-radius: 999px;
    background: transparent;
    color: var(--card-ink);
    font-size: 0.8rem;
    font-weight: 600;
    transition: background-color 150ms var(--ease-out);
  }
  @container (max-width: 24rem) {
    .foot__iso {
      display: none;
    }
  }
  .flip {
    white-space: nowrap;
    flex: none;
  }
  .flip:hover {
    background: color-mix(in srgb, currentColor 8%, transparent);
  }

  /* The punched hole the swatch book's rivet passes through. Its fill is the
     ground behind the card (set by the surrounding section as --hole), with a
     thin eyelet ring and an inner shadow so it reads as cut through the stock. */
  .rivet {
    position: absolute;
    left: 1.05rem;
    bottom: 1.05rem;
    width: 0.9rem;
    height: 0.9rem;
    border-radius: 50%;
    background: var(--hole, var(--desk));
    box-shadow:
      0 0 0 1.5px rgba(22, 24, 29, 0.28),
      inset 0 1px 2px rgba(0, 0, 0, 0.45);
  }

  /* Back */
  .back__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--s-3);
  }
  .formula {
    font-size: 0.82rem;
    font-weight: 600;
  }
  .terms {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin: 0;
    border-block: 1px solid var(--card-rule);
    font-size: 0.7rem;
  }
  .terms div {
    padding: 0.45rem 0.4rem 0.45rem 0;
  }
  .terms dt {
    font-weight: 700;
  }
  .terms dd {
    margin: 0;
    color: var(--card-ink-2);
  }
  .table-scroll {
    overflow-x: auto;
    margin-inline: -0.25rem;
  }
  .working {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.7rem;
    line-height: 1.35;
  }
  .working th,
  .working td {
    padding: 0.38rem 0.3rem;
    border-bottom: 1px solid var(--card-rule);
    text-align: right;
    vertical-align: top;
    white-space: nowrap;
  }
  .working thead th {
    font-family: var(--font-mono);
    font-weight: 600;
    font-size: 0.64rem;
    color: var(--card-ink-2);
  }
  .working tbody th {
    text-align: left;
    font-weight: 600;
    white-space: normal;
    min-width: 8rem;
  }
  .working th:first-child {
    text-align: left;
  }
  .how__scope {
    display: none;
  }
  @container (max-width: 24rem) {
    .terms {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .col-ei,
    .col-scope {
      display: none;
    }
    .how__scope {
      display: inline;
    }
  }
  .how {
    display: block;
    font-weight: 400;
    font-size: 0.62rem;
    color: var(--card-ink-2);
  }
  tr.out {
    opacity: 0.55;
  }
  .excluded {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.72rem;
    display: grid;
    gap: 0.25rem;
  }
  .notes {
    margin-top: auto;
    padding-left: 1.6rem;
    font-size: 0.66rem;
    line-height: 1.45;
    color: var(--card-ink-2);
  }
  sub {
    font-size: 0.7em;
    line-height: 0;
  }
</style>
