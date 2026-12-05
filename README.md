<div align="center">

<img src="docs/images/hero.png" alt="Grammage landing page: the headline 'Software, weighed by the gram.' on cobalt blue, beside a live carbon label reading 5.12 mg CO2e per request" width="100%" />

# Grammage

**The carbon label for software.** Grammage weighs a software product in grams of CO₂e per request, per user or per minute, using the Green Software Foundation's Software Carbon Intensity specification (ISO/IEC 21031:2024), and prints every input and source on the back of the label.

[![Live](https://img.shields.io/badge/live-grammage.iamabuhuraira7.workers.dev-233490?style=flat-square)](https://grammage.iamabuhuraira7.workers.dev)
[![CI](https://img.shields.io/github/actions/workflow/status/abuhuraira99/grammage/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/abuhuraira99/grammage/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-16181d?style=flat-square)](LICENSE)
![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?style=flat-square&logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?style=flat-square&logo=cloudflare&logoColor=white)
![Tests](https://img.shields.io/badge/tests-46%20unit%20%C2%B7%2090%20e2e-2f7d32?style=flat-square)
![Lighthouse](https://img.shields.io/badge/Lighthouse-100%20a11y%20%C2%B7%20100%20SEO-2f7d32?style=flat-square)
[![Green Software Practitioner](https://img.shields.io/badge/Green%20Software-Practitioner-0f5c4c?style=flat-square)](https://badges.greensoftware.foundation/awards/8a6dc07a-8c02-446e-9627-2a60db68d320)

This website's own label:

[![SCI badge for the Grammage website](https://grammage.iamabuhuraira7.workers.dev/b/pVPBjtMwEP0Vay5c3MrpQln5yIIWtEhUoCVCCCEnniRWYzvY44ZS9d-Rs01bJG5788x4nt-8Nz7ADmTBwSmLIOE-KGtVi2zEKhpC4OBDe1UADlpRvroSq_WiWC3EGjgMGIzX730KEeTrG8EhOUMgDzPwkEF3BkfgUPvkCGQhhDjmyA7eoaMI8vsBjAYJFJSLDQY4E9vk_jnNmap8IlbcCrZ9w9QMbFzdJ40aJIWEHNowoU3vhb38VH54-7P8_BE4dD6ScXmwIVW9qRd175MGDlvjcotDGn3YAofWtKraE0aQYlncctiO3QbDfZVjIYojP3Hu1UB-iBfKX0005EN8wU6lmfYNs8Ylwvg85nWK5C2GhcadqfFC_hyrmswOT668EhwGP2Ios_Qc0FZeG9QPLchVLvamwTgo9w1Vvv8yO236_WOcEdbnWbM21-7cZfWaXgVk5Vy6jNSoPiIH56e9eff7KS_ZVZf2GJnzxCY7YscGDIuAvxJGYugwtHvOlNOMuvkJluKkYIMjs6bvTcTaOx2Zb9jd5jEjsBPCEp6zC3lB0_QVLFLnc8qiiimgnnJPx4exAynOyy0y7qSa4EB6KKdDItObP4qMd1Ns0fqwn3aJw5AQZLEs_rXmv8Zkyl86FRCkOP44_gU.svg)](https://grammage.iamabuhuraira7.workers.dev/label#t=pVPBjtMwEP0Vay5c3MrpQln5yIIWtEhUoCVCCCEnniRWYzvY44ZS9d-Rs01bJG5788x4nt-8Nz7ADmTBwSmLIOE-KGtVi2zEKhpC4OBDe1UADlpRvroSq_WiWC3EGjgMGIzX730KEeTrG8EhOUMgDzPwkEF3BkfgUPvkCGQhhDjmyA7eoaMI8vsBjAYJFJSLDQY4E9vk_jnNmap8IlbcCrZ9w9QMbFzdJ40aJIWEHNowoU3vhb38VH54-7P8_BE4dD6ScXmwIVW9qRd175MGDlvjcotDGn3YAofWtKraE0aQYlncctiO3QbDfZVjIYojP3Hu1UB-iBfKX0005EN8wU6lmfYNs8Ylwvg85nWK5C2GhcadqfFC_hyrmswOT668EhwGP2Ios_Qc0FZeG9QPLchVLvamwTgo9w1Vvv8yO236_WOcEdbnWbM21-7cZfWaXgVk5Vy6jNSoPiIH56e9eff7KS_ZVZf2GJnzxCY7YscGDIuAvxJGYugwtHvOlNOMuvkJluKkYIMjs6bvTcTaOx2Zb9jd5jEjsBPCEp6zC3lB0_QVLFLnc8qiiimgnnJPx4exAynOyy0y7qSa4EB6KKdDItObP4qMd1Ns0fqwn3aJw5AQZLEs_rXmv8Zkyl86FRCkOP44_gU)

[Open the app](https://grammage.iamabuhuraira7.workers.dev) · [Make a label](https://grammage.iamabuhuraira7.workers.dev/studio) · [Method](https://grammage.iamabuhuraira7.workers.dev/method) · [API](#api)

</div>

---

## Contents

- [Why this exists](#why-this-exists)
- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [How a label is calculated](#how-a-label-is-calculated)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [API](#api)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Data sources and licences](#data-sources-and-licences)
- [From course to product](#from-course-to-product)
- [Limits](#limits)
- [Author](#author)

## Why this exists

Software vendors are now asked what their product emits. The question arrives in procurement questionnaires, in customers' Scope 3 reporting under the EU's CSRD, and from their own sustainability teams. Most teams either cannot answer or reply with a yearly total that nobody can compare, because a growing product will always look worse in totals.

The Software Carbon Intensity specification solves the comparison problem with a rate: carbon per unit of work, with the software boundary disclosed. The method is public, but applying it still means a spreadsheet, a YAML pipeline or a consultant. Grammage turns it into an afternoon's work. A team describes what its software runs on, gets a per-unit score with its full working, and shares it as a link, a printable page or a README badge. A reader can open the link and check every number.

## What it does

| Page | What you do there |
|---|---|
| **Label studio** | Describe servers, storage, network and user devices; pick a functional unit; watch the label recalculate as you type. Excluded components stay on the label with their reason. |
| **Reduction plan** | Ranked changes for your label, each recalculated by the same engine: cleaner region, consolidation, efficient data centre, longer hardware life, time shifting with a live forecast, and an eco mode. Combined plans are recalculated together because levers overlap. |
| **Label page** | A shareable, printable label with a stable code (for example `GR-F227-7A4A`), a per-component breakdown, scope 2 and scope 3 totals, and Markdown or HTML for the badge. The label lives in the URL fragment, so nothing is stored. |
| **Grid** | Live 48-hour carbon intensity for Great Britain (national and 14 regions) and 15 European countries, a finder for the cleanest window to run a job, and AWS, Azure and Google Cloud regions ranked by grid intensity. |
| **Claims checker** | Tests carbon neutral (PAS 2060), net zero (SBTi), 100% renewable matched or powered by, and 24/7 carbon-free energy against your figures, with the wording the numbers support. Flags offset-based product claims under EU Directive 2024/825. |
| **Compare** | Puts two labels side by side to show when totals rise while each unit gets cleaner. |
| **API and badge** | Keyless JSON API for CI pipelines, plus an SVG badge per label. |

Things it deliberately does not do: store your data, show an A to G grade (there is no standard for one, and SCI scores only compare within a functional unit), or let offsets lower a score.

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/images/studio.png" alt="Label studio with component editors on the left and the live label on the right" /><br /><sub><b>Label studio.</b> The label recalculates as you type.</sub></td>
<td width="50%"><img src="docs/images/plan.png" alt="Reduction plan listing levers with percentage savings" /><br /><sub><b>Reduction plan.</b> Every saving is a recalculation, not a rule of thumb.</sub></td>
</tr>
<tr>
<td><img src="docs/images/label.png" alt="Published label page with breakdown chart and GHG totals" /><br /><sub><b>Label page.</b> Code, breakdown, scope totals and badge.</sub></td>
<td><img src="docs/images/label-back.png" alt="Back of the label showing the SCI equation filled in per component" /><br /><sub><b>The working.</b> The back of the card prints E, I, M and R for each component.</sub></td>
</tr>
<tr>
<td><img src="docs/images/grid.png" alt="Grid page with a 48 hour intensity forecast and the cleanest window highlighted" /><br /><sub><b>Grid.</b> Live forecast and the cleanest window for a job.</sub></td>
<td><img src="docs/images/claims.png" alt="Claims checker with verdicts for carbon neutral, net zero and renewable claims" /><br /><sub><b>Claims checker.</b> What your numbers let you say.</sub></td>
</tr>
<tr>
<td><img src="docs/images/anatomy.png" alt="Landing section showing the front and back of a label with numbered callouts" /><br /><sub><b>Label anatomy</b> on the landing page.</sub></td>
<td><img src="docs/images/compare.png" alt="Compare page showing total emissions up and carbon per user down" /><br /><sub><b>Compare.</b> Totals against intensity.</sub></td>
</tr>
</table>

<img src="docs/images/mobile.png" alt="Three phone screenshots: the landing page swatch book, the live grid forecast and the claims checker" width="100%" />

## How a label is calculated

```
SCI = ((E × I) + M) per R
```

| Term | Meaning | How Grammage gets it |
|---|---|---|
| **E** | Energy used by the software, kWh | Measured (meter, RAPL, provider report) or calculated: CPU power from the Teads utilisation curve, plus memory, storage and network coefficients, all multiplied by PUE. Devices use power × hours of use. |
| **I** | Grid carbon intensity, gCO₂e/kWh | Location-based annual average for the region or country, or a custom value such as a marginal figure. |
| **M** | Embodied emissions | `TE × (TiR / EL) × (RR / TR)`: total embodied carbon, times the share of the hardware's life and capacity the software reserves. |
| **R** | Functional unit | Whatever the software scales by: request, user, minute streamed, 1,000 tokens. |

The power curve is not proportional. An idle server still draws about 12% of its rated power, so five servers at 20% use far more energy per job than one busy one. That is why consolidation shows up as a lever. Embodied carbon is amortised: a 4,000 kg server kept for four years costs 1,000 kg a year, and kept for five it costs 800 kg.

The full method, every coefficient with its source, and the GHG Protocol scope mapping are on the [Method page](https://grammage.iamabuhuraira7.workers.dev/method) and in [`src/lib/engine`](src/lib/engine).

## Architecture

One Cloudflare Worker serves the whole product. Static assets go out through Cloudflare's asset layer without invoking the Worker; the Worker code only runs for `/api/*` and `/b/*`. The calculation engine is plain TypeScript shared by the browser and the Worker, so a badge rendered at the edge and a label rendered in the browser can never disagree.

```mermaid
flowchart LR
    subgraph Browser
        UI[Svelte 5 app<br/>Studio · Label · Grid · Claims]
        ENG1[SCI engine<br/>src/lib/engine]
        UI --> ENG1
    end

    subgraph Cloudflare["Cloudflare edge"]
        ASSETS[(Static assets<br/>dist/)]
        W[Worker<br/>worker/index.ts]
        ENG2[SCI engine<br/>same modules]
        CACHE[(Edge cache<br/>10 min fresh, 24 h stale)]
        W --> ENG2
        W --> CACHE
    end

    NESO[NESO Carbon Intensity API<br/>Great Britain]
    EC[Fraunhofer Energy-Charts<br/>15 EU countries]

    UI -- "HTML, JS, fonts" --> ASSETS
    UI -- "/api/grid" --> W
    README[GitHub README] -- "/b/TOKEN.svg" --> W
    CI[CI pipeline] -- "POST /api/sci" --> W
    W -- "on cache miss" --> NESO
    W -- "on cache miss" --> EC
```

A label never touches a server. It is serialised, compressed with raw DEFLATE and placed in the URL fragment, which browsers do not send in requests.

```mermaid
sequenceDiagram
    actor Vendor
    participant Studio as Label studio
    participant Codec as codec.ts
    participant Reader as Buyer's browser
    participant Worker

    Vendor->>Studio: Describe servers, storage, devices, unit
    Studio->>Studio: computeSci() on every keystroke
    Vendor->>Studio: Publish label
    Studio->>Codec: JSON → deflate-raw → base64url
    Codec-->>Vendor: /label#t=TOKEN  (code GR-XXXX-XXXX)
    Vendor->>Reader: Shares link in an RFP answer
    Reader->>Codec: Decode and sanitise TOKEN
    Codec-->>Reader: Label inputs
    Reader->>Reader: Recompute SCI, show front and working
    Reader->>Worker: GET /b/TOKEN.svg
    Worker-->>Reader: Badge with the same score
```

Live grid data is fetched on demand, normalised into one shape, and cached so an upstream outage does not become ours:

```mermaid
flowchart TD
    R[GET /api/grid?zone=de] --> C{Cached copy<br/>younger than 10 min?}
    C -- yes --> OK[Return it]
    C -- no --> U[Fetch upstream with a 7 s timeout]
    U -- success --> S[Normalise to LiveSeries<br/>store in edge cache] --> OK
    U -- failure --> ST{Cached copy<br/>younger than 24 h?}
    ST -- yes --> STALE[Return it with stale: true]
    ST -- no --> E[503: the app falls back<br/>to annual averages]
```

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| UI | Svelte 5 (runes), TypeScript strict | Compiles to small bundles: about 60 kB gzipped for the landing page including the whole grid dataset. A carbon tool should be light. |
| Build | Vite 8 | Fast builds and per-route code splitting. Every page except the landing loads on demand. |
| Hosting and API | Cloudflare Workers with static assets | One deployment, always on, about 6 ms Worker start-up, edge caching for live feeds. |
| Fonts | Archivo (variable width and weight), Martian Mono, self-hosted | No third-party requests. Archivo's width axis gives the expanded numerals on the label. |
| Charts | Hand-written SVG | No chart library. Palette checked for colour-vision deficiency with a validator. |
| Tests | Vitest, Playwright | Engine maths against the course's worked examples; end-to-end in Chromium, Firefox, WebKit and two phone profiles. |

## Getting started

Requirements: Node 20 or later (22 recommended).

```bash
git clone https://github.com/abuhuraira99/grammage.git
cd grammage
npm install

npm run dev        # app only, http://localhost:5173 (live grid calls need the Worker)
npm run build      # production build into dist/
npm run preview    # Worker + app together, http://127.0.0.1:8787
```

Deploy to your own Cloudflare account:

```bash
npx wrangler login
npm run deploy     # builds and runs wrangler deploy
```

No environment variables or API keys are needed. Both live feeds are public and keyless.

Regenerate the annual grid data after updating the CSVs in `data/raw`:

```bash
npm run data
```

## API

Free, keyless and CORS-enabled. Nothing is stored; the token is the label.

| Method | Path | Returns |
|---|---|---|
| `POST` | `/api/sci` | Score, breakdown, validation issues, token, label link and badge link for a JSON label |
| `GET` | `/api/sci?l=TOKEN` | The same for an existing token |
| `GET` | `/b/TOKEN.svg` | README badge |
| `GET` | `/api/grid?zone=gb` | 48 hours of live intensity. Zones: `gb`, `gb-1` to `gb-14`, `de`, `fr`, `es`, `it`, `nl`, `be`, `at`, `ch`, `pl`, `cz`, `dk`, `se`, `no`, `fi`, `pt` |
| `GET` | `/api/zones` | Annual-average catalogue with sources |
| `GET` | `/api/health` | Liveness |

Post a label from CI and track the score over time:

```bash
curl -s -X POST https://grammage.iamabuhuraira7.workers.dev/api/sci \
  -H "content-type: application/json" \
  -d @label.json | jq '{code, score: .sci.value, per: .sci.per}'
```

A minimal label:

```json
{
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
}
```

Component kinds are `compute`, `storage`, `network` and `device`. Grid keys look like `aws:us-east-1`, `azure:westeurope`, `gcp:europe-west2`, `country:PAK` or `custom` (with `customIntensity`). Every field is clamped and sanitised server side.

## Testing

```bash
npm run check      # svelte-check (0 errors, 0 warnings) and the Worker's TypeScript
npm test           # 46 unit tests for the engine
npm run test:e2e   # 90 Playwright tests: 18 scenarios × 5 browser profiles
```

The unit tests pin the engine to the course's own worked examples, for instance that 10 kWh at a PUE of 1.5 is 15 kWh, and that a 4,000 kg server over four years is 1,000 kg a year (800 kg over five). They also check that hostile or corrupt tokens decode to `null` instead of throwing, and that the time-shift lever refuses to invent a saving without a live forecast.

The end-to-end suite runs against the real Worker, locally or in production (`BASE_URL=https://… npx playwright test`). It covers publishing and reloading labels, damaged links, the reduction plan, live data with graceful failure, the claims verdicts, the API's error codes, console errors and horizontal overflow on phones.

## Project structure

```
grammage/
├── src/
│   ├── main.ts                   App entry: fonts, global styles, mount
│   ├── App.svelte                Shell: nav, lazy-loaded routes, footer
│   ├── styles/global.css         Paper-stock design tokens, controls, focus and selection styles
│   ├── routes/                   One file per page
│   │   ├── Landing.svelte        Swatch-book hero with a working quick label, label anatomy, levers, offsets
│   │   ├── Studio.svelte         Label builder with draft autosave and the reduction plan
│   │   ├── LabelView.svelte      Shareable label, breakdown, GHG totals, badge snippets, print
│   │   ├── Grid.svelte           Live forecast, window finder, region rankings
│   │   ├── Claims.svelte         Claims checker and hourly matching chart
│   │   ├── Compare.svelte        Totals against intensity
│   │   └── Method.svelte         Formulas, coefficients, sources, API reference
│   └── lib/
│       ├── engine/               Framework-free TypeScript shared with the Worker
│       │   ├── sci.ts            SCI calculation, power curve, amortisation, validation
│       │   ├── grid.ts           Region and country catalogue with provenance
│       │   ├── levers.ts         Reduction levers, each a recalculation
│       │   ├── claims.ts         PAS 2060, SBTi, REC and 24/7 CFE checks
│       │   ├── forecast.ts       Live series types and cleanest-window search
│       │   ├── codec.ts          Label to URL token and back, with sanitising
│       │   ├── coefficients.ts   Every coefficient with its source
│       │   └── format.ts         Units and number formatting
│       ├── components/           SpecimenCard, SwatchFan, charts, editors, nav
│       ├── data/                 Generated grid data and label templates
│       ├── live.ts               Client for /api/grid with timeout and cache
│       ├── links.ts              Share links and clipboard
│       └── router.svelte.ts      Small History API router
├── worker/
│   ├── index.ts                  API routes, badge and SCI endpoints
│   ├── live.ts                   NESO and Energy-Charts adapters, edge cache
│   └── badge.ts                  SVG badge renderer
├── data/raw/                     Source CSVs and SOURCES.md
├── scripts/build-data.mjs        CSV to src/lib/data/grid-annual.json
├── tests/
│   ├── unit/                     Vitest: engine, codec, grid, levers, claims
│   └── e2e/                      Playwright: pages and API
├── public/                       Favicon, manifest, _headers (CSP and caching), robots, sitemap
├── docs/images/                  README screenshots
├── wrangler.jsonc                Worker and assets configuration
└── PRODUCT.md                    Product brief: users, purpose, principles
```

## Data sources and licences

| Data | Source | Licence |
|---|---|---|
| Country grid intensity (232 countries) | [Our World in Data](https://ourworldindata.org/grapher/carbon-intensity-electricity), based on Ember and the Energy Institute | CC BY 4.0 |
| Cloud region intensity (46 GCP regions, mapped to AWS and Azure by grid zone) | [Google Cloud region-carbon-info](https://github.com/GoogleCloudPlatform/region-carbon-info), Electricity Maps data | Apache-2.0 |
| Live, Great Britain | [NESO Carbon Intensity API](https://carbonintensity.org.uk/) | CC BY 4.0 |
| Live, Europe | [Fraunhofer ISE Energy-Charts](https://www.energy-charts.info/) | CC BY 4.0 |
| CPU power curve | Teads Engineering measurements, as used in the GSF Impact Framework | Published |
| Memory, storage, network coefficients | [Cloud Carbon Footprint methodology](https://www.cloudcarbonfootprint.org/docs/methodology) | Published |

Default embodied carbon values are marked as estimates on every label that uses them. See [`data/raw/SOURCES.md`](data/raw/SOURCES.md).

## From course to product

Grammage started as the project for the Green Software Foundation's [Green Software Practitioner](https://badges.greensoftware.foundation/awards/8a6dc07a-8c02-446e-9627-2a60db68d320) course. Each of the course's six areas became part of the product:

| Course section | Where it lives |
|---|---|
| Carbon efficiency | The label itself: CO₂e per unit of work |
| Energy efficiency | PUE, the non-proportional power curve and static draw in E; the consolidation and data-centre levers |
| Carbon awareness | The Grid page: live forecasts, the window finder, region rankings; the region, time-shift and eco-mode levers |
| Hardware efficiency | Embodied carbon M with amortisation and host share; the lifespan lever |
| Measurement | The SCI equation, measured against calculated energy, boundary disclosure, GHG Protocol scopes, Compare |
| Climate commitments | The Claims page: carbon neutral, net zero, matched or powered renewables, 24/7 hourly matching |

## Limits

- Annual averages hide daily and seasonal swings. Measured and marginal values are better when you have them, and the studio accepts them.
- Embodied defaults are estimates. They are tagged on the label and should be replaced with manufacturer figures.
- Published estimates of network energy differ by more than ten times. The default sits at the low end.
- A label is only as honest as its inputs. The printed working is there so readers can see exactly what was assumed.

## Author

Built by **Abu Huraira**, Software Engineering student at the University of Lahore and certified Green Software Practitioner.

[LinkedIn](https://www.linkedin.com/in/abu-huraira-dev) · [GitHub](https://github.com/abuhuraira99)

Grammage is an independent project. It implements the Green Software Foundation's open SCI specification and is not endorsed by the Foundation.

Released under the [MIT License](LICENSE).
