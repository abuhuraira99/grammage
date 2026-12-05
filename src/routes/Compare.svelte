<script lang="ts">
  import type { Label } from '../lib/engine/types';
  import { decodeLabel } from '../lib/engine/codec';
  import { computeSci } from '../lib/engine/sci';
  import { massText, plural, count } from '../lib/engine/format';
  import { tokenFrom } from '../lib/links';
  import { TEMPLATES } from '../lib/data/templates';
  import Icon from '../lib/components/Icon.svelte';

  let linkA = $state('');
  let linkB = $state('');
  let a = $state<Label | null>(null);
  let b = $state<Label | null>(null);
  let errA = $state('');
  let errB = $state('');
  let example = $state(false);

  async function load(which: 'a' | 'b', text: string) {
    const token = tokenFrom(text);
    const l = token ? await decodeLabel(token) : null;
    if (which === 'a') {
      a = l;
      errA = text.trim() && !l ? 'That does not look like a Grammage label link.' : '';
    } else {
      b = l;
      errB = text.trim() && !l ? 'That does not look like a Grammage label link.' : '';
    }
  }

  function loadExample() {
    // Synthetic: the product grew 50%, the team consolidated servers and moved region.
    const q1 = TEMPLATES[1].build();
    q1.name = 'Team workspace, Q1';
    q1.unit.count = 20_000;
    for (const c of q1.components) if (c.kind === 'device') c.activeHours = 400_000;
    const q2 = TEMPLATES[1].build();
    q2.name = 'Team workspace, Q2';
    q2.unit.count = 30_000;
    for (const c of q2.components) {
      if (c.kind === 'device') {
        c.activeHours = 600_000;
        c.lifespanYears = 5;
      }
      if (c.kind === 'compute') {
        c.utilization = Math.min(0.6, c.utilization * 2);
        c.count = Math.max(1, Math.ceil(c.count / 2));
      }
    }
    a = q1;
    b = q2;
    linkA = '';
    linkB = '';
    errA = errB = '';
    example = true;
  }

  let ra = $derived(a ? computeSci(a) : null);
  let rb = $derived(b ? computeSci(b) : null);
  let totalChange = $derived(ra && rb && ra.carbonG > 0 ? rb.carbonG / ra.carbonG - 1 : 0);
  let sciChange = $derived(ra && rb && ra.sci > 0 ? rb.sci / ra.sci - 1 : 0);
  let sameUnit = $derived(!a || !b || a.unit.name.trim().toLowerCase() === b.unit.name.trim().toLowerCase());
  const pct = (x: number) => `${x > 0 ? '+' : ''}${Math.round(x * 100)}%`;
</script>

