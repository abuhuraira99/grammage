<script lang="ts">
  import { COEFFICIENTS, PUE_PRESETS, TEADS_CURVE } from '../lib/engine/coefficients';
  import { GRID_SOURCES } from '../lib/engine/grid';

  const origin = location.origin;
  const toc = [
    ['equation', 'The equation'],
    ['energy', 'Energy, E'],
    ['grid', 'Grid intensity, I'],
    ['embodied', 'Embodied carbon, M'],
    ['unit', 'Functional unit and boundary'],
    ['scopes', 'GHG Protocol scopes'],
    ['levers', 'Reduction levers'],
    ['claims', 'Claims'],
    ['principles', 'Principles behind each page'],
    ['limits', 'Limits'],
    ['api', 'API and badges'],
    ['sources', 'Sources and licences'],
  ];
  const example = `{
  "v": 1,
  "name": "Checkout API",
  "date": "2026-12-06",
  "periodHours": 730,
  "unit": { "name": "request", "count": 40000000 },
  "components": [{
    "id": "api", "kind": "compute", "name": "API servers",
    "included": true, "grid": "aws:eu-west-2", "hosting": "public-cloud",
    "method": "calculated", "count": 6, "hours": 730, "tdpW": 51,
    "utilization": 0.3, "memoryGb": 16, "pue": 1.15,
    "embodiedKg": 1500, "lifespanYears": 4, "hostShare": 0.125
  }]
}`;
</script>

