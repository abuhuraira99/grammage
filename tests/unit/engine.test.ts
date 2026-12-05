import { describe, expect, it } from 'vitest';
import { decodeLabel, encodeLabel, labelCode, sanitizeLabel } from '../../src/lib/engine/codec';
import { checkClaims, EXAMPLE_CLAIMS, hourlyCfe, volumetricMatch, type ClaimsInput } from '../../src/lib/engine/claims';
import { bestWindow, windowReduction, type LivePoint } from '../../src/lib/engine/forecast';
import { intensityFor, ZONES, zone, zonesFor, WORLD_AVERAGE } from '../../src/lib/engine/grid';
import { DEFAULT_LEVER_PARAMS, evaluateLever, planReductions, applyLevers } from '../../src/lib/engine/levers';
import { computeSci } from '../../src/lib/engine/sci';
import { TEMPLATES } from '../../src/lib/data/templates';
import { mass, plural, sig } from '../../src/lib/engine/format';

describe('codec', () => {
  it('round-trips every template through a URL-safe token', async () => {
    for (const t of TEMPLATES) {
      const label = t.build();
      const token = await encodeLabel(label);
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      const back = await decodeLabel(token);
      expect(back).toEqual(sanitizeLabel(label));
      expect(computeSci(back!).sci).toBeCloseTo(computeSci(label).sci);
    }
  });

  it('rejects garbage, oversized and non-label tokens without throwing', async () => {
    expect(await decodeLabel('')).toBeNull();
    expect(await decodeLabel('not a token!')).toBeNull();
    expect(await decodeLabel('AAAA')).toBeNull();
    expect(await decodeLabel('x'.repeat(20_000))).toBeNull();
  });

  it('clamps hostile numbers when sanitising', () => {
    const l = sanitizeLabel({
      v: 1,
      name: 'x'.repeat(500),
      unit: { name: 'request', count: -5 },
      components: [{ kind: 'compute', utilization: 9, pue: 0.2, count: 'abc' }, { kind: 'teleporter' }],
    })!;
    expect(l.name.length).toBe(80);
    expect(l.unit.count).toBe(0);
    expect(l.components).toHaveLength(1);
    const c = l.components[0];
    expect(c.kind === 'compute' && c.utilization).toBe(1);
    expect(c.kind === 'compute' && c.pue).toBe(1);
  });

  it('produces a stable label code', async () => {
    const label = TEMPLATES[0].build();
    const a = await labelCode(label);
    expect(a).toMatch(/^GR-[0-9A-F]{4}-[0-9A-F]{4}$/);
    expect(await labelCode(label)).toBe(a);
    expect(await labelCode({ ...label, name: 'Other' })).not.toBe(a);
  });
});

describe('grid catalogue', () => {
  it('resolves every cloud region to a real value', () => {
    for (const p of ['aws', 'azure', 'gcp'] as const) {
      const zs = zonesFor(p);
      expect(zs.length, p).toBeGreaterThan(20);
      for (const z of zs) {
        expect(z.g, z.key).toBeGreaterThan(0);
        expect(z.g, z.key).toBeLessThan(1500);
      }
    }
  });

  it('reflects real grid differences between regions', () => {
    expect(zone('aws:us-west-2')!.g).toBeLessThan(zone('aws:us-east-1')!.g);
    expect(zone('gcp:europe-west9')!.g).toBeLessThan(zone('gcp:asia-south1')!.g);
  });

  it('falls back to the world average for unknown keys and says so', () => {
    const r = intensityFor('aws:mars-north-1');
    expect(r.fallback).toBe(true);
    expect(r.g).toBe(WORLD_AVERAGE.g);
  });

  it('has unique keys', () => {
    expect(new Set(ZONES.map((z) => z.key)).size).toBe(ZONES.length);
  });
});

describe('levers', () => {
  const label = TEMPLATES[0].build();

  it('consolidation lowers the score by raising utilisation', () => {
    const o = evaluateLever('consolidate', label);
    expect(o.applicable).toBe(true);
    expect(o.sciAfter).toBeLessThan(o.sciBefore);
  });

  it('moving region picks the provider’s cleanest zone', () => {
    const o = evaluateLever('cleaner-region', label);
    const best = zonesFor('aws').reduce((a, b) => (b.g < a.g ? b : a));
    expect(o.label.components[0].grid).toBe(best.key);
    expect(o.saving).toBeGreaterThan(0);
  });

  it('refuses to invent a time-shift saving without live data', () => {
    const o = evaluateLever('shift-time', label);
    expect(o.applicable).toBe(false);
    expect(o.reason).toMatch(/live forecast/);
    const withData = evaluateLever('shift-time', label, { ...DEFAULT_LEVER_PARAMS, windowReduction: 0.3 });
    expect(withData.applicable).toBe(true);
    expect(withData.saving).toBeGreaterThan(0);
  });

  it('does not change the original label', () => {
    const before = JSON.stringify(label);
    planReductions(label);
    applyLevers(label, ['consolidate', 'cleaner-region']);
    expect(JSON.stringify(label)).toBe(before);
  });

  it('combined levers save at least as much as the best single lever', () => {
    const plan = planReductions(label);
    const ids = plan.filter((p) => p.applicable).map((p) => p.id);
    const combined = computeSci(applyLevers(label, ids)).sci;
    expect(combined).toBeLessThanOrEqual(plan[0].sciAfter + 1e-12);
  });

  it('only extends lifespans the vendor controls', () => {
    const o = evaluateLever('extend-life', label);
    expect(o.applicable).toBe(false);
    const saas = evaluateLever('extend-life', TEMPLATES[1].build());
    expect(saas.applicable).toBe(true);
  });
});

