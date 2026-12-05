<script lang="ts">
  /** Regions ranked by annual grid intensity. One series, so the heading names it; each bar is direct-labelled. */
  import type { GridZone } from '../engine/grid';

  let { zones, highlight = '' }: { zones: GridZone[]; highlight?: string } = $props();

  let sorted = $derived([...zones].sort((a, b) => a.g - b.g));
  let max = $derived(Math.max(1, ...sorted.map((z) => z.g)));
</script>

<ol class="rb">
  {#each sorted as z (z.key)}
    <li class:hl={z.key === highlight} title={z.source}>
      <span class="rb__name">
        <strong>{z.label.replace(/^(AWS|Azure|Google Cloud) /, '')}</strong>
        <span>{z.place}</span>
        {#if z.live}<span class="rb__live">live</span>{/if}
      </span>
      <span class="rb__track">
        <span class="rb__bar" style="width:{(z.g / max) * 100}%"></span>
        <span class="rb__val num">{Math.round(z.g)}</span>
      </span>
    </li>
  {/each}
</ol>

<style>
  .rb {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  li {
    display: grid;
    grid-template-columns: minmax(11rem, 16rem) minmax(0, 1fr);
    gap: var(--s-4);
    align-items: center;
    padding: 0.3rem 0.4rem;
    border-radius: 3px;
  }
  li:hover {
    background: rgba(35, 52, 144, 0.06);
  }
  li.hl {
    background: rgba(230, 207, 46, 0.35);
  }
  .rb__name {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
    min-width: 0;
    font-size: var(--fs-small);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rb__name strong {
    font-weight: 650;
  }
  .rb__name span {
    color: var(--ink-3);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rb__live {
    flex: none;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--cobalt) !important;
  }
  .rb__track {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .rb__bar {
    height: 12px;
    min-width: 2px;
    background: var(--cobalt-mark);
    border-radius: 2px;
  }
  .rb__val {
    font-size: var(--fs-micro);
    color: var(--ink-2);
  }
  @media (max-width: 36rem) {
    li {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.2rem;
    }
  }
</style>
