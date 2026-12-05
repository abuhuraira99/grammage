/**
 * Live grid series and time-shifting.
 *
 * The Worker normalises every upstream feed into a LiveSeries so the app has one
 * shape to deal with, whichever grid operator the numbers come from.
 */

export interface LivePoint {
  /** Start of the interval, epoch milliseconds. */
  t: number;
  /** gCO2e/kWh */
  g: number;
  /** Measured (or estimated actual) vs forecast. */
  kind: 'actual' | 'forecast';
}

export interface LiveSeries {
  zone: string;
  name: string;
  /** Interval length in minutes. */
  step: number;
  points: LivePoint[];
  source: { name: string; url: string; license: string };
  fetchedAt: number;
  /** True when the upstream failed and a cached copy is being served. */
  stale: boolean;
}

export interface Window {
  start: number;
  end: number;
  /** Mean intensity over the window. */
  mean: number;
}

/**
 * Cleanest contiguous window of `hours` that starts at or after `from` and ends by `deadline`.
 * Returns null when the series cannot fit the job.
 */
export function bestWindow(series: LivePoint[], hours: number, from: number, deadline: number): Window | null {
  if (!series.length || hours <= 0) return null;
  const step = series.length > 1 ? series[1].t - series[0].t : 30 * 60_000;
  const slots = Math.max(1, Math.round((hours * 3_600_000) / step));
  const candidates = series.filter((p) => p.t >= from - step);
  let best: Window | null = null;
  for (let i = 0; i + slots <= candidates.length; i++) {
    const first = candidates[i];
    const end = first.t + slots * step;
    if (first.t < from - step / 2 || end > deadline + step / 2) continue;
    // Skip windows with gaps in the series.
    if (candidates[i + slots - 1].t - first.t !== (slots - 1) * step) continue;
    let sum = 0;
    for (let k = 0; k < slots; k++) sum += candidates[i + k].g;
    const mean = sum / slots;
    if (!best || mean < best.mean) best = { start: first.t, end, mean };
  }
  return best;
}

/** Mean intensity of the window that starts now, for comparison. */
export function windowStartingAt(series: LivePoint[], hours: number, at: number): Window | null {
  if (!series.length) return null;
  const step = series.length > 1 ? series[1].t - series[0].t : 30 * 60_000;
  const slots = Math.max(1, Math.round((hours * 3_600_000) / step));
  const startIdx = series.findIndex((p) => p.t + step > at);
  if (startIdx < 0 || startIdx + slots > series.length) return null;
  let sum = 0;
  for (let k = 0; k < slots; k++) sum += series[startIdx + k].g;
  return { start: series[startIdx].t, end: series[startIdx].t + slots * step, mean: sum / slots };
}

/** How much cleaner the best window is than the average of the series, 0..1. Feeds the time-shift lever. */
export function windowReduction(series: LivePoint[], hours = 4): number | null {
  if (series.length < 4) return null;
  const mean = series.reduce((s, p) => s + p.g, 0) / series.length;
  const first = series[0].t;
  const last = series[series.length - 1].t;
  const best = bestWindow(series, hours, first, last + 1);
  if (!best || mean <= 0) return null;
  return Math.max(0, (mean - best.mean) / mean);
}

export interface Band {
  /** Inclusive upper bound, gCO2e/kWh. */
  max: number;
  name: string;
}

/** Plain-language bands for live intensity. Wording only; colours live in CSS. */
export const BANDS: Band[] = [
  { max: 60, name: 'very clean' },
  { max: 160, name: 'clean' },
  { max: 300, name: 'moderate' },
  { max: 450, name: 'dirty' },
  { max: Infinity, name: 'very dirty' },
];

export function band(g: number): Band {
  return BANDS.find((b) => g <= b.max) ?? BANDS[BANDS.length - 1];
}
