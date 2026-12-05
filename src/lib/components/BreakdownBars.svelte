<script lang="ts">
  /**
   * Per-component carbon, split into operational (E × I) and embodied (M).
   * Two series: a legend is always shown, and each row is direct-labelled with its total.
   * A table view carries the same numbers for screen readers and copy-paste.
   */
  import type { ComponentResult } from '../engine/types';
  import { massText, percent } from '../engine/format';

  let { components }: { components: ComponentResult[] } = $props();

  let rows = $derived(components.filter((c) => c.included).sort((a, b) => b.totalG - a.totalG));
  let max = $derived(Math.max(1e-9, ...rows.map((r) => r.totalG)));
  let total = $derived(rows.reduce((s, r) => s + r.totalG, 0));
  let showTable = $state(false);
  let tip = $state<{ text: string; x: number; y: number } | null>(null);

  function show(e: PointerEvent | FocusEvent, text: string) {
    const el = e.currentTarget as HTMLElement;
    const host = el.closest('.bars') as HTMLElement;
    const r = el.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    tip = { text, x: r.left - h.left + r.width / 2, y: r.top - h.top };
  }
</script>

<div class="bars">
  <div class="legend" aria-hidden="true">
    <span><i class="sw sw--op"></i>Operational (E × I)</span>
    <span><i class="sw sw--emb"></i>Embodied (M)</span>
  </div>

  {#if showTable}
    <table class="table">
      <caption class="visually-hidden">Carbon per component, one month</caption>
      <thead><tr><th scope="col">Component</th><th scope="col">Operational</th><th scope="col">Embodied</th><th scope="col">Total</th><th scope="col">Share</th></tr></thead>
      <tbody>
        {#each rows as r (r.id)}
          <tr>
            <th scope="row">{r.name}</th>
            <td class="num">{massText(r.operationalG)}</td>
            <td class="num">{massText(r.embodiedG)}</td>
            <td class="num">{massText(r.totalG)}</td>
            <td class="num">{percent(total > 0 ? r.totalG / total : 0)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <ul class="rows" aria-label="Carbon per component, one month">
      {#each rows as r (r.id)}
        <li>
          <span class="row__name">{r.name}</span>
          <span class="row__track">
            {#if r.operationalG > 0}
              <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
              <span
                class="seg seg--op"
                style="width:{(r.operationalG / max) * 100}%"
                tabindex="0"
                role="img"
                aria-label="{r.name}, operational {massText(r.operationalG)}"
                onpointerenter={(e) => show(e, `Operational · ${massText(r.operationalG)}`)}
                onpointerleave={() => (tip = null)}
                onfocus={(e) => show(e, `Operational · ${massText(r.operationalG)}`)}
                onblur={() => (tip = null)}
              ></span>
            {/if}
            {#if r.embodiedG > 0}
              <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
              <span
                class="seg seg--emb"
                style="width:{(r.embodiedG / max) * 100}%"
                tabindex="0"
                role="img"
                aria-label="{r.name}, embodied {massText(r.embodiedG)}"
                onpointerenter={(e) => show(e, `Embodied · ${massText(r.embodiedG)}`)}
                onpointerleave={() => (tip = null)}
                onfocus={(e) => show(e, `Embodied · ${massText(r.embodiedG)}`)}
                onblur={() => (tip = null)}
              ></span>
            {/if}
            <span class="row__total num">{massText(r.totalG)}</span>
          </span>
        </li>
      {/each}
    </ul>
  {/if}

  {#if tip}
    <div class="tip" style="left:{tip.x}px; top:{tip.y}px">{tip.text}</div>
  {/if}

  <button class="toggle" type="button" onclick={() => (showTable = !showTable)}>{showTable ? 'Show chart' : 'Show as table'}</button>
</div>

<style>
  .bars {
    position: relative;
    display: grid;
    gap: var(--s-3);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-4);
    font-size: var(--fs-micro);
    color: var(--ink-2);
  }
  .legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }
  .sw {
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }
  .sw--op {
    background: var(--data-operational);
  }
  .sw--emb {
    background: var(--data-embodied);
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s-3);
  }
  .rows li {
    display: grid;
    gap: 0.25rem;
  }
  .row__name {
    font-size: var(--fs-small);
    font-weight: 600;
  }
  .row__track {
    display: flex;
    align-items: center;
    gap: 2px;
    min-height: 14px;
  }
  .seg {
    display: block;
    height: 14px;
    min-width: 2px;
    border-radius: 2px;
    cursor: default;
    transition: filter 150ms var(--ease-out);
  }
  .seg:hover,
  .seg:focus-visible {
    filter: brightness(1.12);
  }
  .seg--op {
    background: var(--data-operational);
  }
  .seg--emb {
    background: var(--data-embodied);
  }
  .row__total {
    margin-left: 0.5rem;
    font-size: var(--fs-micro);
    color: var(--ink-2);
    white-space: nowrap;
  }
  .tip {
    position: absolute;
    transform: translate(-50%, calc(-100% - 8px));
    padding: 0.35rem 0.55rem;
    border-radius: 4px;
    background: var(--ink);
    color: var(--pristine);
    font-size: 0.75rem;
    white-space: nowrap;
    pointer-events: none;
  }
  .table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--fs-small);
  }
  .table th,
  .table td {
    padding: 0.4rem 0.3rem;
    border-bottom: 1px solid var(--rule);
    text-align: right;
  }
  .table th:first-child {
    text-align: left;
  }
  .toggle {
    justify-self: start;
    border: 0;
    background: none;
    padding: 0;
    font-size: var(--fs-micro);
    color: var(--cobalt);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
</style>
