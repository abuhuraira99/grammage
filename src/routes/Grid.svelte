<script lang="ts">
  import ForecastChart from '../lib/components/ForecastChart.svelte';
  import RegionBars from '../lib/components/RegionBars.svelte';
  import Icon from '../lib/components/Icon.svelte';
  import { LIVE_ZONES, fetchLive, currentPoint } from '../lib/live';
  import { band, bestWindow, windowStartingAt, type LiveSeries } from '../lib/engine/forecast';
  import { COUNTRY_ZONES, zonesFor, GRID_SOURCES, type Provider } from '../lib/engine/grid';

  let zoneId = $state(new URLSearchParams(location.search).get('zone') ?? 'gb');
  let series = $state<LiveSeries | null>(null);
  let error = $state('');
  let loading = $state(false);
  let retry = $state(0);

  $effect(() => {
    const z = zoneId;
    void retry;
    loading = true;
    error = '';
    let alive = true;
    fetchLive(z)
      .then((s) => {
        if (!alive) return;
        series = s;
        loading = false;
      })
      .catch((e: Error) => {
        if (!alive) return;
        series = null;
        error = e.message;
        loading = false;
      });
    const u = new URL(location.href);
    u.searchParams.set('zone', z);
    history.replaceState(null, '', u);
    return () => {
      alive = false;
    };
  });

  // Window finder
  let jobHours = $state(3);
  let withinHours = $state(24);
  let now = $state(Date.now());
  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(t);
  });

  let nowPoint = $derived(series ? currentPoint(series, now) : null);
  let best = $derived(series ? bestWindow(series.points, jobHours, now, now + withinHours * 3_600_000) : null);
  let runNow = $derived(series ? windowStartingAt(series.points, jobHours, now) : null);
  let saving = $derived(best && runNow && runNow.mean > 0 ? 1 - best.mean / runNow.mean : 0);
  let forecastEnd = $derived(series ? series.points[series.points.length - 1].t : 0);

  const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' });
  const fmtShort = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // Region league
  type Tab = Provider | 'countries';
  let tab = $state<Tab>('aws');
  let query = $state('');
  let countryList = $derived(
    COUNTRY_ZONES.filter((z) => !query.trim() || z.label.toLowerCase().includes(query.trim().toLowerCase())),
  );
  let shown = $derived(tab === 'countries' ? countryList : zonesFor(tab));
  const TABS: { id: Tab; text: string }[] = [
    { id: 'aws', text: 'AWS' },
    { id: 'azure', text: 'Azure' },
    { id: 'gcp', text: 'Google Cloud' },
    { id: 'countries', text: 'Countries' },
  ];
</script>