<div class="method wrap">
  <header class="head">
    <h1>How a label is calculated.</h1>
    <p class="lede">
      Grammage implements the Green Software Foundation’s Software Carbon Intensity specification, published as ISO/IEC 21031:2024.
      Every coefficient below is cited, and the ones that are only sensible defaults are marked as estimates on the label itself.
    </p>
  </header>

  <div class="layout">
    <nav class="toc" aria-label="On this page">
      <ol>
        {#each toc as [id, text] (id)}<li><a href="#{id}">{text}</a></li>{/each}
      </ol>
    </nav>

    <article class="prose">
      <section id="equation">
        <h2>The equation</h2>
        <p class="formula mono">SCI = ((E × I) + M) per R</p>
        <p>
          <strong>E</strong> is the energy the software uses, <strong>I</strong> the carbon intensity of that electricity,
          <strong>M</strong> the share of hardware manufacturing emissions the software uses up, and <strong>R</strong> the
          functional unit. The result is a rate, grams per request or per user, rather than a total. Rates stay comparable as a
          product grows and they work for open-source software, where nobody knows the total deployment.
        </p>
        <p>
          The score only falls when emissions are eliminated: less energy, less hardware, or cleaner electricity. Buying offsets,
          renewable energy certificates or power purchase agreements cannot change it. Those belong to climate claims, which Grammage
          checks separately.
        </p>
      </section>

      <section id="energy">
        <h2>Energy, E</h2>
        <p>Each component is either measured or calculated, and the label says which.</p>
        <ul>
          <li><strong>Measured.</strong> You supply metered IT energy for the month: a power meter, RAPL counters, or your provider’s report.</li>
          <li>
            <strong>Calculated.</strong> Power per instance is the CPU’s TDP share times a load factor, plus memory at
            {COEFFICIENTS.memoryWPerGb.value} W/GB. The load factor follows Teads’ measured curve:
            {TEADS_CURVE.map(([u, f]) => `${u * 100}% → ${f}`).join(', ')}. It is not proportional. An idle server still draws 12% of
            its rated power, which is why consolidation saves energy.
          </li>
          <li><strong>PUE</strong> multiplies IT energy to include cooling and power distribution. 10 kWh at a PUE of 1.5 is 15 kWh from the grid.</li>
          <li><strong>Storage</strong> uses {COEFFICIENTS.ssdWhPerTbHour.value} Wh per TB-hour for SSD and {COEFFICIENTS.hddWhPerTbHour.value} for HDD.</li>
          <li><strong>Network</strong> uses {COEFFICIENTS.networkKwhPerGb.value} kWh per GB by default. Published estimates vary by more than ten times; change it if you have a better figure.</li>
          <li><strong>End-user devices</strong> use device power while the software runs, times hours of use.</li>
        </ul>
      </section>

      <section id="grid">
        <h2>Grid intensity, I</h2>
        <p>
          Grammage uses location-based annual averages, in g CO₂e per kWh. Cloud regions come from Google’s published region data,
          which uses Electricity Maps; AWS and Azure regions take the value of the grid zone they sit in. Countries come from Ember via Our
          World in Data. The SCI prefers marginal intensity where available. If you have a marginal figure, from WattTime for example,
          set the component’s grid to “Custom value”.
        </p>
        <p>
          Live forecasts for Great Britain (NESO) and fifteen European countries (Energy-Charts) feed the Grid page and the time-shift
          lever. They never change a published label, which uses annual values so it stays reproducible.
        </p>
      </section>

      <section id="embodied">
        <h2>Embodied carbon, M</h2>
        <p class="formula mono">M = TE × (TiR / EL) × (RR / TR)</p>
        <p>
          Total embodied emissions (TE) are spread over the hardware’s expected life (EL). The software is charged for the time it
          reserves the hardware (TiR) and the share of the machine it reserves (RR / TR), such as 8 of 64 vCPUs. A 4,000 kg server
          kept for four years costs 1,000 kg a year; kept for five, 800 kg.
        </p>
        <p>
          For customer devices, the share is the hours the software runs divided by the device’s lifetime hours of use. Default
          embodied figures are order-of-magnitude estimates and show an <span class="tag tag--estimate">Estimate</span> tag. Replace
          them with the manufacturer’s product carbon footprint.
        </p>
      </section>

      <section id="unit">
        <h2>Functional unit and boundary</h2>
        <p>
          Choose R to match how the software scales: requests for an API, monthly active users for a SaaS product, minutes for
          streaming. A label can only be compared with another label that uses the same unit.
        </p>
        <p>
          The boundary is everything that significantly supports the software. Excluding a component is allowed, but it stays on the
          label with its reason, because a score can be lowered simply by shrinking the boundary.
        </p>
      </section>

      <section id="scopes">
        <h2>GHG Protocol scopes</h2>
        <table>
          <thead><tr><th scope="col">Where it runs</th><th scope="col">Energy</th><th scope="col">Embodied</th></tr></thead>
          <tbody>
            <tr><th scope="row">Servers you own</th><td>Scope 2</td><td>Scope 3</td></tr>
            <tr><th scope="row">Public cloud</th><td>Scope 3</td><td>Scope 3</td></tr>
            <tr><th scope="row">Customers’ devices</th><td>Scope 3</td><td>Scope 3</td></tr>
          </tbody>
        </table>
        <p>The label page totals scope 2 and scope 3 for inventory reporting. Use the per-unit score to compare products.</p>
      </section>

      <section id="levers">
        <h2>Reduction levers</h2>
        <p>Each lever changes a copy of the label and recalculates it with the same engine. Combined plans are recalculated together because the levers overlap.</p>
        <ul>
          <li><strong>Energy efficiency:</strong> move to a data centre with a lower PUE.</li>
          <li><strong>Hardware efficiency:</strong> consolidate onto fewer, busier machines (default target 60% utilisation, leaving headroom for peaks) and keep owned hardware or supported devices in service longer.</li>
          <li><strong>Carbon awareness:</strong> move to the provider’s cleanest region, shift flexible work to cleaner hours (needs a live forecast), or add an eco mode that does less while the grid is dirty.</li>
        </ul>
      </section>

      <section id="claims">
        <h2>Claims</h2>
        <ul>
          <li><strong>Carbon neutral (PAS 2060):</strong> measured scope 1 and 2 emissions matched by retired credits. No reductions required.</li>
          <li><strong>Net zero (SBTi):</strong> all three scopes, about 90% of emissions eliminated by 2050 at the latest, residual neutralised by durable removals only.</li>
          <li><strong>100% renewable, matched:</strong> one certificate retired per MWh used. <strong>Powered by:</strong> only with a direct, dedicated supply.</li>
          <li><strong>24/7 carbon-free:</strong> the hourly carbon-free share, Σ min(demand, clean) ÷ Σ demand, reaches 100%.</li>
          <li>Under Directive (EU) 2024/825, product claims of neutral or reduced impact based on offsetting are banned in the EU from 27 September 2026.</li>
        </ul>
      </section>

      <section id="principles">
        <h2>Principles behind each page</h2>
        <table>
          <thead><tr><th scope="col">Green software principle</th><th scope="col">Where it lives in Grammage</th></tr></thead>
          <tbody>
            <tr><th scope="row">Carbon efficiency</th><td>The label itself: carbon per unit of work, CO₂e throughout.</td></tr>
            <tr><th scope="row">Energy efficiency</th><td>PUE, the non-proportional power curve and static draw in E; the consolidation and data-centre levers.</td></tr>
            <tr><th scope="row">Carbon awareness</th><td>The Grid page: live forecasts, the window finder, region ranking; the region, time-shift and eco-mode levers.</td></tr>
            <tr><th scope="row">Hardware efficiency</th><td>Embodied carbon M with amortisation and host share; the lifespan lever.</td></tr>
            <tr><th scope="row">Measurement</th><td>The SCI equation, measured versus calculated energy, boundary disclosure, GHG scopes, and the Compare page for totals versus intensity.</td></tr>
            <tr><th scope="row">Climate commitments</th><td>The Claims page: neutral, net zero, matched or powered renewables, 24/7 hourly matching.</td></tr>
          </tbody>
        </table>
      </section>

      <section id="limits">
        <h2>Limits</h2>
        <ul>
          <li>Annual averages hide daily and seasonal swings. Measured, marginal values are better when you have them.</li>
          <li>Embodied defaults are estimates. They are flagged and should be replaced.</li>
          <li>Network energy estimates are contested. The default is at the low end of published values.</li>
          <li>A label is as honest as its inputs. The working on the back lets readers see exactly what was assumed.</li>
        </ul>
      </section>

      <section id="api">
        <h2>API and badges</h2>
        <p>The API is free, keyless and CORS-enabled. Labels are not stored; the token is the label.</p>
        <table>
          <thead><tr><th scope="col">Endpoint</th><th scope="col">Returns</th></tr></thead>
          <tbody>
            <tr><th scope="row"><code>POST /api/sci</code></th><td>Score, breakdown, validation issues, token, label and badge links for a JSON label.</td></tr>
            <tr><th scope="row"><code>GET /api/sci?l=TOKEN</code></th><td>The same for an existing token.</td></tr>
            <tr><th scope="row"><code>GET /b/TOKEN.svg</code></th><td>The README badge.</td></tr>
            <tr><th scope="row"><code>GET /api/grid?zone=gb</code></th><td>48 hours of live intensity, normalised. Zones: gb, gb-1 to gb-14, de, fr, es, it, nl, be, at, ch, pl, cz, dk, se, no, fi, pt.</td></tr>
            <tr><th scope="row"><code>GET /api/zones</code></th><td>The annual-average catalogue with sources.</td></tr>
          </tbody>
        </table>
        <p>Post a label from CI and fail the build when the score rises:</p>
        <pre><code>curl -s -X POST {origin}/api/sci \
  -H "content-type: application/json" \
  -d @label.json | jq '.sci.value'</code></pre>
        <p>A minimal label:</p>
        <pre><code>{example}</code></pre>
      </section>

      <section id="sources">
        <h2>Sources and licences</h2>
        <table>
          <thead><tr><th scope="col">Data</th><th scope="col">Source</th><th scope="col">Licence</th></tr></thead>
          <tbody>
            <tr><th scope="row">Country grid intensity</th><td><a href={GRID_SOURCES.countries.url} rel="external noopener" target="_blank">{GRID_SOURCES.countries.name}</a></td><td>{GRID_SOURCES.countries.license}</td></tr>
            <tr><th scope="row">Cloud region intensity</th><td><a href={GRID_SOURCES.gcp.url} rel="external noopener" target="_blank">{GRID_SOURCES.gcp.name}</a></td><td>{GRID_SOURCES.gcp.license}</td></tr>
            <tr><th scope="row">Live, Great Britain</th><td><a href="https://carbonintensity.org.uk/" rel="external noopener" target="_blank">NESO Carbon Intensity API</a></td><td>CC BY 4.0</td></tr>
            <tr><th scope="row">Live, Europe</th><td><a href="https://www.energy-charts.info/" rel="external noopener" target="_blank">Fraunhofer ISE Energy-Charts</a></td><td>CC BY 4.0</td></tr>
            {#each Object.entries(COEFFICIENTS) as [k, c] (k)}
              <tr><th scope="row">{c.value} {c.unit}</th><td>{c.source}</td><td>{'illustrative' in c && c.illustrative ? 'Estimate' : 'Published'}</td></tr>
            {/each}
            {#each PUE_PRESETS as p (p.id)}
              <tr><th scope="row">PUE {p.value}, {p.label}</th><td>{p.source}</td><td>Reported</td></tr>
            {/each}
          </tbody>
        </table>
      </section>
    </article>
  </div>
</div>

<style>
  .method {
    padding-block: var(--s-7) var(--s-8);
  }
  .head {
    display: grid;
    gap: var(--s-3);
    margin-bottom: var(--s-7);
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
  .layout {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr);
    gap: clamp(2rem, 5vw, 4.5rem);
    align-items: start;
  }
  .toc {
    position: sticky;
    top: var(--s-5);
  }
  .toc ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.1rem;
    border-left: 1px solid var(--rule-strong);
  }
  .toc a {
    display: block;
    padding: 0.3rem 0 0.3rem 0.9rem;
    font-size: var(--fs-small);
    color: var(--ink-2);
    text-decoration: none;
  }
  .toc a:hover {
    color: var(--ink);
  }
  .prose {
    max-width: 72ch;
    display: grid;
    gap: var(--s-7);
  }
  .prose section {
    display: grid;
    gap: var(--s-4);
    scroll-margin-top: var(--s-5);
  }
  .prose h2 {
    font-size: var(--fs-h2);
  }
  .prose p,
  .prose li {
    color: var(--ink-2);
  }
  .prose strong {
    color: var(--ink);
  }
  .prose ul {
    margin: 0;
    padding-left: 1.2rem;
    display: grid;
    gap: var(--s-2);
  }
  .formula {
    font-size: 1.05rem !important;
    color: var(--ink) !important;
    padding: var(--s-4);
    background: var(--pristine);
    border: 1px solid var(--rule);
    border-radius: 4px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--fs-small);
  }
  th,
  td {
    text-align: left;
    vertical-align: top;
    padding: 0.55rem 0.6rem 0.55rem 0;
    border-bottom: 1px solid var(--rule);
  }
  thead th {
    font-size: var(--fs-micro);
    color: var(--ink-3);
    font-weight: 650;
  }
  tbody th {
    font-weight: 600;
    min-width: 9rem;
  }
  td {
    color: var(--ink-2);
  }
  pre {
    margin: 0;
    padding: var(--s-4);
    background: var(--ink);
    color: var(--pristine);
    border-radius: 4px;
    overflow-x: auto;
    font-size: 0.8rem;
    line-height: 1.6;
  }
  @media (max-width: 56rem) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
    .toc {
      position: static;
    }
  }
</style>
