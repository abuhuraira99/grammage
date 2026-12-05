/**
 * Live grid carbon intensity, normalised from two public, keyless feeds:
 *   - NESO Carbon Intensity API (Great Britain, national and 14 regions), 30-minute intervals
 *   - Fraunhofer ISE Energy-Charts (European countries), 15-minute or hourly intervals
 *
 * Responses are cached at the edge. A fresh copy is reused for ten minutes; when
 * the upstream fails, the last good copy is served with `stale: true` for up to a
 * day, so a grid operator's outage never becomes ours.
 */
import type { LivePoint, LiveSeries } from '../src/lib/engine/forecast';

const NESO_REGIONS: Record<string, string> = {
  'gb-1': 'North Scotland',
  'gb-2': 'South Scotland',
  'gb-3': 'North West England',
  'gb-4': 'North East England',
  'gb-5': 'Yorkshire',
  'gb-6': 'North Wales and Merseyside',
  'gb-7': 'South Wales',
  'gb-8': 'West Midlands',
  'gb-9': 'East Midlands',
  'gb-10': 'East England',
  'gb-11': 'South West England',
  'gb-12': 'South England',
  'gb-13': 'London',
  'gb-14': 'South East England',
};

const EC_COUNTRIES: Record<string, string> = {
  de: 'Germany',
  fr: 'France',
  es: 'Spain',
  it: 'Italy',
  nl: 'Netherlands',
  be: 'Belgium',
  at: 'Austria',
  ch: 'Switzerland',
  pl: 'Poland',
  cz: 'Czechia',
  dk: 'Denmark',
  se: 'Sweden',
  no: 'Norway',
  fi: 'Finland',
  pt: 'Portugal',
};

const NESO = { name: 'National Energy System Operator, Carbon Intensity API', url: 'https://carbonintensity.org.uk/', license: 'CC BY 4.0' };
const EC = { name: 'Fraunhofer ISE, Energy-Charts', url: 'https://www.energy-charts.info/', license: 'CC BY 4.0' };

export function isLiveZone(zone: string): boolean {
  return zone === 'gb' || zone in NESO_REGIONS || zone in EC_COUNTRIES;
}

export const LIVE_ZONE_IDS = ['gb', ...Object.keys(NESO_REGIONS), ...Object.keys(EC_COUNTRIES)];

const FRESH_MS = 10 * 60_000;
const STALE_MS = 24 * 60 * 60_000;
const UPSTREAM_TIMEOUT_MS = 7000;

class UpstreamError extends Error {}

async function getJson(url: string): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: 'application/json', 'user-agent': 'grammage-carbon-label (+https://github.com/abuhuraira99/grammage)' },
    });
    if (!res.ok) throw new UpstreamError(`${res.status} from ${new URL(url).host}`);
    return await res.json();
  } catch (e) {
    throw e instanceof UpstreamError ? e : new UpstreamError(`fetch failed: ${(e as Error).message}`);
  } finally {
    clearTimeout(t);
  }
}

function isoMinute(d: Date): string {
  return d.toISOString().slice(0, 16) + 'Z';
}

interface NesoEntry {
  from: string;
  intensity: { forecast: number | null; actual?: number | null };
}

function nesoPoints(entries: NesoEntry[], now: number): LivePoint[] {
  const out: LivePoint[] = [];
  for (const e of entries) {
    const t = Date.parse(e.from);
    const actual = e.intensity.actual;
    const g = typeof actual === 'number' ? actual : e.intensity.forecast;
    if (!Number.isFinite(t) || typeof g !== 'number') continue;
    out.push({ t, g, kind: typeof actual === 'number' || t + 30 * 60_000 <= now ? 'actual' : 'forecast' });
  }
  return out;
}

