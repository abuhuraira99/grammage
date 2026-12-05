import { describe, expect, it } from 'vitest';
import { amortisedEmbodiedG, computeSci, instanceWatts, powerFactor, relativeEnergyPerWork, validateLabel } from '../../src/lib/engine/sci';
import { HOURS_PER_YEAR } from '../../src/lib/engine/coefficients';
import { computeDefaults, TEMPLATES, quickLabel, blankLabel } from '../../src/lib/data/templates';
import type { Label } from '../../src/lib/engine/types';

const base = (overrides: Partial<Label> = {}): Label => ({
  v: 1,
  name: 'Test',
  date: '2026-12-06',
  periodHours: 730,
  unit: { name: 'request', count: 1000 },
  components: [],
  ...overrides,
});

describe('power model (energy proportionality)', () => {
  it('follows the Teads curve at its measured points', () => {
    expect(powerFactor(0)).toBeCloseTo(0.12);
    expect(powerFactor(0.1)).toBeCloseTo(0.32);
    expect(powerFactor(0.5)).toBeCloseTo(0.75);
    expect(powerFactor(1)).toBeCloseTo(1.02);
  });

  it('interpolates linearly between points and clamps out-of-range input', () => {
    expect(powerFactor(0.3)).toBeCloseTo(0.535);
    expect(powerFactor(-1)).toBeCloseTo(0.12);
    expect(powerFactor(5)).toBeCloseTo(1.02);
    expect(powerFactor(Number.NaN)).toBeCloseTo(0.12);
  });

  it('is not proportional: an idle server still draws power (static draw)', () => {
    expect(instanceWatts({ tdpW: 200, utilization: 0, memoryGb: 0 })).toBeCloseTo(24);
  });

  it('makes busy servers more efficient per unit of work', () => {
    expect(relativeEnergyPerWork(1)).toBeCloseTo(1);
    expect(relativeEnergyPerWork(0.2)).toBeGreaterThan(2);
    expect(relativeEnergyPerWork(0.2)).toBeGreaterThan(relativeEnergyPerWork(0.6));
  });
});

describe('embodied carbon amortisation', () => {
  it('matches the course example: 4,000 kg over 4 years is 1,000 kg a year', () => {
    const perYear = amortisedEmbodiedG(4000, HOURS_PER_YEAR, 4 * HOURS_PER_YEAR);
    expect(perYear / 1000).toBeCloseTo(1000);
  });

  it('drops to 800 kg a year when the server lasts one more year', () => {
    const perYear = amortisedEmbodiedG(4000, HOURS_PER_YEAR, 5 * HOURS_PER_YEAR);
    expect(perYear / 1000).toBeCloseTo(800);
  });

  it('scales with the share of the host reserved', () => {
    expect(amortisedEmbodiedG(1000, 100, 1000, 0.25)).toBeCloseTo(25_000);
  });

  it('returns zero for a zero lifespan rather than dividing by zero', () => {
    expect(amortisedEmbodiedG(1000, 100, 0)).toBe(0);
  });
});

describe('SCI = ((E * I) + M) per R', () => {
  it('applies PUE as a multiplier to measured energy (course: 10 kWh at PUE 1.5 is 15 kWh)', () => {
    const r = computeSci(
      base({
        components: [computeDefaults({ method: 'measured', measuredKwh: 10, pue: 1.5, embodiedKg: 0, grid: 'custom', customIntensity: 100 })],
      }),
    );
    expect(r.energyKwh).toBeCloseTo(15);
    expect(r.operationalG).toBeCloseTo(1500);
  });

  it('divides total carbon by the functional unit', () => {
    const r = computeSci(
      base({
        unit: { name: 'request', count: 1000 },
        components: [computeDefaults({ method: 'measured', measuredKwh: 100, pue: 1, embodiedKg: 0, grid: 'custom', customIntensity: 500 })],
      }),
    );
    expect(r.carbonG).toBeCloseTo(50_000);
    expect(r.sci).toBeCloseTo(50);
  });

  it('adds amortised embodied emissions as M', () => {
    const r = computeSci(
      base({
        periodHours: HOURS_PER_YEAR,
        components: [
          computeDefaults({ method: 'measured', measuredKwh: 0, embodiedKg: 4000, lifespanYears: 4, hostShare: 1, count: 1, hours: HOURS_PER_YEAR }),
        ],
      }),
    );
    expect(r.embodiedG / 1000).toBeCloseTo(1000);
  });

  it('leaves excluded components out of the score but lists them', () => {
    const label = TEMPLATES[0].build();
    const r = computeSci(label);
    const phones = r.components.find((c) => c.id === 'phones')!;
    expect(phones.included).toBe(false);
    expect(phones.totalG).toBeGreaterThan(0);
    expect(r.carbonG).toBeCloseTo(r.components.filter((c) => c.included).reduce((s, c) => s + c.totalG, 0));
    expect(r.excluded.map((e) => e.name)).toContain('Customer phones');
  });

  it('puts owned-server energy in scope 2 and cloud energy in scope 3', () => {
    const r = computeSci(
      base({
        components: [
          computeDefaults({ id: 'own', hosting: 'owned' }),
          computeDefaults({ id: 'cloud', hosting: 'public-cloud' }),
        ],
      }),
    );
    expect(r.components[0].operationalScope).toBe(2);
    expect(r.components[0].embodiedScope).toBe(3);
    expect(r.components[1].operationalScope).toBe(3);
  });

  it('returns 0 rather than Infinity when R is zero', () => {
    const r = computeSci(base({ unit: { name: 'request', count: 0 }, components: [computeDefaults()] }));
    expect(r.sci).toBe(0);
    expect(Number.isFinite(r.sci)).toBe(true);
  });

  it('produces finite, positive scores for every template', () => {
    for (const t of TEMPLATES) {
      const r = computeSci(t.build());
      expect(r.sci, t.id).toBeGreaterThan(0);
      expect(Number.isFinite(r.sci), t.id).toBe(true);
    }
  });

  it('gives a lower score for the same service in a cleaner region', () => {
    const dirty = computeSci(quickLabel(1e6, 4, 'aws:ap-south-1')).sci;
    const clean = computeSci(quickLabel(1e6, 4, 'aws:eu-north-1')).sci;
    expect(clean).toBeLessThan(dirty);
  });
});

describe('validation', () => {
  it('flags a missing name, unit and empty boundary', () => {
    const issues = validateLabel(base({ name: '', unit: { name: '', count: 0 } }));
    const fields = issues.map((i) => i.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'unit.name', 'unit.count', 'components']));
  });

  it('warns when an exclusion has no reason', () => {
    const label = blankLabel();
    label.name = 'x';
    label.components[0].included = false;
    label.components[0].note = '';
    expect(validateLabel(label).some((i) => i.level === 'warning' && i.message.includes('excluded'))).toBe(true);
  });

  it('accepts the templates without errors', () => {
    for (const t of TEMPLATES) {
      expect(validateLabel(t.build()).filter((i) => i.level === 'error'), t.id).toEqual([]);
    }
  });
});
