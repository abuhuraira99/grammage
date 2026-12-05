/**
 * Grammage Worker.
 *
 * Static assets (the Svelte app) are served by Cloudflare's asset layer. This
 * Worker runs first only for /api/* and /b/* and handles:
 *
 *   GET  /api/health                  liveness
 *   GET  /api/grid?zone=gb            live 48h grid intensity (normalised, cached)
 *   GET  /api/zones                   annual-average grid catalogue
 *   GET  /api/sci?l=<token>           compute a label from its token
 *   POST /api/sci                     compute a label from JSON, returns token and links
 *   GET  /b/<token>.svg               README badge for a label
 */
import { computeSci, validateLabel } from '../src/lib/engine/sci';
import { decodeLabel, encodeLabel, labelCode, sanitizeLabel } from '../src/lib/engine/codec';
import { mass, plural } from '../src/lib/engine/format';
import { ZONES, GRID_SOURCES } from '../src/lib/engine/grid';
import { isLiveZone, liveSeries, LIVE_ZONE_IDS } from './live';
import { badgeSvg, errorBadgeSvg } from './badge';

interface Env {
  ASSETS: Fetcher;
}

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*',
  'x-content-type-options': 'nosniff',
};

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

function problem(status: number, title: string, detail?: string): Response {
  return json({ error: title, detail }, status, { 'cache-control': 'no-store' });
}

async function handleSciGet(url: URL): Promise<Response> {
  const token = url.searchParams.get('l') ?? '';
  const label = await decodeLabel(token);
  if (!label) return problem(400, 'Invalid label token', 'The l parameter must be a token produced by Grammage.');
  return json(await describe(label, token, url.origin), 200, { 'cache-control': 'public, max-age=31536000, immutable' });
}

async function handleSciPost(req: Request, origin: string): Promise<Response> {
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > 64_000) return problem(413, 'Label too large');
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return problem(400, 'Body is not valid JSON');
  }
  const label = sanitizeLabel(raw);
  if (!label) return problem(422, 'Not a label', 'Expected an object with v: 1, name, unit and components. See /method#api.');
  const token = await encodeLabel(label);
  return json(await describe(label, token, origin), 200, { 'cache-control': 'no-store' });
}

async function describe(label: NonNullable<Awaited<ReturnType<typeof decodeLabel>>>, token: string, origin: string) {
  const result = computeSci(label);
  return {
    code: await labelCode(label),
    name: label.name,
    unit: label.unit,
    sci: { value: result.sci, unit: 'gCO2e', per: label.unit.name },
    carbon: { operationalG: result.operationalG, embodiedG: result.embodiedG, totalG: result.carbonG, annualKg: result.annualKg },
    energyKwh: result.energyKwh,
    measuredShare: result.measuredShare,
    components: result.components,
    excluded: result.excluded,
    issues: validateLabel(label),
    links: {
      label: `${origin}/label#t=${token}`,
      badge: `${origin}/b/${token}.svg`,
    },
    token,
  };
}

async function handleBadge(path: string): Promise<Response> {
  const token = path.slice(3).replace(/\.svg$/, '');
  const headers = { 'content-type': 'image/svg+xml; charset=utf-8', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' };
  const label = await decodeLabel(token);
  if (!label) return new Response(errorBadgeSvg('invalid label'), { status: 200, headers: { ...headers, 'cache-control': 'no-store' } });
  const r = computeSci(label);
  const m = mass(r.sci);
  const svg = badgeSvg({
    value: m.value,
    unit: m.unit,
    per: label.unit.name || 'unit',
    title: `${label.name}: ${m.value} ${m.unit} CO2e per ${label.unit.name}, ${plural(label.unit.name, r.units)} counted monthly. Software Carbon Intensity label by Grammage.`,
  });
  return new Response(svg, { headers: { ...headers, 'cache-control': 'public, max-age=31536000, immutable' } });
}

async function handleGrid(url: URL, ctx: ExecutionContext): Promise<Response> {
  const zone = (url.searchParams.get('zone') ?? '').toLowerCase();
  if (!isLiveZone(zone)) return problem(404, 'Unknown live zone', `Supported zones: ${LIVE_ZONE_IDS.join(', ')}`);
  const series = await liveSeries(zone, ctx);
  if (!series) return problem(503, 'Live feed unavailable', 'The grid operator did not answer and no recent copy is cached. Annual averages still work.');
  return json(series, 200, { 'cache-control': 'public, max-age=300' });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;

    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-allow-headers': 'content-type',
          'access-control-max-age': '86400',
        },
      });
    }

    try {
      if (path.startsWith('/b/') && path.endsWith('.svg') && req.method === 'GET') return await handleBadge(path);

      if (path === '/api/health') return json({ ok: true, service: 'grammage', time: new Date().toISOString() }, 200, { 'cache-control': 'no-store' });
      if (path === '/api/grid' && req.method === 'GET') return await handleGrid(url, ctx);
      if (path === '/api/zones' && req.method === 'GET') {
        return json({ sources: GRID_SOURCES, live: LIVE_ZONE_IDS, zones: ZONES }, 200, { 'cache-control': 'public, max-age=86400' });
      }
      if (path === '/api/sci') {
        if (req.method === 'GET') return await handleSciGet(url);
        if (req.method === 'POST') return await handleSciPost(req, url.origin);
        return problem(405, 'Method not allowed');
      }
      if (path.startsWith('/api/')) return problem(404, 'No such endpoint', 'See /method#api for the API.');
    } catch (e) {
      console.error(e);
      return problem(500, 'Something went wrong', 'The error has been logged.');
    }

    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
