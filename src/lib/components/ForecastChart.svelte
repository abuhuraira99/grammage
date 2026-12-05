<script lang="ts">
  /**
   * Grid intensity over time. One series, so no legend: the surrounding heading names it.
   * Measured intervals are drawn solid, forecast intervals lighter. The cleanest window,
   * when given, is marked as a band. Hover, touch or arrow keys move a crosshair.
   */
  import type { LivePoint, Window } from '../engine/forecast';

  let {
    points,
    stepMinutes = 30,
    highlight = null,
    height = 260,
    compact = false,
    tone = 'paper',
    label = 'Grid carbon intensity',
  }: {
    points: LivePoint[];
    stepMinutes?: number;
    highlight?: Window | null;
    height?: number;
    compact?: boolean;
    tone?: 'paper' | 'cobalt';
    label?: string;
  } = $props();

  let width = $state(640);
  let cursor = $state<number | null>(null);
  let now = $state(Date.now());

  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(t);
  });

  const pad = $derived(compact ? { t: 10, r: 8, b: 22, l: 8 } : { t: 14, r: 14, b: 30, l: 46 });
  const step = $derived(stepMinutes * 60_000);
  const t0 = $derived(points.length ? points[0].t : 0);
  const t1 = $derived(points.length ? points[points.length - 1].t + step : 1);
  const gMax = $derived(Math.max(50, ...points.map((p) => p.g)) * 1.12);
  const gMin = 0;

  const x = (t: number) => pad.l + ((t - t0) / (t1 - t0)) * (width - pad.l - pad.r);
  const y = (g: number) => pad.t + (1 - (g - gMin) / (gMax - gMin)) * (height - pad.t - pad.b);

  function pathFor(pts: LivePoint[]): string {
    if (!pts.length) return '';
    let d = '';
    pts.forEach((p, i) => {
      const xs = x(p.t);
      const xe = x(p.t + step);
      const yy = y(p.g);
      d += i === 0 ? `M${xs},${yy}` : `L${xs},${yy}`;
      d += `L${xe},${yy}`;
    });
    return d;
  }

  const actual = $derived(points.filter((p) => p.kind === 'actual'));
  const forecast = $derived.by(() => {
    // Start the forecast line where the measured line ends so there is no gap.
    const f = points.filter((p) => p.kind === 'forecast');
    const lastActual = actual[actual.length - 1];
    return lastActual && f.length ? [lastActual, ...f] : f;
  });
  const areaPath = $derived(
    points.length ? `${pathFor(points)}L${x(t1)},${y(0)}L${x(t0)},${y(0)}Z` : '',
  );

  const yTicks = $derived.by(() => {
    const raw = gMax / 4;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const nice = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= raw) ?? raw;
    const out: number[] = [];
    for (let v = 0; v <= gMax; v += nice) out.push(v);
    return out;
  });

  // Pick the smallest hour step whose labels fit the plot width (about 64px each).
  const narrow = $derived(width < 480);
  const xTicks = $derived.by(() => {
    if (!points.length) return [];
    const hours = (t1 - t0) / 3_600_000;
    const room = Math.max(1, Math.floor((width - pad.l - pad.r) / (narrow ? 44 : 64)));
    const every = [1, 3, 6, 12, 24].find((h) => hours / h <= room) ?? 24;
    const out: number[] = [];
    const start = new Date(t0);
    start.setMinutes(0, 0, 0);
    for (let t = start.getTime(); t <= t1; t += 3_600_000) {
      const h = new Date(t).getHours();
      if (t >= t0 && h % every === 0) out.push(t);
    }
    return out;
  });

  const hourFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
  const fullFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

  const hovered = $derived(cursor !== null ? points[cursor] : null);

  function nearest(clientX: number, rect: DOMRect) {
    const px = ((clientX - rect.left) / rect.width) * width;
    const t = t0 + ((px - pad.l) / (width - pad.l - pad.r)) * (t1 - t0);
    let best = 0;
    for (let i = 0; i < points.length; i++) {
      if (points[i].t <= t) best = i;
      else break;
    }
    return best;
  }

  function onMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement;
    cursor = nearest(e.clientX, svg.getBoundingClientRect());
  }

  function onKey(e: KeyboardEvent) {
    if (!points.length) return;
    const nowIdx = points.findIndex((p) => p.t + step > now);
    const cur = cursor ?? Math.max(0, nowIdx);
    if (e.key === 'ArrowRight') cursor = Math.min(points.length - 1, cur + 1);
    else if (e.key === 'ArrowLeft') cursor = Math.max(0, cur - 1);
    else if (e.key === 'Home') cursor = 0;
    else if (e.key === 'End') cursor = points.length - 1;
    else if (e.key === 'Escape') cursor = null;
    else return;
    e.preventDefault();
  }

  const summary = $derived.by(() => {
    if (!points.length) return 'No data';
    const lo = points.reduce((a, b) => (b.g < a.g ? b : a));
    const hi = points.reduce((a, b) => (b.g > a.g ? b : a));
    return `${label}. Lowest ${Math.round(lo.g)} g/kWh at ${fullFmt.format(lo.t)}; highest ${Math.round(hi.g)} g/kWh at ${fullFmt.format(hi.t)}. Use the left and right arrow keys to read values.`;
  });
</script>

