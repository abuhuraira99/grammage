/**
 * Domain types for a Grammage label.
 *
 * A label is the complete set of inputs needed to compute a Software Carbon
 * Intensity score: SCI = ((E * I) + M) per R. Labels are plain data so they can
 * be encoded into a URL, recomputed anywhere, and never stored on a server.
 */

/** How a component's energy was quantified (SCI spec: measurement vs calculation). */
export type Method = 'measured' | 'calculated';

/** Who owns the hardware. Drives the GHG Protocol scope a component's emissions land in. */
export type Hosting = 'public-cloud' | 'owned' | 'customer-device';

interface ComponentBase {
  /** Stable id within a label. */
  id: string;
  /** Human name, e.g. "API servers". */
  name: string;
  /** Inside the software boundary? Excluded components must carry a reason (SCI requirement). */
  included: boolean;
  /** Why a component is excluded, or a note on what it covers. */
  note?: string;
  /** Grid key, e.g. "aws:us-east-1", "gcp:europe-west2", "country:PAK", or "custom". */
  grid: string;
  /** gCO2e/kWh used when grid is "custom" (for example a marginal or measured value). */
  customIntensity?: number;
  hosting: Hosting;
}

/** Servers or virtual machines. */
export interface ComputeComponent extends ComponentBase {
  kind: 'compute';
  method: Method;
  /** Measured energy for the whole period in kWh, before PUE (method = measured). */
  measuredKwh?: number;
  /** Number of servers or VM instances running through the period. */
  count: number;
  /** Hours each instance runs in the period. 730 = always on for a month. */
  hours: number;
  /** Thermal design power of the CPU share used by one instance, in watts. */
  tdpW: number;
  /** Average CPU utilisation, 0..1. */
  utilization: number;
  /** Memory per instance in GB. */
  memoryGb: number;
  /** Power usage effectiveness of the data centre. */
  pue: number;
  /** Total embodied carbon of one host server in kgCO2e (manufacture, transport, end of life). */
  embodiedKg: number;
  /** Expected host lifespan in years. */
  lifespanYears: number;
  /** Share of the host reserved by one instance, 0..1 (e.g. 8 vCPU of 64 = 0.125). */
  hostShare: number;
}

/** Block or object storage. */
export interface StorageComponent extends ComponentBase {
  kind: 'storage';
  /** Stored terabytes, including replicas. */
  terabytes: number;
  media: 'ssd' | 'hdd';
  pue: number;
  /** Embodied carbon per terabyte of capacity in kgCO2e. */
  embodiedKgPerTb: number;
  lifespanYears: number;
}

/** Data moved over networks. */
export interface NetworkComponent extends ComponentBase {
  kind: 'network';
  /** Gigabytes transferred in the period. */
  gigabytes: number;
  /** Energy intensity of transfer in kWh/GB. */
  kwhPerGb: number;
}

/** End-user devices running the software (phones, laptops). Scope 3 for the vendor. */
export interface DeviceComponent extends ComponentBase {
  kind: 'device';
  /** Total hours of active use across all users in the period. */
  activeHours: number;
  /** Device power while running the software, in watts. */
  powerW: number;
  /** Embodied carbon of one device in kgCO2e. */
  embodiedKg: number;
  lifespanYears: number;
  /** Hours a typical device is used per day, across all software. */
  dailyUseHours: number;
}

export type Component = ComputeComponent | StorageComponent | NetworkComponent | DeviceComponent;
export type ComponentKind = Component['kind'];

export interface FunctionalUnit {
  /** Singular noun, e.g. "request", "user", "minute streamed". */
  name: string;
  /** How many units occur in the period. */
  count: number;
}

export interface Label {
  /** Schema version. */
  v: 1;
  /** Software name. */
  name: string;
  /** Organisation, optional. */
  org?: string;
  /** Date the inputs describe, ISO yyyy-mm-dd. */
  date: string;
  /** Period length in hours. 730 is one average month. */
  periodHours: number;
  unit: FunctionalUnit;
  components: Component[];
}

/** Which GHG Protocol scope a slice of emissions belongs to, from the vendor's point of view. */
export type Scope = 2 | 3;

export interface ComponentResult {
  id: string;
  name: string;
  kind: ComponentKind;
  included: boolean;
  /** Energy in kWh over the period, PUE included. */
  energyKwh: number;
  /** Grid intensity used, gCO2e/kWh. */
  intensity: number;
  /** E * I, grams. */
  operationalG: number;
  /** M, grams. */
  embodiedG: number;
  totalG: number;
  operationalScope: Scope;
  embodiedScope: Scope;
  method: Method;
}

export interface SciResult {
  components: ComponentResult[];
  /** Sum over included components. */
  energyKwh: number;
  operationalG: number;
  embodiedG: number;
  /** C = operational + embodied, grams per period. */
  carbonG: number;
  /** R per period. */
  units: number;
  /** SCI in grams CO2e per functional unit. */
  sci: number;
  /** Annualised totals in kg, for GHG-style reporting. */
  annualKg: number;
  /** Share of included energy quantified by measurement, 0..1. */
  measuredShare: number;
  /** Names of excluded components. */
  excluded: { name: string; note?: string }[];
}