async function fetchNeso(zone: string, now: number): Promise<LiveSeries> {
  const from = isoMinute(new Date(now));
  let past: NesoEntry[];
  let ahead: NesoEntry[];
  if (zone === 'gb') {
    const [p, a] = (await Promise.all([
      getJson(`https://api.carbonintensity.org.uk/intensity/${from}/pt24h`),
      getJson(`https://api.carbonintensity.org.uk/intensity/${from}/fw48h`),
    ])) as [{ data: NesoEntry[] }, { data: NesoEntry[] }];
    past = p.data;
    ahead = a.data;
  } else {
    const id = zone.slice(3);
    const [p, a] = (await Promise.all([
      getJson(`https://api.carbonintensity.org.uk/regional/intensity/${from}/pt24h/regionid/${id}`),
      getJson(`https://api.carbonintensity.org.uk/regional/intensity/${from}/fw48h/regionid/${id}`),
    ])) as [{ data: { data: NesoEntry[] } }, { data: { data: NesoEntry[] } }];
    past = p.data.data;
    ahead = a.data.data;
  }
  const byT = new Map<number, LivePoint>();
  for (const pt of [...nesoPoints(past, now), ...nesoPoints(ahead, now)]) {
    const prev = byT.get(pt.t);
    if (!prev || (prev.kind === 'forecast' && pt.kind === 'actual')) byT.set(pt.t, pt);
  }
  const points = [...byT.values()].sort((a, b) => a.t - b.t);
  if (points.length < 4) throw new UpstreamError('NESO returned too few points');
  return {
    zone,
    name: zone === 'gb' ? 'Great Britain' : NESO_REGIONS[zone],
    step: 30,
    points,
    source: NESO,
    fetchedAt: now,
    stale: false,
  };
}

interface EcResponse {
  unix_seconds: number[];
  co2eq?: (number | null)[];
  co2eq_forecast?: (number | null)[];
}

async function fetchEnergyCharts(zone: string, now: number): Promise<LiveSeries> {
  const data = (await getJson(`https://api.energy-charts.info/co2eq?country=${zone}`)) as EcResponse;
  if (!Array.isArray(data.unix_seconds)) throw new UpstreamError('Energy-Charts returned an unexpected shape');
  const points: LivePoint[] = [];
  data.unix_seconds.forEach((s, i) => {
    const actual = data.co2eq?.[i];
    const forecast = data.co2eq_forecast?.[i];
    const t = s * 1000;
    if (typeof actual === 'number' && Number.isFinite(actual)) points.push({ t, g: actual, kind: 'actual' });
    else if (typeof forecast === 'number' && Number.isFinite(forecast)) points.push({ t, g: forecast, kind: 'forecast' });
  });
  if (points.length < 4) throw new UpstreamError('Energy-Charts returned too few points');
  const step = Math.round((points[1].t - points[0].t) / 60_000) || 15;
  return { zone, name: EC_COUNTRIES[zone], step, points, source: EC, fetchedAt: now, stale: false };
}

async function fetchUpstream(zone: string, now: number): Promise<LiveSeries> {
  if (zone === 'gb' || zone in NESO_REGIONS) return fetchNeso(zone, now);
  return fetchEnergyCharts(zone, now);
}

/** Cached, stale-tolerant live series. Returns null only when there has never been a good copy. */
export async function liveSeries(zone: string, ctx: ExecutionContext): Promise<LiveSeries | null> {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(`https://cache.grammage.internal/grid/v1/${zone}`);
  const now = Date.now();
  const cached = await cache.match(key);
  let previous: LiveSeries | null = null;
  if (cached) {
    previous = (await cached.json()) as LiveSeries;
    if (now - previous.fetchedAt < FRESH_MS) return previous;
  }
  try {
    const fresh = await fetchUpstream(zone, now);
    const res = new Response(JSON.stringify(fresh), {
      headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${STALE_MS / 1000}` },
    });
    ctx.waitUntil(cache.put(key, res));
    return fresh;
  } catch (e) {
    console.warn(`live ${zone}: ${(e as Error).message}`);
    if (previous && now - previous.fetchedAt < STALE_MS) return { ...previous, stale: true };
    return null;
  }
}
