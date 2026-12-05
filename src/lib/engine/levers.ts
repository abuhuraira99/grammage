/**
 * Reduction levers.
 *
 * Only three activities lower software emissions: energy efficiency, hardware
 * efficiency and carbon awareness. Each lever below is one concrete move from one
 * of those three, applied to a copy of the label and recomputed with the same SCI
 * engine, so every saving shown is a real recalculation, not a rule of thumb.
 */
import { computeSci } from './sci';
import { intensityFor, zone, zonesFor, type Provider } from './grid';
import type { Component, ComputeComponent, Label } from './types';

export type Principle = 'energy' | 'hardware' | 'awareness';

export interface LeverParams {
  /** Utilisation to consolidate towards, leaving headroom for peaks. */
  targetUtilization: number;
  /** Data-centre PUE to move to. */
  targetPue: number;
  /** Years added to owned servers and storage. */
  serverLifeYears: number;
  /** Years added to customer devices by keeping the software light enough for older hardware. */
  deviceLifeYears: number;
  /** Share of compute that can wait for a cleaner hour, 0..1. */
  flexibleShare: number;
  /** Fractional drop in intensity between an average hour and the cleanest window, 0..1. From the live forecast when known. */
  windowReduction: number | null;
  /** Work removed by an eco mode while the grid is dirty, 0..1. */
  ecoReduction: number;
  /** Share of hours the eco mode is active, 0..1. */
  ecoHours: number;
}

export const DEFAULT_LEVER_PARAMS: LeverParams = {
  targetUtilization: 0.6,
  targetPue: 1.1,
  serverLifeYears: 2,
  deviceLifeYears: 1,
  flexibleShare: 0.3,
  windowReduction: null,
  ecoReduction: 0.2,
  ecoHours: 0.4,
};

export interface LeverOutcome {
  id: LeverId;
  principle: Principle;
  title: string;
  /** What changes, in plain words, specific to this label. */
  detail: string;
  applicable: boolean;
  /** Why the lever does not apply, when it does not. */
  reason?: string;
  sciBefore: number;
  sciAfter: number;
  /** Fractional saving, 0..1. */
  saving: number;
  label: Label;
}

export type LeverId = 'cleaner-region' | 'consolidate' | 'efficient-dc' | 'extend-life' | 'shift-time' | 'eco-mode';

const clone = (l: Label): Label => JSON.parse(JSON.stringify(l)) as Label;
const included = (c: Component) => c.included !== false;

function providerOf(key: string): Provider | null {
  const p = key.split(':')[0];
  return p === 'aws' || p === 'azure' || p === 'gcp' ? p : null;
}

type Mutator = (l: Label, p: LeverParams) => { changed: boolean; detail: string; reason?: string };

