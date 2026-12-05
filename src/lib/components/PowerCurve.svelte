<script lang="ts">
  /**
   * Energy proportionality, made touchable. Power drawn against utilisation follows
   * the Teads curve: it starts well above zero (static draw) and flattens near full
   * load, so a busy server does more work per watt than an idle one.
   */
  import { powerFactor, relativeEnergyPerWork } from '../engine/sci';

  let { utilization = $bindable(0.2) }: { utilization?: number } = $props();

  let width = $state(420);
  const height = 210;
  const pad = { t: 12, r: 12, b: 34, l: 42 };
  const x = (u: number) => pad.l + u * (width - pad.l - pad.r);
  const y = (f: number) => pad.t + (1 - f / 1.1) * (height - pad.t - pad.b);

  const curve = $derived.by(() => {
    let d = '';
    for (let i = 0; i <= 50; i++) {
      const u = i / 50;
      d += `${i ? 'L' : 'M'}${x(u)},${y(powerFactor(u))}`;
    }
    return d;
  });
  const ideal = $derived(`M${x(0)},${y(0)}L${x(1)},${y(1.02)}`);
  const pf = $derived(powerFactor(utilization));
  const per = $derived(relativeEnergyPerWork(utilization));
</script>

<div class="pc">
  <div class="pc__plot" bind:clientWidth={width}>
    <svg viewBox="0 0 {width} {height}" {height} role="img" aria-label="Power drawn against CPU utilisation. At {Math.round(utilization * 100)}% utilisation the server draws {Math.round(pf * 100)}% of its rated power.">
      {#each [0, 0.25, 0.5, 0.75, 1] as f (f)}
        <line class="grid" x1={pad.l} x2={width - pad.r} y1={y(f)} y2={y(f)} />
        <text class="axis" x={pad.l - 8} y={y(f)} dy="0.32em" text-anchor="end">{Math.round(f * 100)}%</text>
      {/each}
      {#each [0, 0.25, 0.5, 0.75, 1] as u (u)}
        <text class="axis" x={x(u)} y={height - pad.b + 16} text-anchor="middle">{Math.round(u * 100)}%</text>
      {/each}
      <text class="axis axis--title" x={x(0.5)} y={height - 2} text-anchor="middle">CPU utilisation</text>
      <path class="ideal" d={ideal} />
      <path class="curve" d={curve} />
      <line class="drop" x1={x(utilization)} x2={x(utilization)} y1={y(0)} y2={y(pf)} />
      <circle class="dot" cx={x(utilization)} cy={y(pf)} r="5.5" />
      <line class="leader" x1={x(0)} y1={y(0.12)} x2={x(0.62)} y2={y(0.12)} />
      <circle class="idle" cx={x(0)} cy={y(0.12)} r="3" />
      <text class="note" x={x(0.63)} y={y(0.12)} dy="0.32em">idle still draws 12%</text>
    </svg>
  </div>
  <label class="pc__slider">
    <span class="field__label">Utilisation <strong class="num">{Math.round(utilization * 100)}%</strong></span>
    <input type="range" min="0.05" max="1" step="0.01" bind:value={utilization} />
  </label>
  <p class="pc__read">
    Draws <strong class="num">{Math.round(pf * 100)}%</strong> of rated power for
    <strong class="num">{Math.round(utilization * 100)}%</strong> of its work, so each job costs
    <strong class="num">{per.toFixed(1)}×</strong> the energy it would on a fully busy machine.
  </p>
</div>

<style>
  .pc {
    display: grid;
    gap: var(--s-3);
  }
  svg {
    width: 100%;
    overflow: visible;
  }
  .grid {
    stroke: var(--rule);
  }
  .axis {
    fill: var(--ink-3);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .axis--title {
    font-weight: 600;
    fill: var(--ink-2);
  }
  .ideal {
    stroke: var(--ink-3);
    stroke-dasharray: 3 4;
    fill: none;
  }
  .curve {
    stroke: var(--data-operational);
    stroke-width: 2.5;
    fill: none;
  }
  .drop {
    stroke: var(--data-operational);
    stroke-width: 1;
    opacity: 0.5;
  }
  .dot {
    fill: var(--data-operational);
    stroke: var(--pristine);
    stroke-width: 2;
  }
  .note {
    font-size: 11px;
    fill: var(--ink-2);
    paint-order: stroke;
    stroke: var(--pristine);
    stroke-width: 4px;
  }
  .leader {
    stroke: var(--ink-3);
    stroke-width: 1;
    stroke-dasharray: 2 3;
  }
  .idle {
    fill: var(--ink-2);
  }
  .pc__slider {
    display: grid;
    gap: 0.2rem;
  }
  .pc__read {
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .pc__read strong {
    color: var(--ink);
  }
</style>