<div class="compare">
  <header class="wrap head">
    <h1>Totals or intensity?</h1>
    <p class="lede">
      A growing product can emit more in total while every unit of work gets cleaner. Put two labels side by side, say last quarter
      and this one, and read both numbers before deciding whether the work paid off.
    </p>
    <div class="head__actions">
      <button class="btn btn--small btn--ghost" type="button" onclick={loadExample}>Load an example</button>
    </div>
  </header>

  <div class="wrap pair">
    {#each [{ k: 'a', title: 'Before', label: a, r: ra, err: errA }, { k: 'b', title: 'After', label: b, r: rb, err: errB }] as side (side.k)}
      <section class="sheet side" aria-labelledby="side-{side.k}">
        <h2 id="side-{side.k}">{side.title}</h2>
        <label class="field">
          <span class="field__label">Label link</span>
          {#if side.k === 'a'}
            <input class="control" bind:value={linkA} oninput={() => load('a', linkA)} placeholder="Paste a /label#t=… link" aria-invalid={!!errA} />
          {:else}
            <input class="control" bind:value={linkB} oninput={() => load('b', linkB)} placeholder="Paste a /label#t=… link" aria-invalid={!!errB} />
          {/if}
          {#if side.err}<span class="bad">{side.err}</span>{/if}
        </label>
        {#if side.label && side.r}
          <p class="side__name">{side.label.name} <span>{side.label.date}</span></p>
          <dl class="nums">
            <div><dt>Total a month</dt><dd class="num">{massText(side.r.carbonG)}</dd></div>
            <div><dt>Per {side.label.unit.name}</dt><dd class="num">{massText(side.r.sci)}</dd></div>
            <div><dt>{plural(side.label.unit.name)}</dt><dd class="num">{count(side.r.units)}</dd></div>
          </dl>
        {:else}
          <p class="placeholder">No label yet.</p>
        {/if}
      </section>
    {/each}
  </div>

  {#if ra && rb && a && b}
    <section class="wrap" aria-live="polite">
      <div class="verdict stock stock--cobalt">
        {#if example}<span class="tag tag--estimate">Example figures</span>{/if}
        {#if !sameUnit}
          <p class="verdict__text">These labels use different functional units ({a.unit.name} and {b.unit.name}), so their scores cannot be compared. Totals can, but they say nothing about efficiency.</p>
        {:else}
          <dl class="deltas">
            <div><dt>Total emissions</dt><dd class="num">{pct(totalChange)}</dd></div>
            <div><dt>Carbon per {a.unit.name}</dt><dd class="num">{pct(sciChange)}</dd></div>
          </dl>
          <p class="verdict__text">
            {#if totalChange > 0 && sciChange < 0}
              Total emissions went up, yet each {a.unit.name} became {Math.round(-sciChange * 100)}% cleaner. Judged on the total alone this
              looks like failure; the intensity shows the reductions worked and the product grew. Keep investing, and watch the total as well.
            {:else if totalChange < 0 && sciChange > 0}
              Total emissions fell, but each {a.unit.name} got dirtier. The drop came from lower usage, not from the software improving.
            {:else if sciChange < 0}
              Both the total and the intensity fell. The software got more efficient and the overall footprint shrank.
            {:else if sciChange > 0}
              Each {a.unit.name} got dirtier. Look at the reduction plan in the studio for the levers that apply.
            {:else}
              No meaningful change between the two labels.
            {/if}
          </p>
        {/if}
      </div>
    </section>
  {/if}
</div>

<style>
  .compare {
    padding-bottom: var(--s-8);
    display: grid;
    gap: var(--s-5);
  }
  .head {
    padding-top: var(--s-7);
    display: grid;
    gap: var(--s-3);
  }
  h1 {
    font-size: var(--fs-h1);
    font-weight: 820;
    font-stretch: 114%;
    letter-spacing: -0.035em;
  }
  .lede {
    color: var(--ink-2);
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-4);
  }
  .side {
    padding: clamp(1.1rem, 2.5vw, 1.6rem);
    display: grid;
    gap: var(--s-4);
    align-content: start;
  }
  .side h2 {
    font-size: 1.15rem;
  }
  .side__name {
    font-weight: 650;
  }
  .side__name span {
    font-weight: 400;
    color: var(--ink-3);
    font-size: var(--fs-small);
    margin-left: 0.4rem;
  }
  .nums {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .nums div {
    border-top: 1px solid var(--rule);
    padding-top: var(--s-2);
  }
  .nums dt {
    font-size: var(--fs-micro);
    color: var(--ink-2);
  }
  .nums dd {
    margin: 0;
    font-size: clamp(1.2rem, 1rem + 1vw, 1.6rem);
    font-weight: 800;
    font-stretch: 112%;
  }
  .placeholder {
    color: var(--ink-3);
    font-size: var(--fs-small);
  }
  .bad {
    color: var(--vermilion-ink);
    font-size: var(--fs-micro);
  }
  .verdict {
    border-radius: var(--radius-card);
    padding: clamp(1.25rem, 3vw, 2.25rem);
    display: grid;
    gap: var(--s-4);
    justify-items: start;
  }
  .deltas {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-7);
  }
  .deltas dt {
    font-size: var(--fs-small);
    color: var(--on-cobalt-2);
  }
  .deltas dd {
    margin: 0;
    font-size: clamp(2.4rem, 1.8rem + 2.5vw, 3.75rem);
    font-weight: 860;
    font-stretch: 120%;
    letter-spacing: -0.04em;
    line-height: 1;
  }
  .verdict__text {
    max-width: 66ch;
    color: var(--on-cobalt-2);
  }
  @media (max-width: 48rem) {
    .pair {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
