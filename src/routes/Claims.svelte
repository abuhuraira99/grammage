<script lang="ts">
  import { checkClaims, EXAMPLE_CLAIMS, hourlyCfe, volumetricMatch, type ClaimsInput } from '../lib/engine/claims';
  import HourlyMatch from '../lib/components/HourlyMatch.svelte';
  import Icon from '../lib/components/Icon.svelte';

  // Text-backed form state, so an empty box means "not measured" rather than zero.
  type Form = Record<keyof Omit<ClaimsInput, 'hourly' | 'euConsumerProduct'>, string>;
  const toForm = (i: ClaimsInput): Form => ({
    scope1: i.scope1?.toString() ?? '',
    scope2: i.scope2?.toString() ?? '',
    scope3: i.scope3?.toString() ?? '',
    baseYearTotal: i.baseYearTotal?.toString() ?? '',
    baseYear: i.baseYear?.toString() ?? '',
    netZeroYear: i.netZeroYear?.toString() ?? '',
    plannedAbatement: i.plannedAbatement === null ? '' : String(Math.round(i.plannedAbatement * 100)),
    avoidanceCredits: String(i.avoidanceCredits),
    shortRemovals: String(i.shortRemovals),
    durableRemovals: String(i.durableRemovals),
    electricityMwh: i.electricityMwh?.toString() ?? '',
    recsMwh: String(i.recsMwh),
    ppaShare: String(Math.round(i.ppaShare * 100)),
    directRenewableMwh: String(i.directRenewableMwh),
  });

  let f = $state<Form>(toForm(EXAMPLE_CLAIMS));
  let eu = $state(EXAMPLE_CLAIMS.euConsumerProduct);
  let demandText = $state(EXAMPLE_CLAIMS.hourly!.demand.join(', '));
  let cleanText = $state(EXAMPLE_CLAIMS.hourly!.clean.join(', '));
  let isExample = $state(true);

  const nn = (s: string): number | null => {
    const t = s.trim();
    if (!t) return null;
    const n = Number(t.replace(/,/g, ''));
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const z = (s: string) => nn(s) ?? 0;
  const series = (s: string) =>
    s
      .split(/[\s,;]+/)
      .map((x) => Number(x))
      .filter((x) => Number.isFinite(x))
      .slice(0, 24);

  let demand = $derived(series(demandText));
  let clean = $derived(series(cleanText));
  let hourlyOk = $derived(demand.length === 24 && clean.length === 24);

  let input = $derived<ClaimsInput>({
    scope1: nn(f.scope1),
    scope2: nn(f.scope2),
    scope3: nn(f.scope3),
    baseYearTotal: nn(f.baseYearTotal),
    baseYear: nn(f.baseYear),
    netZeroYear: nn(f.netZeroYear),
    plannedAbatement: nn(f.plannedAbatement) === null ? null : Math.min(1, z(f.plannedAbatement) / 100),
    avoidanceCredits: z(f.avoidanceCredits),
    shortRemovals: z(f.shortRemovals),
    durableRemovals: z(f.durableRemovals),
    electricityMwh: nn(f.electricityMwh),
    recsMwh: z(f.recsMwh),
    ppaShare: Math.min(1, z(f.ppaShare) / 100),
    directRenewableMwh: z(f.directRenewableMwh),
    hourly: hourlyOk ? { demand, clean } : null,
    euConsumerProduct: eu,
  });

  let results = $derived(checkClaims(input));
  const WORD = { supported: 'Supported', conditional: 'With conditions', 'not-supported': 'Not supported', unknown: 'Not enough data' } as const;

  function clearAll() {
    for (const k of Object.keys(f) as (keyof Form)[]) f[k] = '';
    f.avoidanceCredits = '0';
    f.shortRemovals = '0';
    f.durableRemovals = '0';
    f.recsMwh = '0';
    f.ppaShare = '0';
    f.directRenewableMwh = '0';
    demandText = '';
    cleanText = '';
    eu = false;
    isExample = false;
  }

  const fields: { key: keyof Form; label: string; hint?: string; group: string }[] = [
    { key: 'scope1', label: 'Scope 1, t CO₂e', hint: 'Direct: fuel, vehicles. Empty = not measured', group: 'Emissions this year' },
    { key: 'scope2', label: 'Scope 2, t CO₂e', hint: 'Purchased electricity and heat', group: 'Emissions this year' },
    { key: 'scope3', label: 'Scope 3, t CO₂e', hint: 'Value chain, including cloud and customer devices', group: 'Emissions this year' },
    { key: 'baseYear', label: 'Base year', group: 'Targets' },
    { key: 'baseYearTotal', label: 'Base-year total, t CO₂e', hint: 'Same scopes as above', group: 'Targets' },
    { key: 'netZeroYear', label: 'Net-zero year', group: 'Targets' },
    { key: 'plannedAbatement', label: 'Planned cut by then, %', hint: 'Of base-year emissions', group: 'Targets' },
    { key: 'avoidanceCredits', label: 'Avoidance credits, t', hint: 'Compensation: avoided emissions elsewhere', group: 'Credits retired' },
    { key: 'shortRemovals', label: 'Short-lived removals, t', hint: 'e.g. forestry, under 100 years', group: 'Credits retired' },
    { key: 'durableRemovals', label: 'Durable removals, t', hint: 'e.g. direct air capture with storage, 1,000+ years', group: 'Credits retired' },
    { key: 'electricityMwh', label: 'Electricity used, MWh/yr', group: 'Electricity' },
    { key: 'recsMwh', label: 'RECs retired, MWh', hint: '1 REC = 1 MWh', group: 'Electricity' },
    { key: 'ppaShare', label: 'Share via new-build PPAs, %', hint: 'Additionality', group: 'Electricity' },
    { key: 'directRenewableMwh', label: 'Direct renewable supply, MWh', hint: 'On-site or dedicated line', group: 'Electricity' },
  ];
  const groups = [...new Set(fields.map((x) => x.group))];
</script>

<div class="claims">
  <header class="wrap head">
    <h1>Test a climate claim before you make it.</h1>
    <p class="lede">
      Carbon neutral, net zero, 100% renewable and 24/7 carbon-free each mean something specific. Enter your figures and see which
      claims they support, which they do not, and the wording they can carry today. None of these change an SCI score.
    </p>
  </header>

  <div class="wrap layout">
    <form class="sheet form" onsubmit={(e) => e.preventDefault()} oninput={() => (isExample = false)}>
      <div class="form__top">
        {#if isExample}<span class="tag tag--estimate">Example figures</span>{/if}
        <button class="btn btn--small btn--ghost" type="button" onclick={clearAll}>Clear and enter mine</button>
      </div>
      {#each groups as g (g)}
        <fieldset>
          <legend>{g}</legend>
          <div class="fields form-grid">
            {#each fields.filter((x) => x.group === g) as fd (fd.key)}
              <label class="field">
                <span class="field__label">{fd.label}</span>
                <input class="control" inputmode="decimal" bind:value={f[fd.key]} />
                {#if fd.hint}<span class="field__hint">{fd.hint}</span>{/if}
              </label>
            {/each}
          </div>
        </fieldset>
      {/each}
      <fieldset>
        <legend>Hourly profile, one day</legend>
        <p class="field__hint">24 values each, comma separated, same unit. Needed for a 24/7 claim.</p>
        <label class="field">
          <span class="field__label">Demand per hour</span>
          <textarea class="control" rows="2" bind:value={demandText} aria-invalid={demandText.trim() !== '' && demand.length !== 24}></textarea>
        </label>
        <label class="field">
          <span class="field__label">Carbon-free supply per hour</span>
          <textarea class="control" rows="2" bind:value={cleanText} aria-invalid={cleanText.trim() !== '' && clean.length !== 24}></textarea>
        </label>
        {#if (demandText.trim() || cleanText.trim()) && !hourlyOk}
          <p class="bad">Counted {demand.length} demand and {clean.length} supply values. Both need 24.</p>
        {/if}
      </fieldset>
      <label class="check">
        <input type="checkbox" bind:checked={eu} /> The claim appears on a product sold to consumers in the EU
      </label>
    </form>

    <div class="results">
      <ul class="verdicts">
        {#each results as r (r.id)}
          <li class="sheet verdict verdict--{r.verdict}">
            <div class="verdict__head">
              <h2>{r.claim}</h2>
              <span class="pill">{WORD[r.verdict]}</span>
            </div>
            <p class="std">{r.standard}</p>
            <p>{r.because}</p>
            {#if r.gaps.length}
              <ul class="gaps">
                {#each r.gaps as g (g)}<li><Icon name="arrow-right" size={14} /> {g}</li>{/each}
              </ul>
            {/if}
            {#if r.wording}
              <p class="wording"><strong>Wording the numbers support:</strong> “{r.wording}”</p>
            {/if}
          </li>
        {/each}
      </ul>

      {#if hourlyOk}
        <section class="sheet panel" aria-labelledby="hm-title">
          <h2 id="hm-title">Daily matching against hourly matching</h2>
          <p class="hm-sum">
            Over the day, supply covers <strong class="num">{Math.round(volumetricMatch(demand, clean) * 100)}%</strong> of demand.
            Hour by hour, the carbon-free share is <strong class="num">{Math.round(hourlyCfe(demand, clean) * 100)}%</strong>.
          </p>
          <HourlyMatch {demand} {clean} />
        </section>
      {/if}

      <p class="legal">This checker tests figures against published definitions. It is not legal or audit advice.</p>
    </div>
  </div>
</div>

<style>
  .claims {
    padding-bottom: var(--s-8);
  }
  .head {
    padding-block: var(--s-7) var(--s-6);
    display: grid;
    gap: var(--s-3);
  }
  h1 {
    font-size: var(--fs-h1);
    font-weight: 820;
    font-stretch: 114%;
    letter-spacing: -0.035em;
    max-width: 20ch;
  }
  .lede {
    color: var(--ink-2);
  }
  .layout {
    display: grid;
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
    gap: clamp(1.25rem, 3vw, 2.5rem);
    align-items: start;
  }
  .form {
    padding: clamp(1.1rem, 2.5vw, 1.6rem);
    display: grid;
    gap: var(--s-5);
  }
  .form__top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--s-3);
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s-3);
  }
  legend {
    font-weight: 750;
    font-size: 1rem;
    margin-bottom: var(--s-3);
    padding: 0;
  }
  .fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr));
    gap: var(--s-4);
  }
  textarea.control {
    font-family: var(--font-mono);
    font-size: 0.8rem;
    resize: vertical;
  }
  .bad {
    color: var(--vermilion-ink);
    font-size: var(--fs-small);
  }
  .check {
    display: flex;
    gap: 0.5rem;
    align-items: flex-start;
    font-size: var(--fs-small);
  }
  .results {
    display: grid;
    gap: var(--s-4);
  }
  .verdicts {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s-3);
  }
  .verdict {
    padding: var(--s-4) var(--s-5);
    display: grid;
    gap: var(--s-2);
  }
  .verdict--supported {
    --v: var(--cobalt);
  }
  .verdict--conditional {
    --v: var(--citrine-deep);
  }
  .verdict--not-supported {
    --v: var(--vermilion);
  }
  .verdict--unknown {
    --v: var(--mist);
  }
  .verdict__head {
    display: flex;
    justify-content: space-between;
    gap: var(--s-3);
    align-items: baseline;
  }
  .verdict h2 {
    font-size: 1.1rem;
  }
  .pill {
    flex: none;
    padding: 0.15rem 0.5rem;
    border-radius: 2px;
    font-size: 0.7rem;
    font-weight: 700;
    font-stretch: 82%;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #fff;
    background: var(--v);
  }
  .verdict--conditional .pill,
  .verdict--unknown .pill {
    color: var(--ink);
  }
  .std {
    font-size: var(--fs-micro);
    color: var(--ink-3);
  }
  .verdict p {
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .gaps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.2rem;
    font-size: var(--fs-small);
  }
  .gaps li {
    display: flex;
    gap: 0.4rem;
    align-items: flex-start;
  }
  .wording {
    padding: var(--s-3);
    border-radius: 4px;
    background: var(--pristine);
    border: 1px solid var(--rule);
  }
  .panel {
    padding: var(--s-5);
    display: grid;
    gap: var(--s-3);
  }
  .panel h2 {
    font-size: 1.1rem;
  }
  .hm-sum {
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .legal {
    font-size: var(--fs-micro);
    color: var(--ink-3);
  }
  @media (max-width: 60rem) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
