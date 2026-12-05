/** Client for the Worker's live grid endpoint, with a timeout and a small in-memory cache. */
import type { LiveSeries } from './engine/forecast';

export interface LiveZone {
  id: string;
  name: string;
  source: 'neso' | 'energy-charts';
}

/** Zones the Worker can serve live. Kept in sync with worker/live.ts. */
export const LIVE_ZONES: LiveZone[] = [
  { id: 'gb', name: 'Great Britain', source: 'neso' },
  { id: 'gb-1', name: 'North Scotland', source: 'neso' },
  { id: 'gb-2', name: 'South Scotland', source: 'neso' },
  { id: 'gb-3', name: 'North West England', source: 'neso' },
  { id: 'gb-4', name: 'North East England', source: 'neso' },
  { id: 'gb-5', name: 'Yorkshire', source: 'neso' },
  { id: 'gb-6', name: 'North Wales and Merseyside', source: 'neso' },
  { id: 'gb-7', name: 'South Wales', source: 'neso' },
  { id: 'gb-8', name: 'West Midlands', source: 'neso' },
  { id: 'gb-9', name: 'East Midlands', source: 'neso' },
  { id: 'gb-10', name: 'East England', source: 'neso' },
  { id: 'gb-11', name: 'South West England', source: 'neso' },
  { id: 'gb-12', name: 'South England', source: 'neso' },
  { id: 'gb-13', name: 'London', source: 'neso' },
  { id: 'gb-14', name: 'South East England', source: 'neso' },
  { id: 'de', name: 'Germany', source: 'energy-charts' },
  { id: 'fr', name: 'France', source: 'energy-charts' },
  { id: 'es', name: 'Spain', source: 'energy-charts' },
  { id: 'it', name: 'Italy', source: 'energy-charts' },
  { id: 'nl', name: 'Netherlands', source: 'energy-charts' },
  { id: 'be', name: 'Belgium', source: 'energy-charts' },
  { id: 'at', name: 'Austria', source: 'energy-charts' },
  { id: 'ch', name: 'Switzerland', source: 'energy-charts' },
  { id: 'pl', name: 'Poland', source: 'energy-charts' },
  { id: 'cz', name: 'Czechia', source: 'energy-charts' },
  { id: 'dk', name: 'Denmark', source: 'energy-charts' },
  { id: 'se', name: 'Sweden', source: 'energy-charts' },
  { id: 'no', name: 'Norway', source: 'energy-charts' },
  { id: 'fi', name: 'Finland', source: 'energy-charts' },
  { id: 'pt', name: 'Portugal', source: 'energy-charts' },
];

const cache = new Map<string, { at: number; data: LiveSeries }>();
const inflight = new Map<string, Promise<LiveSeries>>();
const FRESH_MS = 5 * 60_000;

export class LiveError extends Error {}

export async function fetchLive(zone: string, timeoutMs = 9000): Promise<LiveSeries> {
  const hit = cache.get(zone);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.data;
  const pending = inflight.get(zone);
  if (pending) return pending;

  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`/api/grid?zone=${encodeURIComponent(zone)}`, { signal: ctrl.signal });
      if (!res.ok) throw new LiveError(res.status === 503 ? 'The grid operator’s feed is unavailable right now.' : `Live data request failed (${res.status}).`);
      const data = (await res.json()) as LiveSeries;
      if (!Array.isArray(data.points) || data.points.length === 0) throw new LiveError('The feed returned no data points.');
      cache.set(zone, { at: Date.now(), data });
      return data;
    } catch (e) {
      if (e instanceof LiveError) throw e;
      throw new LiveError(ctrl.signal.aborted ? 'The live feed took too long to answer.' : 'Could not reach the live feed. Check your connection.');
    } finally {
      clearTimeout(timer);
      inflight.delete(zone);
    }
  })();
  inflight.set(zone, p);
  return p;
}

/** The value for the interval containing `at`, or the closest earlier one. */
export function currentPoint(series: LiveSeries, at = Date.now()) {
  let best = series.points[0];
  for (const p of series.points) {
    if (p.t <= at) best = p;
    else break;
  }
  return best;
}