<div class="chart chart--{tone}" bind:clientWidth={width}>
  <!-- Focusable on purpose: arrow keys move the read-out cursor across the series. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <svg
    viewBox="0 0 {width} {height}"
    {height}
    role="img"
    aria-label={summary}
    tabindex="0"
    onpointermove={onMove}
    onpointerdown={onMove}
    onpointerleave={() => (cursor = null)}
    onkeydown={onKey}
    onblur={() => (cursor = null)}
  >
    {#if !compact}
      {#each yTicks as v (v)}
        <line class="grid" x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} />
        <text class="axis" x={pad.l - 8} y={y(v)} dy="0.32em" text-anchor="end">{Math.round(v)}</text>
      {/each}
      <text class="axis axis--unit" x={pad.l - 8} y={pad.t - 4} text-anchor="end">g/kWh</text>
    {/if}

    {#if highlight}
      <rect class="window" x={x(highlight.start)} y={pad.t} width={Math.max(2, x(highlight.end) - x(highlight.start))} height={height - pad.t - pad.b} />
      <line class="window-rule" x1={x(highlight.start)} x2={x(highlight.end)} y1={pad.t} y2={pad.t} />
      <text class="window-label" x={x(highlight.start) + 4} y={pad.t + 13}>cleanest</text>
    {/if}

    <path class="area" d={areaPath} />
    <path class="line line--forecast" d={pathFor(forecast)} />
    <path class="line line--actual" d={pathFor(actual)} />

    {#if now >= t0 && now <= t1}
      <line class="now" x1={x(now)} x2={x(now)} y1={pad.t - 4} y2={height - pad.b} />
      <text class="now-label" x={x(now) + 5} y={pad.t + 8}>now</text>
    {/if}

    {#each xTicks as t (t)}
      <text class="axis" x={x(t)} y={height - pad.b + 16} text-anchor="middle">
        {new Date(t).getHours() === 0 ? dayFmt.format(t) : narrow ? String(new Date(t).getHours()).padStart(2, '0') : hourFmt.format(t).replace(/:00$/, '')}
      </text>
    {/each}

    {#if hovered}
      <line class="cross" x1={x(hovered.t + step / 2)} x2={x(hovered.t + step / 2)} y1={pad.t} y2={height - pad.b} />
      <circle class="dot" cx={x(hovered.t + step / 2)} cy={y(hovered.g)} r="4.5" />
    {/if}
  </svg>

  {#if hovered}
    {@const left = Math.min(Math.max(x(hovered.t + step / 2), 70), width - 70)}
    <div class="tip" style="left:{left}px" role="status">
      <strong class="num">{Math.round(hovered.g)} g/kWh</strong>
      <span>{fullFmt.format(hovered.t)} · {hovered.kind === 'actual' ? 'measured' : 'forecast'}</span>
    </div>
  {/if}
</div>

<style>
  .chart {
    position: relative;
    width: 100%;
    --c-line: var(--cobalt-ink);
    --c-area: rgba(35, 52, 144, 0.07);
    --c-axis: var(--ink-3);
    --c-grid: var(--rule);
    --c-window: rgba(230, 207, 46, 0.35);
    --c-now: var(--vermilion);
  }
  .chart--cobalt {
    --c-line: #ffffff;
    --c-area: rgba(255, 255, 255, 0.12);
    --c-axis: var(--on-cobalt-2);
    --c-grid: var(--on-cobalt-rule);
    --c-window: rgba(230, 207, 46, 0.42);
    --c-now: var(--citrine);
  }
  svg {
    display: block;
    width: 100%;
    overflow: visible;
    touch-action: pan-y;
    cursor: crosshair;
  }
  svg:focus-visible {
    outline-offset: 6px;
  }
  .grid {
    stroke: var(--c-grid);
    stroke-width: 1;
  }
  .axis {
    fill: var(--c-axis);
    font-size: 11px;
    font-family: var(--font-sans);
    font-variant-numeric: tabular-nums;
  }
  .axis--unit {
    font-size: 10px;
  }
  .area {
    fill: var(--c-area);
  }
  .line {
    fill: none;
    stroke: var(--c-line);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .line--forecast {
    opacity: 0.55;
    stroke-dasharray: 5 4;
  }
  .window {
    fill: var(--c-window);
  }
  .window-rule {
    stroke: var(--citrine-deep);
    stroke-width: 2;
  }
  .window-label {
    fill: var(--c-axis);
    font-size: 10.5px;
    font-weight: 650;
  }
  .now {
    stroke: var(--c-now);
    stroke-width: 1.5;
  }
  .now-label {
    fill: var(--c-now);
    font-size: 11px;
    font-weight: 650;
  }
  .cross {
    stroke: var(--c-line);
    stroke-width: 1;
    opacity: 0.4;
  }
  .dot {
    fill: var(--c-line);
    stroke: var(--pristine);
    stroke-width: 2;
  }
  .chart--cobalt .dot {
    stroke: var(--cobalt);
  }
  .tip {
    position: absolute;
    top: -0.5rem;
    transform: translate(-50%, -100%);
    display: grid;
    gap: 0.05rem;
    padding: 0.45rem 0.65rem;
    background: var(--ink);
    color: var(--pristine);
    border-radius: 4px;
    font-size: 0.75rem;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: var(--shadow-card);
  }
  .tip strong {
    font-size: 0.9rem;
  }
</style>