<div class="grid-page">
  <header class="wrap head">
    <h1>The grid, hour by hour.</h1>
    <p class="lede">
      A kilowatt-hour’s carbon depends on where and when you draw it. Shift flexible work to cleaner hours, or move it to a cleaner
      region, and the same job emits less.
    </p>
  </header>

  <section class="wrap" aria-labelledby="live-title">
    <div class="sheet live">
      <div class="live__top">
        <div>
          <h2 id="live-title">Live intensity</h2>
          <label class="field zone">
            <span class="field__label">Grid</span>
            <select class="control" bind:value={zoneId}>
              <optgroup label="Great Britain (NESO)">
                {#each LIVE_ZONES.filter((z) => z.source === 'neso') as z (z.id)}<option value={z.id}>{z.name}</option>{/each}
              </optgroup>
              <optgroup label="Europe (Energy-Charts)">
                {#each LIVE_ZONES.filter((z) => z.source === 'energy-charts') as z (z.id)}<option value={z.id}>{z.name}</option>{/each}
              </optgroup>
            </select>
          </label>
        </div>
        {#if nowPoint && series}
          <div class="nowval" aria-live="polite">
            <p class="nowval__num num">{Math.round(nowPoint.g)}<span>g/kWh</span></p>
            <p class="nowval__band">{series.name} is <strong>{band(nowPoint.g).name}</strong> right now</p>
          </div>
        {/if}
      </div>

      {#if loading && !series}
        <div class="placeholder" aria-busy="true"><span class="visually-hidden">Loading forecast</span></div>
      {:else if error}
        <div class="fail" role="alert">
          <Icon name="alert" size={18} />
          <div>
            <p><strong>No live data for this grid right now.</strong> {error}</p>
            <p>Annual averages below and in the studio do not depend on this feed.</p>
            <button class="btn btn--small btn--ghost" type="button" onclick={() => retry++}>Try again</button>
          </div>
        </div>
      {:else if series}
        <ForecastChart points={series.points} stepMinutes={series.step} highlight={best} height={280} label="{series.name} grid intensity" />
        <p class="src">
          Times in your time zone ({tz}). Solid line measured, dashed line forecast. Source: <a href={series.source.url} rel="external noopener" target="_blank">{series.source.name}</a>, {series.source.license}.
          {#if series.stale}<span class="tag tag--estimate">Cached copy</span>{/if}
        </p>
      {/if}
    </div>
  </section>

  {#if series}
    <section class="wrap" aria-labelledby="shift-title">
      <div class="shift">
        <div class="shift__form sheet">
          <h2 id="shift-title">When should the job run?</h2>
          <label class="field">
            <span class="field__label">Job length <strong class="num">{jobHours} h</strong></span>
            <input type="range" min="0.5" max="12" step="0.5" bind:value={jobHours} />
          </label>
          <label class="field">
            <span class="field__label">Must finish within</span>
            <select class="control" bind:value={withinHours}>
              <option value={6}>6 hours</option>
              <option value={12}>12 hours</option>
              <option value={24}>24 hours</option>
              <option value={36}>36 hours</option>
              <option value={48}>48 hours</option>
            </select>
          </label>
        </div>
        <div class="shift__answer stock stock--cobalt" aria-live="polite">
          {#if best && runNow}
            <p class="ans__lead">Start</p>
            <p class="ans__time">{fmt.format(best.start)}</p>
            <p class="ans__detail">
              Finishes {fmtShort.format(best.end)} at an average <strong class="num">{Math.round(best.mean)} g/kWh</strong>, against
              <strong class="num">{Math.round(runNow.mean)} g/kWh</strong> if it starts now.
              {#if saving > 0.005}That is <strong class="num">{Math.round(saving * 100)}% less carbon</strong> for the same work.{:else}Starting now is already the cleanest choice.{/if}
            </p>
          {:else}
            <p class="ans__detail">The forecast ends {fmt.format(forecastEnd)}, which is too soon for a {jobHours}-hour job within that deadline. Shorten the job or widen the window.</p>
          {/if}
        </div>
      </div>
    </section>
  {/if}

  <section class="wrap regions" aria-labelledby="regions-title">
    <div class="sheet panel">
      <div class="regions__head">
        <div>
          <h2 id="regions-title">Where should it run?</h2>
          <p class="hint">Annual average grid intensity, g CO₂e per kWh. Lower is cleaner. Check latency and data-residency rules before moving.</p>
        </div>
        <div class="tabs" role="tablist" aria-label="Region list">
          {#each TABS as t (t.id)}
            <button role="tab" aria-selected={tab === t.id} onclick={() => (tab = t.id)}>{t.text}</button>
          {/each}
        </div>
      </div>
      {#if tab === 'countries'}
        <label class="field search">
          <span class="field__label">Find a country</span>
          <input class="control" type="search" bind:value={query} placeholder="e.g. Pakistan" />
        </label>
      {/if}
      <div role="tabpanel">
        {#if shown.length}
          <RegionBars zones={shown} />
        {:else}
          <p class="hint">No country matches “{query}”.</p>
        {/if}
      </div>
      <p class="src">
        Cloud regions: {GRID_SOURCES.gcp.name}, {GRID_SOURCES.gcp.license}; AWS and Azure regions use the value of the same grid zone.
        Countries: {GRID_SOURCES.countries.name}, {GRID_SOURCES.countries.license}.
      </p>
    </div>
  </section>

  <section class="wrap explain" aria-labelledby="explain-title">
    <h2 id="explain-title" class="visually-hidden">How grid intensity works</h2>
    <div class="explain__grid">
      <article>
        <h3>Average and marginal</h3>
        <p>
          Average intensity is the mix on the grid now. Marginal intensity is the plant that answers extra demand, usually a
          dispatchable fossil plant. When wind is being curtailed, the marginal intensity of extra demand can be close to zero.
          Grammage uses location-based averages by default; paste a marginal value into a component as a custom grid when you have one.
        </p>
      </article>
      <article>
        <h3>Demand shifting</h3>
        <p>
          Moving work in time (temporal shifting) or place (spatial shifting) to where the grid is cleaner. Batch jobs, model training,
          backups and CI builds are the usual candidates. The finder above does the temporal version on a real forecast.
        </p>
      </article>
      <article>
        <h3>Demand shaping</h3>
        <p>
          Doing less when the grid is dirty rather than doing it later: lower video bitrate, deferred sync, lighter pages. It is the eco
          mode lever in the studio’s reduction plan.
        </p>
      </article>
    </div>
  </section>
</div>

<style>
  .grid-page {
    display: grid;
    gap: var(--s-6);
    padding-bottom: var(--s-8);
  }
  .head {
    padding-top: var(--s-7);
    display: grid;
    gap: var(--s-3);
  }
  h1 {
    font-size: var(--fs-h1);
    font-weight: 820;
    font-stretch: 114%;
    letter-spacing: -0.035em;
  }
  .lede {
    color: var(--ink-2);
  }
  h2 {
    font-size: 1.25rem;
    font-weight: 750;
  }
  .live {
    padding: clamp(1.1rem, 2.5vw, 1.75rem);
    display: grid;
    gap: var(--s-5);
  }
  .live__top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--s-5);
  }
  .zone {
    margin-top: var(--s-3);
    min-width: 16rem;
  }
  .nowval {
    text-align: right;
  }
  .nowval__num {
    font-size: clamp(2.6rem, 2rem + 2.5vw, 4rem);
    font-weight: 860;
    font-stretch: 120%;
    letter-spacing: -0.04em;
    line-height: 1;
  }
  .nowval__num span {
    font-size: 0.32em;
    font-weight: 650;
    letter-spacing: 0;
    margin-left: 0.3em;
    color: var(--ink-2);
  }
  .nowval__band {
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .placeholder {
    height: 280px;
    border-radius: 4px;
    background: repeating-linear-gradient(90deg, transparent 0 47px, var(--rule) 47px 48px);
  }
  .fail {
    display: flex;
    gap: var(--s-3);
    padding: var(--s-4);
    border-radius: 4px;
    background: rgba(230, 207, 46, 0.25);
  }
  .fail div {
    display: grid;
    gap: var(--s-2);
    justify-items: start;
    font-size: var(--fs-small);
  }
  .src {
    font-size: var(--fs-micro);
    color: var(--ink-3);
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    align-items: center;
  }
  .shift {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: var(--s-4);
  }
  .shift__form {
    padding: clamp(1.1rem, 2.5vw, 1.75rem);
    display: grid;
    gap: var(--s-4);
    align-content: start;
  }
  .shift__answer {
    padding: clamp(1.25rem, 3vw, 2rem);
    border-radius: var(--radius-card);
    display: grid;
    align-content: center;
    gap: var(--s-2);
  }
  .ans__lead {
    font-size: var(--fs-small);
    color: var(--on-cobalt-2);
    font-weight: 600;
  }
  .ans__time {
    font-size: clamp(1.8rem, 1.3rem + 2vw, 2.8rem);
    font-weight: 820;
    font-stretch: 112%;
    letter-spacing: -0.03em;
    line-height: 1.05;
  }
  .ans__detail {
    color: var(--on-cobalt-2);
    max-width: 52ch;
  }
  .ans__detail strong {
    color: #fff;
  }
  .panel {
    padding: clamp(1.1rem, 2.5vw, 1.75rem);
    display: grid;
    gap: var(--s-4);
  }
  .regions__head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--s-4);
    align-items: flex-end;
  }
  .hint {
    font-size: var(--fs-small);
    color: var(--ink-2);
    margin-top: var(--s-2);
    max-width: 60ch;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 3px;
    border-radius: 6px;
    background: var(--desk);
  }
  .tabs button {
    border: 0;
    background: transparent;
    padding: 0.4rem 0.8rem;
    border-radius: 4px;
    font-size: var(--fs-small);
    font-weight: 600;
    color: var(--ink-2);
  }
  .tabs button[aria-selected='true'] {
    background: #fff;
    color: var(--ink);
    box-shadow: var(--shadow-sheet);
  }
  .search {
    max-width: 22rem;
  }
  .explain__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: var(--s-6);
    padding-top: var(--s-4);
    border-top: 1px solid var(--rule-strong);
  }
  .explain h3 {
    font-size: 1.05rem;
    margin-bottom: var(--s-2);
  }
  .explain p {
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  @media (max-width: 52rem) {
    .shift {
      grid-template-columns: minmax(0, 1fr);
    }
    .nowval {
      text-align: left;
    }
  }
</style>
