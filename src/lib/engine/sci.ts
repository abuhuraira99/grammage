/**
 * Software Carbon Intensity calculation.
 *
 *   SCI = ((E * I) + M) per R
 *
 *   E  energy consumed by the software system (kWh), PUE included
 *   I  location-based grid carbon intensity (gCO2e/kWh)
 *   M  embodied emissions, amortised: TE * (TiR / EL) * (RR / TR)
 *   R  functional unit
 *
 * Offsets, RECs and PPAs never enter this calculation. That is a rule of the SCI
 * specification, not an omission: only elimination lowers the score.
 */
import { COEFFICIENTS, HOURS_PER_YEAR, TEADS_CURVE } from './coefficients';
import { intensityFor } from './grid';
import type {
  Component,
  ComponentResult,
  ComputeComponent,
  DeviceComponent,
  Label,
  NetworkComponent,
  Scope,
  SciResult,
  StorageComponent,
} from './types';

const finite = (n: unknown, fallback = 0): number => (typeof n === 'number' && Number.isFinite(n) ? n : fallback);
const nonNeg = (n: unknown, fallback = 0): number => Math.max(0, finite(n, fallback));
const clamp = (n: unknown, lo: number, hi: number, fallback: number): number =>
  Math.min(hi, Math.max(lo, finite(n, fallback)));

