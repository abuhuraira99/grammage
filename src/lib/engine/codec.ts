/**
 * Label <-> URL token.
 *
 * A label is serialised to JSON, compressed with raw DEFLATE and written as
 * base64url. The token is the whole label: no database, no account, and the
 * link keeps working for as long as the site exists. Works in browsers and in
 * Cloudflare Workers (both ship CompressionStream).
 */
import type { Component, Hosting, Label, Method } from './types';

const MAX_TOKEN_LENGTH = 16_000;
const MAX_COMPONENTS = 24;

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  // Write and read concurrently, and observe both promises so a corrupt input
  // surfaces as one rejection here instead of an unhandled one elsewhere.
  const writing = writer.write(bytes as unknown as BufferSource).then(() => writer.close());
  const reading = new Response(stream.readable).arrayBuffer();
  const [w, r] = await Promise.allSettled([writing, reading]);
  if (r.status === 'rejected') throw r.reason;
  if (w.status === 'rejected') throw w.reason;
  return new Uint8Array(r.value);
}

export async function encodeLabel(label: Label): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(label));
  const deflated = await pipe(json, new CompressionStream('deflate-raw'));
  return toBase64Url(deflated);
}

export async function decodeLabel(token: string): Promise<Label | null> {
  try {
    if (!token || token.length > MAX_TOKEN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
    const inflated = await pipe(fromBase64Url(token), new DecompressionStream('deflate-raw'));
    if (inflated.length > 200_000) return null;
    return sanitizeLabel(JSON.parse(new TextDecoder().decode(inflated)));
  } catch {
    return null;
  }
}

/** Short, stable code derived from the label contents, printed on the label like a stock number. */
export async function labelCode(label: Label): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(label));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource));
  const hex = [...digest.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `GR-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

// --- sanitising untrusted input -------------------------------------------------

const str = (v: unknown, max = 120, fallback = ''): string =>
  typeof v === 'string' ? v.slice(0, max) : fallback;
const num = (v: unknown, fallback = 0, lo = 0, hi = Number.MAX_SAFE_INTEGER): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;

const HOSTINGS: readonly Hosting[] = ['public-cloud', 'owned', 'customer-device'];
const METHODS: readonly Method[] = ['measured', 'calculated'];

function sanitizeComponent(raw: unknown, index: number): Component | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const base = {
    id: str(r.id, 40, `c${index}`) || `c${index}`,
    name: str(r.name, 80, 'Component') || 'Component',
    included: r.included !== false,
    note: str(r.note, 280) || undefined,
    grid: str(r.grid, 60, 'country:OWID_WRL') || 'country:OWID_WRL',
    customIntensity: r.customIntensity === undefined ? undefined : num(r.customIntensity, 0, 0, 5000),
    hosting: oneOf(r.hosting, HOSTINGS, 'public-cloud'),
  };
  switch (r.kind) {
    case 'compute':
      return {
        ...base,
        kind: 'compute',
        method: oneOf(r.method, METHODS, 'calculated'),
        measuredKwh: r.measuredKwh === undefined ? undefined : num(r.measuredKwh, 0, 0, 1e12),
        count: num(r.count, 1, 0, 1e7),
        hours: num(r.hours, 730, 0, 1e5),
        tdpW: num(r.tdpW, 0, 0, 1e5),
        utilization: num(r.utilization, 0.3, 0, 1),
        memoryGb: num(r.memoryGb, 0, 0, 1e6),
        pue: num(r.pue, 1.2, 1, 5),
        embodiedKg: num(r.embodiedKg, 0, 0, 1e7),
        lifespanYears: num(r.lifespanYears, 4, 0.1, 50),
        hostShare: num(r.hostShare, 1, 0, 1),
      };
    case 'storage':
      return {
        ...base,
        kind: 'storage',
        terabytes: num(r.terabytes, 0, 0, 1e9),
        media: oneOf(r.media, ['ssd', 'hdd'] as const, 'ssd'),
        pue: num(r.pue, 1.2, 1, 5),
        embodiedKgPerTb: num(r.embodiedKgPerTb, 0, 0, 1e5),
        lifespanYears: num(r.lifespanYears, 4, 0.1, 50),
      };
    case 'network':
      return {
        ...base,
        kind: 'network',
        gigabytes: num(r.gigabytes, 0, 0, 1e12),
        kwhPerGb: num(r.kwhPerGb, 0.001, 0, 10),
      };
    case 'device':
      return {
        ...base,
        kind: 'device',
        activeHours: num(r.activeHours, 0, 0, 1e12),
        powerW: num(r.powerW, 0, 0, 1e4),
        embodiedKg: num(r.embodiedKg, 0, 0, 1e5),
        lifespanYears: num(r.lifespanYears, 4, 0.1, 50),
        dailyUseHours: num(r.dailyUseHours, 4, 0.1, 24),
      };
    default:
      return null;
  }
}

/** Turns arbitrary parsed JSON into a well-formed label, or null if it is not one. */
export function sanitizeLabel(raw: unknown): Label | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1) return null;
  const unit = (r.unit ?? {}) as Record<string, unknown>;
  const comps = Array.isArray(r.components) ? r.components.slice(0, MAX_COMPONENTS) : [];
  const date = str(r.date, 10);
  return {
    v: 1,
    name: str(r.name, 80),
    org: str(r.org, 80) || undefined,
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10),
    periodHours: num(r.periodHours, 730, 1, 8784),
    unit: { name: str(unit.name, 40, 'request'), count: num(unit.count, 0, 0, 1e15) },
    components: comps.map(sanitizeComponent).filter((c): c is Component => c !== null),
  };
}