const MUTATORS: Record<LeverId, { principle: Principle; title: string; run: Mutator }> = {
  'cleaner-region': {
    principle: 'awareness',
    title: 'Move to a cleaner region',
    run(l) {
      const moves: string[] = [];
      for (const c of l.components) {
        if (!included(c) || (c.kind !== 'compute' && c.kind !== 'storage')) continue;
        const provider = providerOf(c.grid);
        if (!provider) continue;
        const current = intensityFor(c.grid).g;
        const best = zonesFor(provider).reduce((a, b) => (b.g < a.g ? b : a));
        if (best.g < current * 0.95) {
          const from = zone(c.grid);
          c.grid = best.key;
          moves.push(`${c.name}: ${from?.label ?? c.grid} to ${best.label} (${best.place})`);
        }
      }
      return moves.length
        ? { changed: true, detail: `Spatial shift. ${moves.join('; ')}.` }
        : { changed: false, detail: '', reason: 'Cloud components already run in their provider’s cleanest grid, or none are cloud hosted.' };
    },
  },
  consolidate: {
    principle: 'hardware',
    title: 'Consolidate onto fewer, busier machines',
    run(l, p) {
      const moves: string[] = [];
      for (const c of l.components) {
        if (!included(c) || c.kind !== 'compute' || c.method !== 'calculated') continue;
        if (c.utilization >= p.targetUtilization - 0.05 || c.count < 1) continue;
        const work = c.count * c.utilization;
        const next = Math.max(1, Math.ceil(work / p.targetUtilization));
        if (next >= c.count) continue;
        moves.push(`${c.name}: ${c.count} at ${Math.round(c.utilization * 100)}% to ${next} at ${Math.round((work / next) * 100)}%`);
        c.utilization = work / next;
        c.count = next;
      }
      return moves.length
        ? { changed: true, detail: `Energy proportionality and embodied carbon both favour busy servers. ${moves.join('; ')}.` }
        : { changed: false, detail: '', reason: 'Calculated compute is already near the target utilisation.' };
    },
  },
  'efficient-dc': {
    principle: 'energy',
    title: 'Run in a more efficient data centre',
    run(l, p) {
      const moves: string[] = [];
      for (const c of l.components) {
        if (!included(c) || (c.kind !== 'compute' && c.kind !== 'storage')) continue;
        if (c.pue > p.targetPue + 0.05) {
          moves.push(`${c.name}: PUE ${c.pue.toFixed(2)} to ${p.targetPue.toFixed(2)}`);
          c.pue = p.targetPue;
        }
      }
      return moves.length
        ? { changed: true, detail: `Less energy spent on cooling and power distribution. ${moves.join('; ')}.` }
        : { changed: false, detail: '', reason: `Every data centre in the boundary already has a PUE near ${p.targetPue.toFixed(2)}.` };
    },
  },
  'extend-life': {
    principle: 'hardware',
    title: 'Keep hardware in service longer',
    run(l, p) {
      const moves: string[] = [];
      for (const c of l.components) {
        if (!included(c)) continue;
        if ((c.kind === 'compute' || c.kind === 'storage') && c.hosting === 'owned' && p.serverLifeYears > 0) {
          moves.push(`${c.name}: ${c.lifespanYears} to ${c.lifespanYears + p.serverLifeYears} years`);
          c.lifespanYears += p.serverLifeYears;
        }
        if (c.kind === 'device' && p.deviceLifeYears > 0) {
          moves.push(`${c.name}: ${c.lifespanYears} to ${c.lifespanYears + p.deviceLifeYears} years, by staying light enough for older devices`);
          c.lifespanYears += p.deviceLifeYears;
        }
      }
      return moves.length
        ? { changed: true, detail: `Embodied carbon is amortised over more years. ${moves.join('; ')}.` }
        : { changed: false, detail: '', reason: 'No owned servers or customer devices in the boundary. Cloud hardware lifespans are set by the provider.' };
    },
  },
  'shift-time': {
    principle: 'awareness',
    title: 'Run flexible work in cleaner hours',
    run(l, p) {
      if (p.windowReduction === null) {
        return { changed: false, detail: '', reason: 'Needs a live forecast for the region to know how much cleaner the best hours are. Open the Grid page for a supported region.' };
      }
      const r = Math.min(1, Math.max(0, p.windowReduction)) * Math.min(1, Math.max(0, p.flexibleShare));
      if (r <= 0) return { changed: false, detail: '', reason: 'No flexible share or no cleaner window in the forecast.' };
      let n = 0;
      for (const c of l.components) {
        if (!included(c) || c.kind !== 'compute') continue;
        const { g } = intensityFor(c.grid, c.customIntensity);
        c.grid = 'custom';
        c.customIntensity = g * (1 - r);
        n++;
      }
      return n
        ? { changed: true, detail: `Temporal shift. ${Math.round(p.flexibleShare * 100)}% of compute waits for windows about ${Math.round(p.windowReduction * 100)}% cleaner than average.` }
        : { changed: false, detail: '', reason: 'No compute in the boundary.' };
    },
  },
  'eco-mode': {
    principle: 'awareness',
    title: 'Add an eco mode for dirty hours',
    run(l, p) {
      const f = 1 - Math.min(1, Math.max(0, p.ecoReduction)) * Math.min(1, Math.max(0, p.ecoHours));
      if (f >= 1) return { changed: false, detail: '', reason: 'Eco mode is set to change nothing.' };
      let n = 0;
      for (const c of l.components) {
        if (!included(c)) continue;
        if (c.kind === 'compute') {
          const cc = c as ComputeComponent;
          if (cc.method === 'measured') cc.measuredKwh = (cc.measuredKwh ?? 0) * f;
          else cc.utilization *= f;
          n++;
        } else if (c.kind === 'network') {
          c.gigabytes *= f;
          n++;
        } else if (c.kind === 'device') {
          c.powerW *= f;
          n++;
        }
      }
      return n
        ? { changed: true, detail: `Demand shaping. When the grid is dirty (${Math.round(p.ecoHours * 100)}% of hours) the software does ${Math.round(p.ecoReduction * 100)}% less: lower video bitrate, deferred sync, lighter pages.` }
        : { changed: false, detail: '', reason: 'Nothing in the boundary can do less work.' };
    },
  },
};

export const LEVER_ORDER: LeverId[] = ['cleaner-region', 'shift-time', 'eco-mode', 'consolidate', 'efficient-dc', 'extend-life'];

export function evaluateLever(id: LeverId, base: Label, params: LeverParams = DEFAULT_LEVER_PARAMS): LeverOutcome {
  const m = MUTATORS[id];
  const before = computeSci(base).sci;
  const next = clone(base);
  const res = m.run(next, params);
  const after = res.changed ? computeSci(next).sci : before;
  return {
    id,
    principle: m.principle,
    title: m.title,
    detail: res.detail,
    applicable: res.changed,
    reason: res.reason,
    sciBefore: before,
    sciAfter: after,
    saving: before > 0 ? Math.max(0, (before - after) / before) : 0,
    label: next,
  };
}

/** All levers, ranked by saving. Inapplicable levers sort last but are kept so the reader sees why. */
export function planReductions(base: Label, params: LeverParams = DEFAULT_LEVER_PARAMS): LeverOutcome[] {
  return LEVER_ORDER.map((id) => evaluateLever(id, base, params)).sort((a, b) => {
    if (a.applicable !== b.applicable) return a.applicable ? -1 : 1;
    return b.saving - a.saving;
  });
}

/** Applies several levers in sequence and returns the combined label. Order follows LEVER_ORDER. */
export function applyLevers(base: Label, ids: LeverId[], params: LeverParams = DEFAULT_LEVER_PARAMS): Label {
  let current = clone(base);
  for (const id of LEVER_ORDER) {
    if (!ids.includes(id)) continue;
    const res = MUTATORS[id].run(current, params);
    if (!res.changed) current = clone(current);
  }
  return current;
}

export const PRINCIPLE_NAMES: Record<Principle, string> = {
  energy: 'Energy efficiency',
  hardware: 'Hardware efficiency',
  awareness: 'Carbon awareness',
};
