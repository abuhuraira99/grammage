<script lang="ts">
  /**
   * 24/7 matching, hour by hour. Each bar is that hour's demand, split into the part
   * covered by carbon-free supply and the part met by the grid mix. The line is the
   * clean supply itself, so surplus hours are visible too.
   */
  let { demand, clean }: { demand: number[]; clean: number[] } = $props();

  let width = $state(600);
  const height = 220;
  const pad = { t: 10, r: 8, b: 26, l: 36 };
  const hours = $derived(Math.min(24, demand.length, clean.length));
  const max = $derived(Math.max(1, ...demand.slice(0, hours), ...clean.slice(0, hours)) * 1.08);
  const bw = $derived((width - pad.l - pad.r) / Math.max(1, hours));
  const x = (h: number) => pad.l + h * bw;
  const y = (v: number) => pad.t + (1 - v / max) * (height - pad.t - pad.b);
  const line = $derived(
    Array.from({ length: hours }, (_, h) => `${h ? 'L' : 'M'}${x(h) + bw / 2},${y(Math.max(0, clean[h] || 0))}`).join(''),
  );
  let tip = $state<number | null>(null);
</script>

<div class="hm">
  <div class="legend" aria-hidden="true">
    <span><i class="sw sw--matched"></i>Covered by carbon-free supply</span>
    <span><i class="sw sw--grid"></i>Met by the grid mix</span>
    <span><i class="ln"></i>Carbon-free supply</span>
  </div>
  <div class="plot" bind:clientWidth={width}>
    <svg viewBox="0 0 {width} {height}" {height} role="img" aria-label="Hourly demand against carbon-free supply over 24 hours" onpointerleave={() => (tip = null)}>
      {#each [0, 0.5, 1] as f (f)}
        <line class="grid" x1={pad.l} x2={width - pad.r} y1={y(max * f / 1.08)} y2={y(max * f / 1.08)} />
      {/each}
      {#each Array.from({ length: hours }) as _, h (h)}
        {@const d = Math.max(0, demand[h] || 0)}
        {@const c = Math.max(0, clean[h] || 0)}
        {@const m = Math.min(d, c)}
        <g
          role="presentation"
          onpointerenter={() => (tip = h)}
        >
          <rect class="hit" x={x(h)} y={pad.t} width={bw} height={height - pad.t - pad.b} />
          {#if m > 0}<rect class="bar bar--matched" x={x(h) + 1} y={y(m)} width={Math.max(1, bw - 2)} height={y(0) - y(m)} rx="1.5" />{/if}
          {#if d > m}<rect class="bar bar--grid" x={x(h) + 1} y={y(d)} width={Math.max(1, bw - 2)} height={Math.max(0, y(m) - y(d) - 2)} rx="1.5" />{/if}
        </g>
        {#if h % 3 === 0}<text class="axis" x={x(h) + bw / 2} y={height - 8} text-anchor="middle">{String(h).padStart(2, '0')}:00</text>{/if}
      {/each}
      <path class="clean" d={line} />
    </svg>
    {#if tip !== null}
      {@const d = Math.max(0, demand[tip] || 0)}
      {@const c = Math.max(0, clean[tip] || 0)}
      <div class="tip" style="left:{Math.min(Math.max(x(tip) + bw / 2, 80), width - 80)}px">
        <strong>{String(tip).padStart(2, '0')}:00</strong> · demand {d}, clean {c} · {d > 0 ? Math.round((Math.min(d, c) / d) * 100) : 0}% covered
      </div>
    {/if}
  </div>
</div>

<style>
  .hm {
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
  .sw--matched {
    background: var(--data-operational);
  }
  .sw--grid {
    background: var(--data-embodied);
  }
  .ln {
    width: 16px;
    height: 0;
    border-top: 2px solid var(--data-clean);
  }
  .plot {
    position: relative;
  }
  svg {
    width: 100%;
    overflow: visible;
  }
  .grid {
    stroke: var(--rule);
  }
  .axis {
    font-size: 10.5px;
    fill: var(--ink-3);
  }
  .hit {
    fill: transparent;
  }
  .bar--matched {
    fill: var(--data-operational);
  }
  .bar--grid {
    fill: var(--data-embodied);
  }
  .clean {
    fill: none;
    stroke: var(--data-clean);
    stroke-width: 2;
  }
  .tip {
    position: absolute;
    top: -0.4rem;
    transform: translate(-50%, -100%);
    padding: 0.35rem 0.55rem;
    border-radius: 4px;
    background: var(--ink);
    color: var(--pristine);
    font-size: 0.72rem;
    white-space: nowrap;
    pointer-events: none;
  }
</style>
