<script lang="ts">
  /**
   * A swatch book fanned on its rivet. The chosen card stands upright on top and
   * the rest spread behind it. The book itself riffles: arrow keys when it has
   * focus, a sideways swipe on a trackpad, or a horizontal drag; clicking a
   * card's visible edge brings it forward. An external index can also drive it.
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
    label = 'Swatch book',
  }: {
    leaves: Leaf[];
    selected: string;
    card: Snippet<[Leaf, boolean]>;
    label?: string;
  } = $props();

  let spread = $state(false);
  let order = $derived.by(() => {
    const i = Math.max(0, leaves.findIndex((l) => l.id === selected));
    return [...leaves.slice(i), ...leaves.slice(0, i)];
  });
  const depth = (id: string) => order.findIndex((l) => l.id === id);
  let current = $derived(leaves.find((l) => l.id === selected));

  function step(dir: 1 | -1) {
    const i = leaves.findIndex((l) => l.id === selected);
    selected = leaves[(i + dir + leaves.length) % leaves.length].id;
  }

  function onKey(e: KeyboardEvent) {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
    else return;
    e.preventDefault();
  }

  // Sideways trackpad swipes riffle the book; vertical wheel keeps scrolling the page.
  let wheelLock = 0;
  function onWheel(e: WheelEvent) {
    if (Math.abs(e.deltaX) < 24 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (now < wheelLock) return;
    wheelLock = now + 450;
    step(e.deltaX > 0 ? 1 : -1);
  }

  // Horizontal drag, one card per 40px, never starting on a form control.
  let dragX: number | null = null;
  let dragged = false;
  function onDown(e: PointerEvent) {
    const t = e.target as HTMLElement;
    if (t.closest('input, select, textarea, button, a, label')) return;
    dragX = e.clientX;
    dragged = false;
  }
  function onMove(e: PointerEvent) {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    if (Math.abs(dx) >= 40) {
      step(dx < 0 ? 1 : -1);
      dragX = e.clientX;
      dragged = true;
    }
  }
  function onUp() {
    dragX = null;
  }
  function pick(id: string, e: MouseEvent) {
    if (dragged) {
      e.preventDefault();
      dragged = false;
      return;
    }
    selected = id;
  }
</script>

<!-- Focusable on purpose: the book is a control that the arrow keys riffle. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="fan"
  class:spread
  role="group"
  aria-roledescription="swatch book"
  aria-label="{label}. Showing {current?.title}. Use the left and right arrow keys to riffle."
  tabindex="0"
  onkeydown={onKey}
  onwheel={onWheel}
  onpointerdown={onDown}
  onpointermove={onMove}
  onpointerup={onUp}
  onpointercancel={onUp}
  onpointerenter={() => (spread = true)}
  onpointerleave={() => {
    spread = false;
    onUp();
  }}
>
  {#each leaves as l (l.id)}
    {@const d = depth(l.id)}
    <div class="leaf" aria-hidden={d !== 0} style="--d:{d}; z-index:{leaves.length - d};">
      <div class="leaf__body" inert={d !== 0}>{@render card(l, d === 0)}</div>
      {#if d !== 0}
        <button class="leaf__pick" tabindex="-1" aria-hidden="true" onclick={(e) => pick(l.id, e)}></button>
      {/if}
    </div>
  {/each}
</div>

<style>
  .fan {
    --step: 11deg;
    --hole: var(--cobalt);
    position: relative;
    display: grid;
    width: 100%;
    max-width: 27.5rem;
    touch-action: pan-y;
    border-radius: var(--radius-card);
  }
  .fan.spread {
    --step: 14deg;
  }
  .fan:focus-visible {
    outline: 2px solid var(--citrine);
    outline-offset: 8px;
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
    cursor: pointer;
    border-radius: var(--radius-card);
  }
  /* Phones: no room to fan sideways, so the book stacks with a small offset. */
  @media (max-width: 40rem) {
    .leaf {
      transform-origin: 1.5rem calc(100% - 1.5rem);
      /* Up and to the left, unrotated, so the deepest leaf stays inside the gutter. */
      transform: translate(calc(var(--d) * -4px), calc(var(--d) * -10px));
    }
    .fan {
      margin-top: 1.75rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .leaf {
      transition: none;
    }
  }
</style>