/** Share of TDP drawn at utilisation u (0..1), linear between Teads measurement points. */
export function powerFactor(u: number): number {
  const x = clamp(u, 0, 1, 0);
  for (let i = 1; i < TEADS_CURVE.length; i++) {
    const [x1, y1] = TEADS_CURVE[i];
    const [x0, y0] = TEADS_CURVE[i - 1];
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return TEADS_CURVE[TEADS_CURVE.length - 1][1];
}

/** Watts drawn by one instance at utilisation u: CPU on the Teads curve plus memory. */
export function instanceWatts(c: Pick<ComputeComponent, 'tdpW' | 'utilization' | 'memoryGb'>): number {
  return nonNeg(c.tdpW) * powerFactor(c.utilization) + nonNeg(c.memoryGb) * COEFFICIENTS.memoryWPerGb.value;
}

/**
 * Energy per unit of useful work at utilisation u, relative to full load.
 * 1.0 at 100%; grows steeply as utilisation falls because static power is paid regardless.
 */
export function relativeEnergyPerWork(u: number): number {
  const x = clamp(u, 0.01, 1, 0.01);
  return powerFactor(x) / x / powerFactor(1);
}

/** Amortised embodied emissions in grams: TE * (TiR / EL) * share. */
export function amortisedEmbodiedG(totalKg: number, hoursReserved: number, lifespanHours: number, share = 1): number {
  const life = nonNeg(lifespanHours);
  if (life <= 0) return 0;
  return nonNeg(totalKg) * 1000 * (nonNeg(hoursReserved) / life) * clamp(share, 0, 1, 1);
}

function scopes(c: Component): { op: Scope; emb: Scope } {
  if (c.kind === 'network') return { op: 3, emb: 3 };
  if (c.hosting === 'owned') return { op: 2, emb: 3 };
  return { op: 3, emb: 3 };
}

function computeEnergy(c: ComputeComponent): number {
  const pue = Math.max(1, finite(c.pue, 1));
  if (c.method === 'measured') return nonNeg(c.measuredKwh) * pue;
  const watts = instanceWatts(c);
  return (nonNeg(c.count) * nonNeg(c.hours) * watts * pue) / 1000;
}

function computeEmbodied(c: ComputeComponent): number {
  const lifeH = nonNeg(c.lifespanYears) * HOURS_PER_YEAR;
  return nonNeg(c.count) * amortisedEmbodiedG(c.embodiedKg, c.hours, lifeH, clamp(c.hostShare, 0, 1, 1));
}

function storageEnergy(c: StorageComponent, periodHours: number): number {
  const whPerTbH = c.media === 'hdd' ? COEFFICIENTS.hddWhPerTbHour.value : COEFFICIENTS.ssdWhPerTbHour.value;
  return (nonNeg(c.terabytes) * whPerTbH * nonNeg(periodHours) * Math.max(1, finite(c.pue, 1))) / 1000;
}

function storageEmbodied(c: StorageComponent, periodHours: number): number {
  return amortisedEmbodiedG(nonNeg(c.terabytes) * nonNeg(c.embodiedKgPerTb), periodHours, nonNeg(c.lifespanYears) * HOURS_PER_YEAR);
}

function networkEnergy(c: NetworkComponent): number {
  return nonNeg(c.gigabytes) * nonNeg(c.kwhPerGb);
}

function deviceEnergy(c: DeviceComponent): number {
  return (nonNeg(c.activeHours) * nonNeg(c.powerW)) / 1000;
}

function deviceEmbodied(c: DeviceComponent): number {
  // Expected lifetime hours of use for one device: years * 365 * daily hours.
  const lifeUseH = nonNeg(c.lifespanYears) * 365 * clamp(c.dailyUseHours, 0.1, 24, 4);
  return amortisedEmbodiedG(c.embodiedKg, c.activeHours, lifeUseH);
}

export function evaluateComponent(c: Component, periodHours: number): ComponentResult {
  let energyKwh = 0;
  let embodiedG = 0;
  switch (c.kind) {
    case 'compute':
      energyKwh = computeEnergy(c);
      embodiedG = computeEmbodied(c);
      break;
    case 'storage':
      energyKwh = storageEnergy(c, periodHours);
      embodiedG = storageEmbodied(c, periodHours);
      break;
    case 'network':
      energyKwh = networkEnergy(c);
      break;
    case 'device':
      energyKwh = deviceEnergy(c);
      embodiedG = deviceEmbodied(c);
      break;
  }
  const { g } = intensityFor(c.grid, c.customIntensity);
  const operationalG = energyKwh * g;
  const s = scopes(c);
  return {
    id: c.id,
    name: c.name,
    kind: c.kind,
    included: c.included !== false,
    energyKwh,
    intensity: g,
    operationalG,
    embodiedG,
    totalG: operationalG + embodiedG,
    operationalScope: s.op,
    embodiedScope: s.emb,
    method: c.kind === 'compute' ? c.method : 'calculated',
  };
}

export function computeSci(label: Label): SciResult {
  const periodHours = nonNeg(label.periodHours, 730) || 730;
  const components = (label.components ?? []).map((c) => evaluateComponent(c, periodHours));
  const inside = components.filter((c) => c.included);
  const energyKwh = inside.reduce((s, c) => s + c.energyKwh, 0);
  const operationalG = inside.reduce((s, c) => s + c.operationalG, 0);
  const embodiedG = inside.reduce((s, c) => s + c.embodiedG, 0);
  const carbonG = operationalG + embodiedG;
  const units = nonNeg(label.unit?.count);
  const measuredKwh = inside.filter((c) => c.method === 'measured').reduce((s, c) => s + c.energyKwh, 0);
  return {
    components,
    energyKwh,
    operationalG,
    embodiedG,
    carbonG,
    units,
    sci: units > 0 ? carbonG / units : 0,
    annualKg: (carbonG / 1000) * (HOURS_PER_YEAR / periodHours),
    measuredShare: energyKwh > 0 ? measuredKwh / energyKwh : 0,
    excluded: (label.components ?? [])
      .filter((c) => c.included === false)
      .map((c) => ({ name: c.name, note: c.note })),
  };
}

export interface Issue {
  level: 'error' | 'warning';
  field: string;
  message: string;
}

/** Checks a label against the SCI's disclosure rules and basic sanity. */
export function validateLabel(label: Label): Issue[] {
  const issues: Issue[] = [];
  if (!label.name?.trim()) issues.push({ level: 'error', field: 'name', message: 'Give the software a name so readers know what was measured.' });
  if (!label.unit?.name?.trim()) issues.push({ level: 'error', field: 'unit.name', message: 'Choose a functional unit, such as request, user or minute streamed.' });
  if (!(label.unit?.count > 0)) issues.push({ level: 'error', field: 'unit.count', message: 'The number of units in the period must be above zero, or the score cannot be divided.' });
  const included = label.components.filter((c) => c.included !== false);
  if (included.length === 0) issues.push({ level: 'error', field: 'components', message: 'Include at least one component inside the software boundary.' });
  for (const c of label.components) {
    if (c.included === false && !c.note?.trim()) {
      issues.push({ level: 'warning', field: `components.${c.id}.note`, message: `“${c.name}” is excluded without a reason. The SCI asks you to explain every major exclusion.` });
    }
    if (c.grid === 'custom' && !(typeof c.customIntensity === 'number' && c.customIntensity >= 0)) {
      issues.push({ level: 'error', field: `components.${c.id}.customIntensity`, message: `“${c.name}” uses a custom grid intensity but none is set.` });
    }
    if (c.kind === 'compute' && c.method === 'calculated' && (c.utilization <= 0 || c.utilization > 1)) {
      issues.push({ level: 'warning', field: `components.${c.id}.utilization`, message: `Utilisation for “${c.name}” should be between 1% and 100%.` });
    }
  }
  return issues;
}
