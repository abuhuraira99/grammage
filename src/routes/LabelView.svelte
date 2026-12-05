<script lang="ts">
  import type { Label } from '../lib/engine/types';
  import { decodeLabel, labelCode } from '../lib/engine/codec';
  import { computeSci, validateLabel } from '../lib/engine/sci';
  import { massText, mass } from '../lib/engine/format';
  import { labelLinks, copyText, tokenFrom } from '../lib/links';
  import { router } from '../lib/router.svelte';
  import SpecimenCard from '../lib/components/SpecimenCard.svelte';
  import BreakdownBars from '../lib/components/BreakdownBars.svelte';
  import Icon from '../lib/components/Icon.svelte';

  let phase = $state<'loading' | 'ready' | 'missing' | 'invalid'>('loading');
  let label = $state<Label | null>(null);
  let code = $state('');
  let links = $state<Awaited<ReturnType<typeof labelLinks>> | null>(null);
  let copied = $state('');

  $effect(() => {
    const token = tokenFrom(router.hash);
    if (!token) {
      phase = 'missing';
      return;
    }
    let alive = true;
    decodeLabel(token).then(async (l) => {
      if (!alive) return;
      if (!l) {
        phase = 'invalid';
        return;
      }
      label = l;
      code = await labelCode(l);
      links = await labelLinks(l);
      phase = 'ready';
      document.title = `${l.name || 'Untitled'}: ${massText(computeSci(l).sci)} CO2e per ${l.unit.name} · Grammage`;
    });
    return () => {
      alive = false;
    };
  });

  let result = $derived(label ? computeSci(label) : null);
  let warnings = $derived(label ? validateLabel(label).filter((i) => i.level === 'warning') : []);
  let scope2 = $derived(result ? result.components.filter((c) => c.included).reduce((s, c) => s + (c.operationalScope === 2 ? c.operationalG : 0), 0) : 0);
  let scope3 = $derived(result ? result.carbonG - scope2 : 0);

  let markdown = $derived(links && label && result ? `[![SCI ${mass(result.sci).value} ${mass(result.sci).unit} CO2e per ${label.unit.name}](${links.badge})](${links.view})` : '');
  let html = $derived(links && label && result ? `<a href="${links.view}"><img src="${links.badge}" alt="SCI ${mass(result.sci).value} ${mass(result.sci).unit} CO2e per ${label.unit.name}" height="22"></a>` : '');

  async function copy(text: string, what: string) {
    copied = (await copyText(text)) ? `${what} copied` : 'Copy failed. Select the text and copy it manually.';
    setTimeout(() => (copied = ''), 2600);
  }

  function downloadJson() {
    if (!label) return;
    const blob = new Blob([JSON.stringify(label, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(label.name || 'label').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${code}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
</script>

{#if phase === 'loading'}
  <div class="wrap pad" aria-busy="true"><p>Reading the label…</p></div>
{:else if phase === 'missing' || phase === 'invalid'}
  <div class="wrap pad empty">
    <h1>{phase === 'missing' ? 'No label in this link.' : 'This label link is damaged.'}</h1>
    <p class="lede">
      {phase === 'missing'
        ? 'A label link carries the whole label after #t=. Open one someone shared with you, or make your own.'
        : 'Part of the link is missing or was changed, so the label cannot be read. Ask for the link again, ideally copied with the Copy link button.'}
    </p>
    <a class="btn btn--cobalt" href="/studio">Make a label <Icon name="arrow-right" size={16} /></a>
  </div>
{:else if label && result && links}
  <div class="view">
    <header class="wrap view__head">
      <div>
        <p class="crumb">Carbon label <span class="mono">{code}</span></p>
        <h1>{label.name || 'Untitled software'}</h1>
        {#if label.org}<p class="org">{label.org}</p>{/if}
      </div>
      <div class="view__actions no-print">
        <a class="btn btn--ghost btn--small" href={new URL(links.studio).pathname + new URL(links.studio).hash}>Edit a copy</a>
        <button class="btn btn--ghost btn--small" type="button" onclick={() => copy(links!.view, 'Link')}><Icon name="link" size={15} /> Copy link</button>
        <button class="btn btn--ghost btn--small" type="button" onclick={() => print()}><Icon name="print" size={15} /> Print</button>
        <button class="btn btn--ghost btn--small" type="button" onclick={downloadJson}><Icon name="download" size={15} /> JSON</button>
      </div>
    </header>
    <p class="wrap status no-print" aria-live="polite">{copied}</p>

    <div class="wrap view__grid">
      <div class="view__card">
        <SpecimenCard {label} {result} {code} headingLevel={2} />
      </div>

      <div class="view__side">
        <section class="sheet panel" aria-labelledby="check-title">
          <h2 id="check-title">Checking this label</h2>
          <p>
            Your browser recalculated this label from the inputs carried in the link. Change any input and the code
            <span class="mono">{code}</span> changes with it, so a quoted code and score can always be matched to their working.
          </p>
          {#if warnings.length}
            <ul class="warn">
              {#each warnings as w (w.field)}<li><Icon name="alert" size={15} /> {w.message}</li>{/each}
            </ul>
          {/if}
          {#if result.measuredShare < 0.5}
            <p class="note"><span class="tag tag--estimate">Estimated</span> Most of the energy here is calculated from a power model, not metered.</p>
          {/if}
        </section>

        <section class="sheet panel" aria-labelledby="where-title">
          <h2 id="where-title">Where the carbon comes from</h2>
          <BreakdownBars components={result.components} />
        </section>

        <section class="sheet panel" aria-labelledby="totals-title">
          <h2 id="totals-title">For GHG reporting</h2>
          <dl class="totals">
            <div><dt>Per month</dt><dd class="num">{massText(result.carbonG)}</dd></div>
            <div><dt>Per year</dt><dd class="num">{massText(result.annualKg * 1000)}</dd></div>
            <div><dt>Scope 2 (owned energy)</dt><dd class="num">{massText(scope2)}</dd></div>
            <div><dt>Scope 3 (cloud, devices, embodied)</dt><dd class="num">{massText(scope3)}</dd></div>
          </dl>
          <p class="note">Totals are for the vendor’s own inventory. Compare products by the per-unit score above, which stays fair as usage grows.</p>
        </section>

        <section class="sheet panel no-print" aria-labelledby="badge-title">
          <h2 id="badge-title">Badge</h2>
          <img src={links.badge} alt="SCI badge for this label" height="22" class="badge" />
          <div class="snippet">
            <code>{markdown}</code>
            <button class="btn btn--small btn--ghost" type="button" onclick={() => copy(markdown, 'Markdown')}><Icon name="copy" size={15} /> Markdown</button>
          </div>
          <div class="snippet">
            <code>{html}</code>
            <button class="btn btn--small btn--ghost" type="button" onclick={() => copy(html, 'HTML')}><Icon name="copy" size={15} /> HTML</button>
          </div>
        </section>
      </div>
    </div>
  </div>
{/if}

<style>
  .pad {
    padding-block: var(--s-8);
  }
  .empty {
    display: grid;
    gap: var(--s-4);
    justify-items: start;
  }
  .empty h1,
  h1 {
    font-size: var(--fs-h1);
    font-weight: 820;
    font-stretch: 112%;
    letter-spacing: -0.035em;
  }
  .view {
    padding-bottom: var(--s-8);
  }
  .view__head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--s-5);
    padding-block: var(--s-7) var(--s-3);
  }
  .crumb {
    font-size: var(--fs-small);
    font-weight: 600;
    color: var(--ink-2);
    margin-bottom: var(--s-2);
    display: flex;
    gap: var(--s-3);
  }
  .org {
    color: var(--ink-2);
    margin-top: var(--s-2);
  }
  .view__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
  .status {
    min-height: 1.4rem;
    font-size: var(--fs-small);
    font-weight: 600;
    color: var(--cobalt);
  }
  .view__grid {
    display: grid;
    grid-template-columns: minmax(0, 27rem) minmax(0, 1fr);
    gap: clamp(1.5rem, 4vw, 3.5rem);
    align-items: start;
    margin-top: var(--s-4);
  }
  .view__card {
    position: sticky;
    top: var(--s-5);
  }
  .view__side {
    display: grid;
    gap: var(--s-4);
    min-width: 0;
  }
  .panel {
    padding: clamp(1.1rem, 2.5vw, 1.5rem);
    display: grid;
    gap: var(--s-3);
  }
  .panel h2 {
    font-size: 1.1rem;
    font-weight: 750;
  }
  .panel p {
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .warn {
    list-style: none;
    margin: 0;
    padding: var(--s-3);
    background: rgba(230, 207, 46, 0.25);
    border-radius: 4px;
    font-size: var(--fs-small);
    display: grid;
    gap: var(--s-1);
  }
  .warn li {
    display: flex;
    gap: 0.4rem;
  }
  .note {
    display: flex;
    gap: var(--s-2);
    align-items: center;
    flex-wrap: wrap;
  }
  .totals {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .totals div {
    padding: var(--s-3) var(--s-3) var(--s-3) 0;
    border-top: 1px solid var(--rule);
  }
  .totals dt {
    font-size: var(--fs-micro);
    color: var(--ink-2);
  }
  .totals dd {
    margin: 0.1rem 0 0;
    font-size: 1.15rem;
    font-weight: 700;
  }
  .badge {
    height: 22px;
    width: auto;
  }
  .snippet {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--s-2);
    align-items: center;
  }
  .snippet code {
    display: block;
    padding: 0.5rem 0.6rem;
    border-radius: 4px;
    background: var(--ink);
    color: var(--pristine);
    font-size: 0.68rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (max-width: 60rem) {
    .view__grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .view__card {
      position: static;
      max-width: 30rem;
    }
  }
  @media print {
    .view__grid {
      grid-template-columns: 1fr;
    }
    .view__card {
      position: static;
      max-width: 30rem;
    }
  }
</style>
