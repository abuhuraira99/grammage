<script lang="ts">
  /**
   * A swatch book fanned on its rivet. The chosen card stands upright on top;
   * the rest spread behind it. Pick a card with the tabs, by clicking a card's
   * edge, or with the arrow keys; the book riffles round to it.
   */
  import type { Snippet } from 'svelte';

  interface Leaf {
    id: string;
    title: string;
  }

  let {
    leaves,
    selected = $bindable(),
    card,
    showTabs = true,
  }: {
    leaves: Leaf[];
    selected: string;
    card: Snippet<[Leaf, boolean]>;
    showTabs?: boolean;
  } = $props();

  let spread = $state(false);
  let order = $derived.by(() => {
    const i = Math.max(0, leaves.findIndex((l) => l.id === selected));
    return [...leaves.slice(i), ...leaves.slice(0, i)];
  });

  function depth(id: string) {
    return order.findIndex((l) => l.id === id);
  }

  function step(dir: 1 | -1) {
    const i = leaves.findIndex((l) => l.id === selected);
    selected = leaves[(i + dir + leaves.length) % leaves.length].id;
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
      focusTab();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
      focusTab();
    }
  }

  let tablist: HTMLElement | undefined = $state();
  function focusTab() {
    queueMicrotask(() => tablist?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  }
</script>

<div class="fan-wrap">
  {#if showTabs}
  <div class="tabs" role="tablist" aria-label="Swatch book" bind:this={tablist}>
    {#each leaves as l (l.id)}
      <button
        role="tab"
        id="tab-{l.id}"
        aria-selected={l.id === selected}
        aria-controls="leaf-{l.id}"
        tabindex={l.id === selected ? 0 : -1}
        onclick={() => (selected = l.id)}
        onkeydown={onKey}
      >
        {l.title}
      </button>
    {/each}
  </div>
  {/if}

  <div
    class="fan"
    class:spread
    role="presentation"
    onpointerenter={() => (spread = true)}
    onpointerleave={() => (spread = false)}
  >
    {#each leaves as l (l.id)}
      {@const d = depth(l.id)}
      <div
        class="leaf"
        id="leaf-{l.id}"
        role={showTabs ? 'tabpanel' : undefined}
        aria-labelledby={showTabs ? `tab-${l.id}` : undefined}
        aria-label={showTabs ? undefined : l.title}
        aria-hidden={d !== 0}
        style="--d:{d}; z-index:{leaves.length - d};"
      >
        <div class="leaf__body" inert={d !== 0}>{@render card(l, d === 0)}</div>
        {#if d !== 0}
          <button class="leaf__pick" tabindex="-1" aria-hidden="true" onclick={() => (selected = l.id)}></button>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .fan-wrap {
    display: grid;
    gap: var(--s-4);
    width: 100%;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
  .tabs button {
    min-height: 2.25rem;
    padding: 0.35rem 0.8rem;
    border: 1px solid var(--on-cobalt-rule);
    border-radius: 999px;
    background: transparent;
    color: var(--on-cobalt-2);
    font-size: 0.86rem;
    font-weight: 560;
    transition:
      background-color 160ms var(--ease-out),
      color 160ms var(--ease-out),
      border-color 160ms var(--ease-out);
  }
  .tabs button:hover {
    color: #fff;
    border-color: rgba(255, 255, 255, 0.5);
  }
  .tabs button[aria-selected='true'] {
    background: var(--pristine);
    color: var(--ink);
    border-color: var(--pristine);
  }

  .fan {
    --step: 7.5deg;
    position: relative;
    display: grid;
    width: 100%;
    max-width: 27.5rem;
  }
  .fan.spread {
    --step: 11deg;
  }
  .leaf {
    grid-area: 1 / 1;
    position: relative;
    transform-origin: 1.5rem calc(100% - 1.5rem);
    transform: rotate(calc(var(--d) * var(--step)));
    transition: transform 720ms var(--ease-out);
    transition-delay: calc(var(--d) * 40ms);
  }
  .leaf__body {
    display: grid;
  }
  .leaf__pick {
    position: absolute;
    inset: 0;
    z-index: 5;
    border: 0;
    background: transparent;
    pointer-events: auto;
    cursor: pointer;
    border-radius: var(--radius-card);
  }
  @media (max-width: 40rem) {
    .fan {
      --step: 3.5deg;
    }
    .fan.spread {
      --step: 5deg;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .leaf {
      transition: none;
    }
  }
</style>
