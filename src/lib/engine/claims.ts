/**
 * Climate claims checker.
 *
 * Tests an organisation's figures against the definitions behind common
 * climate claims: carbon neutral (PAS 2060), net zero (SBTi Corporate Net-Zero
 * Standard), 100% renewable (matched or powered by) and 24/7 carbon-free energy.
 *
 * It reports what the numbers support. It is not legal advice and it does not
 * replace an auditor.
 */

export interface ClaimsInput {
  /** Emissions measured this year, tonnes CO2e, per scope. null = not measured. */
  scope1: number | null;
  scope2: number | null;
  scope3: number | null;
  /** Base-year total across the same scopes, tonnes CO2e. */
  baseYearTotal: number | null;
  baseYear: number | null;
  /** Year the organisation commits to reaching net zero. */
  netZeroYear: number | null;
  /** Abatement planned by the net-zero year, as a share of base-year emissions, 0..1. */
  plannedAbatement: number | null;
  /** Avoidance credits retired (compensation), tonnes. */
  avoidanceCredits: number;
  /** Removal credits retired with durability under 100 years (e.g. forestry), tonnes. */
  shortRemovals: number;
  /** Removal credits retired with durability of 1,000 years or more (e.g. direct air capture with geological storage), tonnes. */
  durableRemovals: number;
  /** Electricity consumed, MWh per year. */
  electricityMwh: number | null;
  /** Renewable energy certificates retired, MWh. */
  recsMwh: number;
  /** Share of RECs coming from PPAs that financed new plants (additionality), 0..1. */
  ppaShare: number;
  /** Electricity bought directly from an on-site or dedicated renewable source, MWh. */
  directRenewableMwh: number;
  /** Optional 24-hour profile: consumption and carbon-free supply per hour, same unit. */
  hourly: { demand: number[]; clean: number[] } | null;
  /** Is the claim made about a product sold to consumers in the EU? */
  euConsumerProduct: boolean;
}

export type Verdict = 'supported' | 'conditional' | 'not-supported' | 'unknown';

export interface ClaimResult {
  id: 'carbon-neutral' | 'net-zero-target' | 'net-zero-achieved' | 'renewable-matched' | 'renewable-powered' | 'cfe-247';
  claim: string;
  verdict: Verdict;
  /** One-paragraph reasoning, referencing the definition. */
  because: string;
  /** Specific gaps to close, empty when supported. */
  gaps: string[];
  /** Wording the numbers can carry today. */
  wording?: string;
  standard: string;
}

const n = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const fmt = (t: number) => `${Math.round(t).toLocaleString('en-GB')} t`;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Average hourly carbon-free energy percentage (Google/UN 24/7 CFE definition): sum(min(demand, clean)) / sum(demand). */
export function hourlyCfe(demand: number[], clean: number[]): number {
  const hours = Math.min(demand.length, clean.length);
  let matched = 0;
  let total = 0;
  for (let h = 0; h < hours; h++) {
    const d = Math.max(0, demand[h] || 0);
    const c = Math.max(0, clean[h] || 0);
    matched += Math.min(d, c);
    total += d;
  }
  return total > 0 ? matched / total : 0;
}

/** Volumetric (daily or annual) matching: total clean over total demand, capped at 1. */
export function volumetricMatch(demand: number[], clean: number[]): number {
  const d = demand.reduce((s, x) => s + Math.max(0, x || 0), 0);
  const c = clean.reduce((s, x) => s + Math.max(0, x || 0), 0);
  return d > 0 ? Math.min(1, c / d) : 0;
}

