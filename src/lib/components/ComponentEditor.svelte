<script lang="ts">
  import type { Component, Hosting } from '../engine/types';
  import { PUE_PRESETS, COEFFICIENTS } from '../engine/coefficients';
  import { evaluateComponent } from '../engine/sci';
  import { energy, massText } from '../engine/format';
  import RegionSelect from './RegionSelect.svelte';
  import Icon from './Icon.svelte';

  let {
    component = $bindable(),
    periodHours,
    onremove,
    issues = [],
  }: { component: Component; periodHours: number; onremove: () => void; issues?: string[] } = $props();

  let open = $state(true);
  const uid = `cmp-${Math.random().toString(36).slice(2, 8)}`;

  const KIND_NAMES = { compute: 'Servers or VMs', storage: 'Storage', network: 'Network transfer', device: 'End-user devices' } as const;
  const KIND_ICONS = { compute: 'server', storage: 'storage', network: 'network', device: 'device' } as const;
  const HOSTING: { v: Hosting; t: string }[] = [
    { v: 'public-cloud', t: 'Public cloud' },
    { v: 'owned', t: 'Our own hardware' },
    { v: 'customer-device', t: 'Customers’ devices' },
  ];

  let result = $derived(evaluateComponent(component, periodHours));

  // Percent views over 0..1 fields.
  const pct = (v: number) => Math.round(v * 1000) / 10;
</script>

