<script lang="ts">
  import { onMount } from 'svelte';
  import type { Component, ComponentKind, Label } from '../lib/engine/types';
  import { computeSci, validateLabel } from '../lib/engine/sci';
  import { decodeLabel, labelCode, sanitizeLabel } from '../lib/engine/codec';
  import { COEFFICIENTS } from '../lib/engine/coefficients';
  import { zone } from '../lib/engine/grid';
  import { DEFAULT_LEVER_PARAMS, type LeverParams } from '../lib/engine/levers';
  import { windowReduction } from '../lib/engine/forecast';
  import { TEMPLATES, blankLabel, computeDefaults } from '../lib/data/templates';
  import { fetchLive } from '../lib/live';
  import { labelLinks, copyText, tokenFrom } from '../lib/links';
  import { router } from '../lib/router.svelte';
  import { plural } from '../lib/engine/format';
  import SpecimenCard from '../lib/components/SpecimenCard.svelte';
  import ComponentEditor from '../lib/components/ComponentEditor.svelte';
  import LeverPlan from '../lib/components/LeverPlan.svelte';
  import Icon from '../lib/components/Icon.svelte';

  const DRAFT_KEY = 'grammage:draft:v1';

  function loadDraft(): Label | null {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? sanitizeLabel(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  let label = $state<Label>(loadDraft() ?? TEMPLATES[0].build());
  let source = $state<'draft' | 'template' | 'link'>(loadDraft() ? 'draft' : 'template');
  let code = $state('');
  let copied = $state('');

  // A label passed in the link (#t=...) wins over a saved draft.
  onMount(async () => {
    const token = tokenFrom(location.hash);
    if (token) {
      const fromLink = await decodeLabel(token);
      if (fromLink) {
        label = fromLink;
        source = 'link';
      }
      history.replaceState(null, '', location.pathname);
    }
  });

  // Save the draft as the user types.
  $effect(() => {
    const snapshot = JSON.stringify(label);
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, snapshot);
      } catch {
        /* storage full or disabled: the studio still works, it just will not remember */
      }
    }, 400);
    return () => clearTimeout(t);
  });

  let result = $derived(computeSci(label));
  let issues = $derived(validateLabel(label));
  let errors = $derived(issues.filter((i) => i.level === 'error'));
  let issuesFor = (id: string) => issues.filter((i) => i.field.startsWith(`components.${id}.`)).map((i) => i.message);

  $effect(() => {
    const snapshot = $state.snapshot(label) as Label;
    let alive = true;
    labelCode(snapshot).then((c) => alive && (code = c));
    return () => {
      alive = false;
    };
  });

  // Live window reduction for the time-shift lever, from the grid of the biggest compute component.
  let params = $state<LeverParams>({ ...DEFAULT_LEVER_PARAMS });
  let liveZone = $derived.by(() => {
    const big = result.components.filter((c) => c.included && c.kind === 'compute').sort((a, b) => b.energyKwh - a.energyKwh)[0];
    const comp = big && label.components.find((c) => c.id === big.id);
    return comp ? zone(comp.grid)?.live ?? null : null;
  });
  $effect(() => {
    const z = liveZone;
    params.windowReduction = null;
    if (!z) return;
    let alive = true;
    fetchLive(z)
      .then((s) => {
        if (alive) params.windowReduction = windowReduction(s.points, 4);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  });

  function useTemplate(id: string) {
    const t = TEMPLATES.find((x) => x.id === id);
    label = t ? t.build() : blankLabel();
    source = 'template';
  }

  function addComponent(kind: ComponentKind) {
    const id = `${kind}-${Math.random().toString(36).slice(2, 7)}`;
    const grid = label.components[0]?.grid ?? 'aws:us-east-1';
    let c: Component;
    switch (kind) {
      case 'compute':
        c = computeDefaults({ id, name: 'More servers', grid });
        break;
      case 'storage':
        c = { id, kind, name: 'Storage', included: true, grid, hosting: 'public-cloud', terabytes: 1, media: 'ssd', pue: 1.15, embodiedKgPerTb: COEFFICIENTS.storageEmbodiedKgPerTb.value, lifespanYears: 4 };
        break;
      case 'network':
        c = { id, kind, name: 'Data transfer', included: true, grid: 'country:OWID_WRL', hosting: 'public-cloud', gigabytes: 1000, kwhPerGb: COEFFICIENTS.networkKwhPerGb.value };
        break;
      case 'device':
        c = { id, kind, name: 'Users’ devices', included: true, grid: 'country:OWID_WRL', hosting: 'customer-device', activeHours: 10_000, powerW: 10, embodiedKg: COEFFICIENTS.laptopEmbodiedKg.value, lifespanYears: 4, dailyUseHours: 6 };
        break;
    }
    label.components.push(c);
  }

  function remove(i: number) {
    label.components.splice(i, 1);
  }

  async function publish() {
    const links = await labelLinks($state.snapshot(label) as Label);
    router.go(new URL(links.view).pathname + new URL(links.view).hash);
  }

  async function copyLink() {
    const links = await labelLinks($state.snapshot(label) as Label);
    copied = (await copyText(links.view)) ? 'Link copied' : 'Copy failed. Use Publish and copy from the address bar.';
    setTimeout(() => (copied = ''), 2600);
  }

  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const UNITS = ['request', 'API call', 'user', 'monthly active user', 'minute streamed', '1,000 tokens', 'transaction', 'page view', 'document', 'build', 'device', 'GB processed'];
</script>

<div class="studio">
  <header class="studio__head wrap">
    <div>
      <h1>Label studio</h1>
      <p class="lede">Describe what your software runs on. The label weighs it as you type, using the SCI equation and cited grid data.</p>
    </div>
    <div class="starts" role="group" aria-label="Start from">
      <span class="starts__label">Start from</span>
      <button class="btn btn--small btn--ghost" type="button" onclick={() => useTemplate('blank')}>Blank</button>
      {#each TEMPLATES as t (t.id)}
        <button class="btn btn--small btn--ghost" type="button" onclick={() => useTemplate(t.id)}>{t.title}</button>
      {/each}
    </div>
  </header>

  {#if source === 'template' && label.org?.startsWith('Example')}
    <div class="wrap">
      <p class="notice"><Icon name="info" size={16} /> This is an example system with synthetic numbers. Replace them with yours, or start blank.</p>
    </div>
  {:else if source === 'link'}
    <div class="wrap">
      <p class="notice"><Icon name="info" size={16} /> Loaded from a shared link. Your changes make a new label with a new code.</p>
    </div>
  {/if}

  <div class="wrap studio__grid">
    <div class="studio__form">
      <section class="sheet panel" aria-labelledby="sw-title">
        <h2 id="sw-title" class="panel__title">The software</h2>
        <div class="grid-fields form-grid">
          <label class="field span-2">
            <span class="field__label">Name</span>
            <input class="control" bind:value={label.name} maxlength="80" placeholder="e.g. Checkout API" aria-invalid={!label.name.trim()} />
          </label>
          <label class="field">
            <span class="field__label">Organisation <span class="opt">(optional)</span></span>
            <input class="control" bind:value={label.org} maxlength="80" />
          </label>
          <label class="field">
            <span class="field__label">Data describes</span>
            <input class="control" type="date" bind:value={label.date} />
          </label>
        </div>
      </section>

      <section class="sheet panel" aria-labelledby="unit-title">
        <h2 id="unit-title" class="panel__title">Functional unit (R)</h2>
        <p class="panel__hint">Pick the unit your software scales by. The score is carbon per one of these, which is why a growing product can still show progress.</p>
        <div class="grid-fields form-grid">
          <label class="field">
            <span class="field__label">Unit</span>
            <input class="control" list="units" bind:value={label.unit.name} maxlength="40" aria-invalid={!label.unit.name.trim()} />
            <datalist id="units">{#each UNITS as u (u)}<option value={u}></option>{/each}</datalist>
          </label>
          <label class="field">
            <span class="field__label">{cap(plural(label.unit.name || 'unit'))} a month</span>
            <input class="control" type="number" min="1" step="any" bind:value={label.unit.count} aria-invalid={!(label.unit.count > 0)} />
          </label>
        </div>
      </section>

      <section class="panel panel--bare" aria-labelledby="boundary-title">
        <div class="panel__row">
          <h2 id="boundary-title" class="panel__title">Software boundary</h2>
          <p class="panel__hint">Everything that significantly supports the software belongs inside. Exclusions stay on the label with their reason.</p>
        </div>
        <div class="components">
          {#each label.components as c, i (c.id)}
            <ComponentEditor bind:component={label.components[i]} periodHours={label.periodHours} onremove={() => remove(i)} issues={issuesFor(c.id)} />
          {:else}
            <p class="empty">No components yet. Add the servers, storage, network or devices your software runs on.</p>
          {/each}
        </div>
        <div class="adders" role="group" aria-label="Add a component">
          <button class="btn btn--small btn--ghost" type="button" onclick={() => addComponent('compute')}><Icon name="server" size={16} /> Servers</button>
          <button class="btn btn--small btn--ghost" type="button" onclick={() => addComponent('storage')}><Icon name="storage" size={16} /> Storage</button>
          <button class="btn btn--small btn--ghost" type="button" onclick={() => addComponent('network')}><Icon name="network" size={16} /> Network</button>
          <button class="btn btn--small btn--ghost" type="button" onclick={() => addComponent('device')}><Icon name="device" size={16} /> Devices</button>
        </div>
      </section>
    </div>

    <aside class="studio__label" aria-label="Live label">
      <div class="sticky">
        <SpecimenCard {label} {result} {code} />
        <div class="actions">
          <button class="btn btn--cobalt" type="button" onclick={publish} disabled={errors.length > 0}>
            Publish label <Icon name="arrow-right" size={16} />
          </button>
          <button class="btn btn--ghost" type="button" onclick={copyLink} disabled={errors.length > 0}>
            <Icon name="link" size={16} /> Copy link
          </button>
        </div>
        <p class="status" aria-live="polite">{copied}</p>
        {#if errors.length}
          <ul class="errors">
            {#each errors as e (e.field)}<li>{e.message}</li>{/each}
          </ul>
        {/if}
        <p class="private">Nothing leaves your browser until you share the link. The draft is kept on this device only.</p>
      </div>
    </aside>
  </div>

  <section class="wrap plan-wrap" aria-labelledby="plan-title">
    <div class="sheet panel">
      <h2 id="plan-title" class="panel__title">Reduction plan</h2>
      <p class="panel__hint">
        Each change is applied to a copy of your label and recalculated. Savings from carbon awareness use the live forecast when your main region has one{#if params.windowReduction !== null}: the cleanest four hours there are {Math.round(params.windowReduction * 100)}% below the forecast average{/if}.
      </p>
      <LeverPlan label={$state.snapshot(label) as Label} {params} unit={label.unit.name || 'unit'} />
    </div>
  </section>
</div>

<style>
  .studio {
    padding-bottom: var(--s-8);
  }
  .studio__head {
    display: grid;
    gap: var(--s-5);
    padding-block: var(--s-7) var(--s-5);
  }
  h1 {
    font-size: var(--fs-h1);
    font-weight: 820;
    font-stretch: 114%;
    letter-spacing: -0.035em;
  }
  .studio__head .lede {
    margin-top: var(--s-3);
    color: var(--ink-2);
  }
  .starts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    align-items: center;
  }
  .starts__label {
    font-size: var(--fs-small);
    font-weight: 600;
    color: var(--ink-2);
    margin-right: var(--s-2);
  }
  .notice {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    padding: 0.6rem 0.85rem;
    margin-bottom: var(--s-5);
    border-radius: 4px;
    background: rgba(230, 207, 46, 0.32);
    font-size: var(--fs-small);
  }
  .studio__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(20rem, 26rem);
    gap: clamp(1.25rem, 3vw, 2.5rem);
    align-items: start;
  }
  .studio__form {
    display: grid;
    gap: var(--s-5);
    min-width: 0;
  }
  .panel {
    padding: clamp(1.1rem, 2.5vw, 1.6rem);
    display: grid;
    gap: var(--s-4);
  }
  .panel--bare {
    padding: 0;
  }
  .panel__title {
    font-size: 1.2rem;
    font-weight: 750;
  }
  .panel__hint {
    font-size: var(--fs-small);
    color: var(--ink-2);
    max-width: 70ch;
  }
  .panel__row {
    display: grid;
    gap: var(--s-2);
  }
  .grid-fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
    gap: var(--s-4);
  }
  .span-2 {
    grid-column: span 2;
  }
  @media (max-width: 34rem) {
    .span-2 {
      grid-column: 1 / -1;
    }
  }
  .opt {
    font-weight: 400;
    color: var(--ink-3);
  }
  .components {
    display: grid;
    gap: var(--s-3);
  }
  .empty {
    padding: var(--s-5);
    border: 1px dashed var(--rule-strong);
    border-radius: var(--radius-card);
    color: var(--ink-2);
    font-size: var(--fs-small);
  }
  .adders {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
  .sticky {
    position: sticky;
    top: var(--s-5);
    display: grid;
    gap: var(--s-4);
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--s-2);
  }
  .status {
    min-height: 1.2em;
    font-size: var(--fs-small);
    color: var(--cobalt);
    font-weight: 600;
  }
  .errors {
    margin: 0;
    padding: var(--s-3) var(--s-3) var(--s-3) 1.6rem;
    border-radius: 4px;
    background: rgba(217, 68, 42, 0.08);
    color: var(--vermilion-ink);
    font-size: var(--fs-small);
    display: grid;
    gap: var(--s-1);
  }
  .private {
    font-size: var(--fs-micro);
    color: var(--ink-3);
  }
  .plan-wrap {
    margin-top: var(--s-6);
  }
  @media (max-width: 62rem) {
    .studio__grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .studio__label {
      order: -1;
    }
    .sticky {
      position: static;
    }
  }
</style>
