# Product

## Platform

web

## Stack

Delegated: Svelte 5 + TypeScript built with Vite, served as static assets by a single Cloudflare Worker that also hosts a small JSON/SVG API (label badges, grid-intensity proxy with caching). Chosen because the compiled bundle stays very small, which matters for a product that measures software carbon, and because one Worker keeps the deployment to a single always-on unit. Tests: Vitest for the calculation engine, Playwright (Chromium, Firefox, WebKit) for end-to-end.

## Users

- Primary: engineers and engineering leads at software vendors (SaaS, APIs, apps) who are asked by customers, procurement or their own ESG team "what is the carbon footprint of your product?" and need a defensible, comparable answer in an afternoon, without a consultant.
- Secondary: procurement, sustainability and ESG analysts at buying organisations who receive those answers and need to read, compare and sanity-check them.
- Tertiary: developers and students learning green software who want to see the GSF principles applied to a real system.

## Product Purpose

Grammage turns the Green Software Foundation's Software Carbon Intensity specification (SCI, ISO/IEC 21031:2024) into a carbon label for software: carbon per unit of work, with its boundary, assumptions and levers disclosed. Success means a team can go from "no idea" to a published, shareable, honest SCI label and a ranked list of reductions in one sitting, and a reader of that label can understand and check it.

## Positioning

Existing tools either estimate cloud bills (totals, not intensities), require a CLI and YAML pipeline (GSF Impact Framework), or show live grid data without telling you what to do with it. Grammage is the only one that packages the full SCI method as a guided label with a disclosed software boundary, a public verifiable label URL and README badge, a claims checker that refuses offset-based reductions (as the SCI does), and a reduction planner tied to the three levers the course teaches: energy efficiency, hardware efficiency and carbon awareness.

## Operating Context

- Used during RFP/security-questionnaire season, ESG reporting cycles (CSRD Scope 3 requests), architecture reviews and sustainability sprints.
- Inputs come from cloud consoles, dashboards and spec sheets: region, instance counts, CPU utilisation, power draw/TDP, PUE, embodied-carbon figures, request or user counts.
- Outputs are pasted into RFP answers, README files, sustainability pages and internal reports.
- Labels are stateless: the whole label is encoded in the URL, so nothing is stored server side and links keep working as long as the site is up.

## Capabilities and Constraints

- SCI = ((E × I) + M) per R. E includes the PUE multiplier and a utilisation-based power model (energy proportionality, static draw). I uses location-based grid intensity. M = embodied total × (time reserved / lifespan) × (resources reserved / total resources).
- Offsets, RECs and PPAs never lower the SCI score; they are handled only in the claims checker.
- Grid data: bundled annual-average intensities per country/cloud region (works offline and never breaks), plus live/forecast data where a free keyless public API exists (GB National Grid ESO Carbon Intensity API), cached at the edge, with graceful fallback.
- Must work on old hardware and slow connections (the course's hardware-lifespan principle): small JS, no web fonts from third parties, no trackers, reduced-motion support.
- No accounts, no database, no cookies.

## Brand Commitments

- Name: Grammage (grams of CO2e per unit of work).
- Voice: precise, calm, numerate. States assumptions; never exaggerates savings; never greenwashes.
- Must credit the Green Software Foundation and the SCI specification as the method source without implying endorsement.

## Evidence on Hand

- Course content of the GSF Green Software Practitioner course (6 sections, 19 modules) completed by the author on 4 Dec 2026; certificate in the parent folder.
- No customers, testimonials, usage numbers or press exist. Do not fabricate any.

## Product Principles

1. Intensity over totals: always report carbon per functional unit, with the boundary disclosed.
2. Show the working: every number on a label can be expanded to its formula and inputs.
3. Elimination before compensation: reductions come from energy, hardware and carbon awareness; offsets are reported separately and never improve the score.
4. Practise what it preaches: the site stays light enough to load fast on a ten-year-old laptop.
5. Honest by default: when data is estimated, the label says so.

## Accessibility & Inclusion

WCAG 2.2 AA: keyboard operable throughout, visible focus, colour never the only carrier of meaning (scores also shown as numbers and words), prefers-reduced-motion respected, works at 320px width.