export function checkClaims(i: ClaimsInput): ClaimResult[] {
  const results: ClaimResult[] = [];
  const s12Known = i.scope1 !== null && i.scope2 !== null;
  const s12 = n(i.scope1) + n(i.scope2);
  const all = s12 + n(i.scope3);
  const offsets = n(i.avoidanceCredits) + n(i.shortRemovals) + n(i.durableRemovals);
  const euNote = i.euConsumerProduct
    ? ' In the EU, Directive (EU) 2024/825 bans claims that a product has a neutral, reduced or positive climate impact because of offsetting, from 27 September 2026.'
    : '';

  // Carbon neutral (PAS 2060): measure, then offset what was measured. Abatement recommended, not required.
  {
    const gaps: string[] = [];
    if (!s12Known) gaps.push('Measure scope 1 and scope 2. PAS 2060 needs both.');
    if (s12Known && offsets < s12) gaps.push(`Retire ${fmt(s12 - offsets)} more credits to cover scopes 1 and 2.`);
    if (i.scope3 === null) gaps.push('Scope 3 is not measured. It is not strictly required, but business travel is generally expected.');
    const ok = s12Known && offsets >= s12;
    results.push({
      id: 'carbon-neutral',
      claim: 'Carbon neutral',
      standard: 'PAS 2060',
      verdict: ok ? (i.euConsumerProduct ? 'conditional' : 'supported') : s12Known ? 'not-supported' : 'unknown',
      because: ok
        ? `Measured scope 1 and 2 emissions of ${fmt(s12)} are matched by ${fmt(offsets)} of retired credits. PAS 2060 accepts this even without reductions, which is why neutrality alone says little about progress.${euNote}`
        : `Carbon neutrality means measuring emissions and matching them with offsets from avoidance or removal projects. ${s12Known ? `Credits of ${fmt(offsets)} do not yet cover ${fmt(s12)}.` : 'The scope 1 and 2 total is missing.'}${euNote}`,
      gaps: ok ? (i.euConsumerProduct ? ['Do not use this wording on consumer products sold in the EU.'] : gaps.filter((g) => g.startsWith('Scope 3'))) : gaps,
      wording: ok ? `Carbon neutral for scope 1 and 2 emissions in the reporting year under PAS 2060, through ${fmt(offsets)} of retired credits.` : undefined,
    });
  }

  // Net zero target (SBTi): all scopes, ~90% abatement by 2050 at the latest, residual neutralised by durable removals.
  const targetOk =
    i.scope1 !== null &&
    i.scope2 !== null &&
    i.scope3 !== null &&
    n(i.netZeroYear) > 0 &&
    n(i.netZeroYear) <= 2050 &&
    n(i.plannedAbatement) >= 0.9;
  {
    const gaps: string[] = [];
    if (i.scope3 === null || i.scope1 === null || i.scope2 === null) gaps.push('Cover scopes 1, 2 and 3. Net zero includes the whole value chain.');
    if (!(n(i.netZeroYear) > 0)) gaps.push('Set a net-zero year.');
    else if (n(i.netZeroYear) > 2050) gaps.push(`Bring the net-zero year from ${i.netZeroYear} to 2050 or earlier.`);
    if (n(i.plannedAbatement) < 0.9) gaps.push(`Plan to cut at least 90% of base-year emissions (currently ${pct(n(i.plannedAbatement))}). Offsets cannot make up the difference.`);
    results.push({
      id: 'net-zero-target',
      claim: 'Net-zero target',
      standard: 'SBTi Corporate Net-Zero Standard',
      verdict: targetOk ? 'supported' : 'not-supported',
      because: targetOk
        ? `The target covers all three scopes, cuts ${pct(n(i.plannedAbatement))} of base-year emissions by ${i.netZeroYear}, and leaves only residual emissions for permanent removals. That matches the 1.5°C pathway definition.`
        : 'Net zero means abatement first: roughly 90% of emissions eliminated by 2050 across scopes 1, 2 and 3, with only the residual balanced by carbon removals. Avoidance credits do not count.',
      gaps,
      wording: targetOk ? `Committed to net zero across scopes 1, 2 and 3 by ${i.netZeroYear}, with a ${pct(n(i.plannedAbatement))} reduction from a ${i.baseYear ?? 'stated'} baseline.` : undefined,
    });
  }

  // Net zero achieved: already at >= 90% abatement and residual covered by durable removals only.
  {
    const abated = n(i.baseYearTotal) > 0 ? 1 - all / n(i.baseYearTotal) : 0;
    const known = i.scope1 !== null && i.scope2 !== null && i.scope3 !== null && n(i.baseYearTotal) > 0;
    const ok = known && abated >= 0.9 && n(i.durableRemovals) >= all;
    const gaps: string[] = [];
    if (!known) gaps.push('Report all three scopes and a base-year total to test this claim.');
    else {
      if (abated < 0.9) gaps.push(`Emissions are ${pct(Math.max(0, abated))} below base year. Net zero needs about 90%.`);
      if (n(i.durableRemovals) < all) gaps.push(`Durable removals of ${fmt(n(i.durableRemovals))} do not neutralise the residual ${fmt(all)}. Short-lived removals and avoidance credits do not qualify.`);
    }
    results.push({
      id: 'net-zero-achieved',
      claim: 'Net zero today',
      standard: 'SBTi Corporate Net-Zero Standard',
      verdict: ok ? 'supported' : known ? 'not-supported' : 'unknown',
      because: ok
        ? `Emissions are ${pct(abated)} below the base year and the residual ${fmt(all)} is neutralised by permanent removals. The amount of carbon your activity adds to the atmosphere is held at zero.`
        : 'Saying you are net zero now requires the abatement to have happened already, with the remainder neutralised by removals that keep carbon out of the atmosphere for centuries. Forestry credits last decades; carbon stays in the air for thousands of years.',
      gaps,
    });
  }

  // 100% renewable, matched (annual RECs).
  {
    const known = i.electricityMwh !== null && n(i.electricityMwh) > 0;
    const covered = n(i.recsMwh) + n(i.directRenewableMwh);
    const ok = known && covered >= n(i.electricityMwh);
    results.push({
      id: 'renewable-matched',
      claim: '100% renewable (matched)',
      standard: 'GHG Protocol Scope 2 market-based method',
      verdict: ok ? 'supported' : known ? 'not-supported' : 'unknown',
      because: ok
        ? `${Math.round(covered).toLocaleString('en-GB')} MWh of certificates and direct supply match ${Math.round(n(i.electricityMwh)).toLocaleString('en-GB')} MWh consumed over the year. One REC equals one MWh. ${n(i.ppaShare) > 0 ? `${pct(n(i.ppaShare))} comes through PPAs that financed new plants, which adds real capacity to the grid.` : 'None of it comes through PPAs, so it may not have added any new renewable capacity.'}`
        : 'Matched means retiring one renewable energy certificate per MWh consumed. The electrons you receive are still the grid mix.',
      gaps: ok ? (n(i.ppaShare) < 0.5 ? ['Shift purchasing towards PPAs so the claim also funds new renewable capacity (additionality).'] : []) : known ? [`Retire ${Math.round(n(i.electricityMwh) - covered).toLocaleString('en-GB')} more MWh of certificates.`] : ['Enter annual electricity consumption.'],
      wording: ok ? 'Electricity use matched 100% with renewable energy certificates on an annual basis.' : undefined,
    });
  }

  // 100% renewable, powered by (direct supply only).
  {
    const known = i.electricityMwh !== null && n(i.electricityMwh) > 0;
    const ok = known && n(i.directRenewableMwh) >= n(i.electricityMwh);
    results.push({
      id: 'renewable-powered',
      claim: '100% powered by renewables',
      standard: 'Direct supply, not certificates',
      verdict: ok ? 'supported' : known ? 'not-supported' : 'unknown',
      because: ok
        ? 'All electricity comes directly from a dedicated renewable source, so the energy you receive originates only from that source.'
        : 'On a shared grid you cannot choose your electrons. Only a direct, dedicated renewable supply lets you say “powered by”. Certificates support “matched by”.',
      gaps: ok ? [] : ['Use “matched by renewable energy” instead, or source power directly from a dedicated plant.'],
    });
  }

  // 24/7 carbon-free energy (hourly matching).
  {
    if (i.hourly && i.hourly.demand.length >= 24) {
      const cfe = hourlyCfe(i.hourly.demand, i.hourly.clean);
      const vol = volumetricMatch(i.hourly.demand, i.hourly.clean);
      const ok = cfe >= 0.999;
      results.push({
        id: 'cfe-247',
        claim: '24/7 carbon-free energy',
        standard: 'Hourly matching (24/7 CFE)',
        verdict: ok ? 'supported' : 'not-supported',
        because: `Matched over the whole day the supply covers ${pct(vol)} of demand, but hour by hour the carbon-free share is ${pct(cfe)}. The CFE percentage is the hourly figure. ${ok ? 'Every hour is covered.' : 'Some hours run on the grid mix.'}`,
        gaps: ok ? [] : ['Shift flexible load into hours with surplus clean supply (carbon awareness raises CFE).', 'Add storage or clean supply that covers the evening and night hours.'],
        wording: `${pct(cfe)} carbon-free energy on an hourly basis.`,
      });
    } else {
      results.push({
        id: 'cfe-247',
        claim: '24/7 carbon-free energy',
        standard: 'Hourly matching (24/7 CFE)',
        verdict: 'unknown',
        because: 'A 24/7 claim needs hour-by-hour consumption and clean supply. Annual or daily totals can hide many hours running on fossil power.',
        gaps: ['Add an hourly profile to test this claim.'],
      });
    }
  }

  return results;
}

/** Example input used on first load. Figures are synthetic and shown as such in the interface. */
export const EXAMPLE_CLAIMS: ClaimsInput = {
  scope1: 40,
  scope2: 310,
  scope3: 2150,
  baseYearTotal: 3100,
  baseYear: 2022,
  netZeroYear: 2045,
  plannedAbatement: 0.9,
  avoidanceCredits: 400,
  shortRemovals: 0,
  durableRemovals: 0,
  electricityMwh: 1200,
  recsMwh: 1200,
  ppaShare: 0.25,
  directRenewableMwh: 0,
  hourly: {
    // A data-centre load against a solar-heavy PPA: matched 100% across the day, far less hour by hour.
    demand: [40, 40, 39, 39, 39, 40, 42, 45, 48, 50, 51, 52, 52, 52, 51, 50, 49, 48, 47, 46, 44, 43, 42, 41],
    clean: [0, 0, 0, 0, 0, 0, 8, 40, 90, 140, 170, 185, 190, 180, 150, 100, 50, 12, 0, 0, 0, 0, 0, 0],
  },
  euConsumerProduct: false,
};