describe('forecast windows', () => {
  const hour = 3_600_000;
  const series: LivePoint[] = [300, 280, 250, 120, 90, 100, 260, 310].map((g, i) => ({ t: i * hour, g, kind: 'forecast' }));

  it('finds the cleanest contiguous window', () => {
    const w = bestWindow(series, 2, 0, 8 * hour)!;
    // Hours 4 and 5 (90 and 100) beat hours 3 and 4 (120 and 90).
    expect(w.start).toBe(4 * hour);
    expect(w.mean).toBeCloseTo(95);
  });

  it('respects the deadline', () => {
    const w = bestWindow(series, 2, 0, 3 * hour)!;
    expect(w.end).toBeLessThanOrEqual(3 * hour);
  });

  it('returns null when the job does not fit', () => {
    expect(bestWindow(series, 20, 0, 8 * hour)).toBeNull();
  });

  it('measures how much cleaner the best window is than average', () => {
    expect(windowReduction(series, 2)).toBeGreaterThan(0.4);
  });
});

describe('claims', () => {
  const byId = (input: ClaimsInput) => Object.fromEntries(checkClaims(input).map((c) => [c.id, c]));

  it('shows daily matching hiding hourly gaps (the course’s 24/7 lesson)', () => {
    const { demand, clean } = EXAMPLE_CLAIMS.hourly!;
    expect(volumetricMatch(demand, clean)).toBe(1);
    expect(hourlyCfe(demand, clean)).toBeGreaterThan(0.4);
    expect(hourlyCfe(demand, clean)).toBeLessThan(0.55);
  });

  it('supports carbon neutral when offsets cover scopes 1 and 2, without any abatement', () => {
    const r = byId({ ...EXAMPLE_CLAIMS });
    expect(r['carbon-neutral'].verdict).toBe('supported');
  });

  it('flags EU consumer products for offset-based neutrality claims', () => {
    const r = byId({ ...EXAMPLE_CLAIMS, euConsumerProduct: true });
    expect(r['carbon-neutral'].verdict).toBe('conditional');
    expect(r['carbon-neutral'].because).toMatch(/2024\/825/);
  });

  it('accepts a net-zero target only with all scopes, ≤2050 and ≥90% abatement', () => {
    expect(byId(EXAMPLE_CLAIMS)['net-zero-target'].verdict).toBe('supported');
    expect(byId({ ...EXAMPLE_CLAIMS, plannedAbatement: 0.6 })['net-zero-target'].verdict).toBe('not-supported');
    expect(byId({ ...EXAMPLE_CLAIMS, scope3: null })['net-zero-target'].verdict).toBe('not-supported');
    expect(byId({ ...EXAMPLE_CLAIMS, netZeroYear: 2060 })['net-zero-target'].verdict).toBe('not-supported');
  });

  it('does not let avoidance credits stand in for durable removals', () => {
    const r = byId({ ...EXAMPLE_CLAIMS, scope1: 10, scope2: 10, scope3: 10, baseYearTotal: 1000, avoidanceCredits: 100000, durableRemovals: 0 });
    expect(r['net-zero-achieved'].verdict).toBe('not-supported');
    const ok = byId({ ...EXAMPLE_CLAIMS, scope1: 10, scope2: 10, scope3: 10, baseYearTotal: 1000, durableRemovals: 30 });
    expect(ok['net-zero-achieved'].verdict).toBe('supported');
  });

  it('separates matched-by from powered-by renewables', () => {
    const r = byId(EXAMPLE_CLAIMS);
    expect(r['renewable-matched'].verdict).toBe('supported');
    expect(r['renewable-powered'].verdict).toBe('not-supported');
  });
});

describe('format', () => {
  it('chooses sensible mass units', () => {
    expect(mass(0.0023)).toEqual({ value: '2.30', unit: 'mg' });
    expect(mass(12.345)).toEqual({ value: '12.3', unit: 'g' });
    expect(mass(2_500)).toEqual({ value: '2.50', unit: 'kg' });
    expect(mass(3_400_000)).toEqual({ value: '3.40', unit: 't' });
  });

  it('pluralises functional units', () => {
    expect(plural('request')).toBe('requests');
    expect(plural('API call')).toBe('API calls');
    expect(plural('minute streamed')).toBe('minutes streamed');
    expect(plural('monthly active user')).toBe('monthly active users');
    expect(plural('1,000 tokens')).toBe('1,000 tokens');
    expect(plural('process')).toBe('processes');
    expect(plural('status')).toBe('statuses');
  });

  it('never prints NaN', () => {
    expect(sig(Number.NaN)).toBe('–');
  });
});