<section class="cmp" class:cmp--out={!component.included} aria-labelledby="{uid}-name">
  <header class="cmp__head">
    <span class="cmp__kind" title={KIND_NAMES[component.kind]}><Icon name={KIND_ICONS[component.kind]} size={20} /></span>
    <div class="cmp__title">
      <label class="visually-hidden" for="{uid}-name">Component name</label>
      <input id="{uid}-name" class="cmp__name" bind:value={component.name} maxlength="80" />
      <p class="cmp__sum num">
        {KIND_NAMES[component.kind]} · {energy(result.energyKwh)} · {massText(result.totalG)} a month
      </p>
    </div>
    <label class="switch">
      <input type="checkbox" bind:checked={component.included} />
      <span class="switch__track" aria-hidden="true"></span>
      <span class="switch__text">{component.included ? 'In boundary' : 'Excluded'}</span>
    </label>
    <button class="icon-btn" type="button" aria-expanded={open} aria-controls="{uid}-body" onclick={() => (open = !open)}>
      <Icon name={open ? 'minus' : 'plus'} size={18} />
      <span class="visually-hidden">{open ? 'Collapse' : 'Expand'} {component.name}</span>
    </button>
    <button class="icon-btn" type="button" onclick={onremove}>
      <Icon name="trash" size={18} />
      <span class="visually-hidden">Remove {component.name}</span>
    </button>
  </header>

  {#if open}
    <div class="cmp__body" id="{uid}-body">
      {#if !component.included || component.note}
        <label class="field span-all">
          <span class="field__label">{component.included ? 'Note' : 'Why is it excluded?'}</span>
          <input class="control" bind:value={component.note} maxlength="280" placeholder={component.included ? 'Optional' : 'The SCI asks you to explain every major exclusion'} aria-invalid={!component.included && !component.note?.trim()} />
        </label>
      {/if}

      {#if component.kind === 'compute'}
        <fieldset class="seg span-all">
          <legend class="field__label">How is energy known?</legend>
          <label><input type="radio" value="calculated" bind:group={component.method} /> Calculated from utilisation</label>
          <label><input type="radio" value="measured" bind:group={component.method} /> Measured (meter, RAPL, provider report)</label>
        </fieldset>

        {#if component.method === 'measured'}
          <label class="field">
            <span class="field__label">Measured IT energy, kWh a month</span>
            <input class="control" type="number" min="0" step="any" bind:value={component.measuredKwh} />
            <span class="field__hint">Before PUE. Set PUE to 1 if the meter is at the building.</span>
          </label>
        {:else}
          <label class="field">
            <span class="field__label">Instances</span>
            <input class="control" type="number" min="0" step="1" bind:value={component.count} />
          </label>
          <label class="field">
            <span class="field__label">Hours running a month</span>
            <input class="control" type="number" min="0" max={periodHours} step="1" bind:value={component.hours} />
            <span class="field__hint">{periodHours} = always on</span>
          </label>
          <label class="field">
            <span class="field__label">CPU power per instance, W (TDP share)</span>
            <input class="control" type="number" min="0" step="any" bind:value={component.tdpW} />
            <span class="field__hint">Host CPU TDP × share. 8 of 64 vCPU on 2 × 205 W ≈ 51 W.</span>
          </label>
          <label class="field">
            <span class="field__label">Average CPU utilisation, %</span>
            <input class="control" type="number" min="0" max="100" step="any" bind:value={() => pct(component.kind === 'compute' ? component.utilization : 0), (v) => component.kind === 'compute' && (component.utilization = Math.min(1, Math.max(0, (Number(v) || 0) / 100)))} />
          </label>
          <label class="field">
            <span class="field__label">Memory per instance, GB</span>
            <input class="control" type="number" min="0" step="any" bind:value={component.memoryGb} />
            <span class="field__hint">{COEFFICIENTS.memoryWPerGb.value} W per GB</span>
          </label>
        {/if}
      {/if}

      {#if component.kind === 'storage'}
        <label class="field">
          <span class="field__label">Stored, TB (with replicas)</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.terabytes} />
        </label>
        <label class="field">
          <span class="field__label">Media</span>
          <select class="control" bind:value={component.media}>
            <option value="ssd">SSD (1.2 Wh per TB-hour)</option>
            <option value="hdd">HDD (0.65 Wh per TB-hour)</option>
          </select>
        </label>
      {/if}

      {#if component.kind === 'network'}
        <label class="field">
          <span class="field__label">Data transferred, GB a month</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.gigabytes} />
        </label>
        <label class="field">
          <span class="field__label">Network energy, kWh per GB</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.kwhPerGb} />
          <span class="field__hint">Estimates range widely. Default {COEFFICIENTS.networkKwhPerGb.value} from Cloud Carbon Footprint.</span>
        </label>
      {/if}

      {#if component.kind === 'device'}
        <label class="field">
          <span class="field__label">Hours of use a month, all users</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.activeHours} />
          <span class="field__hint">Users × hours each</span>
        </label>
        <label class="field">
          <span class="field__label">Device power while in use, W</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.powerW} />
          <span class="field__hint">Phone 2–4 W, laptop 10–30 W</span>
        </label>
        <label class="field">
          <span class="field__label">Device use per day, hours</span>
          <input class="control" type="number" min="0.1" max="24" step="any" bind:value={component.dailyUseHours} />
          <span class="field__hint">Across all apps; sets this app’s share of the device</span>
        </label>
      {/if}

      {#if component.kind === 'compute' || component.kind === 'storage'}
        <label class="field">
          <span class="field__label">Data-centre PUE</span>
          <input class="control" type="number" min="1" max="5" step="0.01" list="{uid}-pue" bind:value={component.pue} />
          <datalist id="{uid}-pue">
            {#each PUE_PRESETS as p (p.id)}<option value={p.value}>{p.label}</option>{/each}
          </datalist>
          <span class="field__hint">Hyperscale ≈ 1.1, enterprise ≈ 1.56</span>
        </label>
      {/if}

      <label class="field span-2">
        <span class="field__label">Grid</span>
        <RegionSelect bind:value={component.grid} allowCustom />
      </label>
      {#if component.grid === 'custom'}
        <label class="field">
          <span class="field__label">Intensity, g CO₂e/kWh</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.customIntensity} aria-invalid={!(typeof component.customIntensity === 'number' && component.customIntensity >= 0)} />
          <span class="field__hint">e.g. a marginal value from WattTime</span>
        </label>
      {/if}

      {#if component.kind !== 'network'}
        <label class="field">
          <span class="field__label">Hardware owner</span>
          <select class="control" bind:value={component.hosting}>
            {#each HOSTING as h (h.v)}<option value={h.v}>{h.t}</option>{/each}
          </select>
        </label>
      {/if}

      {#if component.kind === 'compute'}
        <label class="field">
          <span class="field__label">Embodied carbon per host, kg</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.embodiedKg} />
          <span class="field__hint"><span class="tag tag--estimate">Estimate</span> replace with vendor PCF</span>
        </label>
        <label class="field">
          <span class="field__label">Host lifespan, years</span>
          <input class="control" type="number" min="0.5" max="20" step="0.5" bind:value={component.lifespanYears} />
        </label>
        <label class="field">
          <span class="field__label">Share of host reserved, %</span>
          <input class="control" type="number" min="0" max="100" step="any" bind:value={() => pct(component.kind === 'compute' ? component.hostShare : 1), (v) => component.kind === 'compute' && (component.hostShare = Math.min(1, Math.max(0, (Number(v) || 0) / 100)))} />
          <span class="field__hint">8 of 64 vCPU = 12.5%</span>
        </label>
      {:else if component.kind === 'storage'}
        <label class="field">
          <span class="field__label">Embodied carbon per TB, kg</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.embodiedKgPerTb} />
        </label>
        <label class="field">
          <span class="field__label">Drive lifespan, years</span>
          <input class="control" type="number" min="0.5" max="20" step="0.5" bind:value={component.lifespanYears} />
        </label>
      {:else if component.kind === 'device'}
        <label class="field">
          <span class="field__label">Embodied carbon per device, kg</span>
          <input class="control" type="number" min="0" step="any" bind:value={component.embodiedKg} />
          <span class="field__hint"><span class="tag tag--estimate">Estimate</span> phone ≈ 60, laptop ≈ 250</span>
        </label>
        <label class="field">
          <span class="field__label">Device lifespan, years</span>
          <input class="control" type="number" min="0.5" max="20" step="0.5" bind:value={component.lifespanYears} />
        </label>
      {/if}

      {#if component.included && !component.note}
        <button class="add-note span-all" type="button" onclick={() => (component.note = ' ')}>Add a note</button>
      {/if}

      {#if issues.length}
        <ul class="issues span-all" role="alert">
          {#each issues as m (m)}<li><Icon name="alert" size={15} /> {m}</li>{/each}
        </ul>
      {/if}
    </div>
  {/if}
</section>

<style>
  .cmp {
    border: 1px solid var(--rule);
    border-radius: var(--radius-card);
    background: #fff;
    transition: opacity 200ms var(--ease-out);
  }
  .cmp--out {
    background: color-mix(in srgb, #fff 55%, var(--desk));
  }
  .cmp--out .cmp__body {
    opacity: 0.8;
  }
  .cmp__head {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    padding: var(--s-3) var(--s-3) var(--s-3) var(--s-4);
  }
  .cmp__kind {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 4px;
    background: var(--mist-light);
    color: var(--cobalt-ink);
    flex: none;
  }
  .cmp__title {
    flex: 1;
    min-width: 0;
  }
  .cmp__name {
    width: 100%;
    border: 0;
    border-bottom: 1px dashed transparent;
    background: transparent;
    font-weight: 650;
    font-size: 1rem;
    padding: 0.1rem 0;
  }
  .cmp__name:hover {
    border-bottom-color: var(--rule-strong);
  }
  .cmp__name:focus-visible {
    outline: none;
    border-bottom: 1px solid var(--cobalt);
  }
  .cmp__sum {
    font-size: var(--fs-micro);
    color: var(--ink-3);
  }
  .icon-btn {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--ink-2);
    flex: none;
  }
  .icon-btn:hover {
    border-color: var(--rule);
    background: var(--pristine);
  }
  .switch {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    cursor: pointer;
    font-size: var(--fs-micro);
    font-weight: 600;
    color: var(--ink-2);
    flex: none;
  }
  .switch input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }
  .switch__track {
    width: 2.1rem;
    height: 1.2rem;
    border-radius: 999px;
    background: var(--rule-strong);
    position: relative;
    transition: background-color 180ms var(--ease-out);
  }
  .switch__track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: calc(1.2rem - 4px);
    height: calc(1.2rem - 4px);
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
    transition: transform 200ms var(--ease-out);
  }
  .switch input:checked + .switch__track {
    background: var(--cobalt);
  }
  .switch input:checked + .switch__track::after {
    transform: translateX(0.9rem);
  }
  .switch input:focus-visible + .switch__track {
    outline: 2px solid var(--cobalt);
    outline-offset: 2px;
  }
  .cmp__body {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 12.5rem), 1fr));
    gap: var(--s-4);
    padding: var(--s-4);
    border-top: 1px solid var(--rule);
  }
  /* Label, control and hint share rows across a line of fields, so inputs line up
     even when one label wraps to two lines. */
  @supports (grid-template-rows: subgrid) {
    .cmp__body > .field:not(.span-all) {
      grid-row: span 3;
      grid-template-rows: subgrid;
      row-gap: 0.35rem;
      align-items: end;
    }
    .cmp__body > .field:not(.span-all) :global(.field__hint) {
      align-self: start;
    }
  }
  .span-all {
    grid-column: 1 / -1;
  }
  .span-2 {
    grid-column: span 2;
  }
  @media (max-width: 34rem) {
    .span-2 {
      grid-column: 1 / -1;
    }
    .switch__text {
      display: none;
    }
  }
  .seg {
    border: 0;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2) var(--s-5);
  }
  .seg legend {
    margin-bottom: var(--s-2);
    padding: 0;
  }
  .seg label {
    display: inline-flex;
    gap: 0.45rem;
    align-items: center;
    font-size: var(--fs-small);
  }
  .add-note {
    justify-self: start;
    border: 0;
    background: none;
    padding: 0;
    font-size: var(--fs-micro);
    color: var(--cobalt);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  .issues {
    list-style: none;
    margin: 0;
    padding: var(--s-3);
    border-radius: 4px;
    background: rgba(217, 68, 42, 0.08);
    color: var(--vermilion-ink);
    font-size: var(--fs-small);
    display: grid;
    gap: var(--s-1);
  }
  .issues li {
    display: flex;
    gap: 0.4rem;
    align-items: flex-start;
  }
</style>
