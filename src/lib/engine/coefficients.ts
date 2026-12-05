/**
 * Published coefficients used by the calculation model.
 *
 * Every value here is either taken from a public methodology (with its source)
 * or marked as an illustrative default that users are told to replace.
 */

export interface Coefficient {
  value: number;
  unit: string;
  source: string;
  /** True when the value is a sensible starting point rather than a published figure. */
  illustrative?: boolean;
}

/**
 * CPU power curve: share of TDP drawn at a given utilisation.
 * From Teads Engineering's server measurements, as used by the GSF Impact Framework.
 * It is not proportional and does not pass through the origin (energy proportionality).
 */
export const TEADS_CURVE: ReadonlyArray<readonly [number, number]> = [
  [0, 0.12],
  [0.1, 0.32],
  [0.5, 0.75],
  [1, 1.02],
];

export const COEFFICIENTS = {
  memoryWPerGb: {
    value: 0.392,
    unit: 'W/GB',
    source: 'Cloud Carbon Footprint methodology (memory power coefficient)',
  },
  networkKwhPerGb: {
    value: 0.001,
    unit: 'kWh/GB',
    source: 'Cloud Carbon Footprint methodology (network coefficient)',
  },
  ssdWhPerTbHour: {
    value: 1.2,
    unit: 'Wh per TB per hour',
    source: 'Cloud Carbon Footprint methodology (SSD storage coefficient)',
  },
  hddWhPerTbHour: {
    value: 0.65,
    unit: 'Wh per TB per hour',
    source: 'Cloud Carbon Footprint methodology (HDD storage coefficient)',
  },
  serverEmbodiedKg: {
    value: 1500,
    unit: 'kgCO2e per rack server',
    source: 'Illustrative order of magnitude from published two-socket server product carbon footprints. Replace with your vendor PCF.',
    illustrative: true,
  },
  serverLifespanYears: {
    value: 4,
    unit: 'years',
    source: 'Illustrative. The course example amortises a server over four years.',
    illustrative: true,
  },
  storageEmbodiedKgPerTb: {
    value: 10,
    unit: 'kgCO2e per TB',
    source: 'Illustrative. Replace with your storage vendor figure.',
    illustrative: true,
  },
  laptopEmbodiedKg: {
    value: 250,
    unit: 'kgCO2e per laptop',
    source: 'Illustrative order of magnitude from manufacturer product environmental reports.',
    illustrative: true,
  },
  phoneEmbodiedKg: {
    value: 60,
    unit: 'kgCO2e per phone',
    source: 'Illustrative order of magnitude from manufacturer product environmental reports.',
    illustrative: true,
  },
} satisfies Record<string, Coefficient>;

/** Power usage effectiveness presets. Provider values are self-reported fleet averages; check the latest reports. */
export const PUE_PRESETS: ReadonlyArray<{ id: string; label: string; value: number; source: string }> = [
  { id: 'gcp', label: 'Google Cloud', value: 1.09, source: 'Google environmental report, fleet trailing-twelve-month PUE' },
  { id: 'aws', label: 'AWS', value: 1.15, source: 'Amazon sustainability report, global PUE' },
  { id: 'azure', label: 'Microsoft Azure', value: 1.18, source: 'Microsoft environmental sustainability report' },
  { id: 'colo', label: 'Typical enterprise data centre', value: 1.56, source: 'Uptime Institute global data centre survey average' },
  { id: 'office', label: 'Server room or office closet', value: 2.0, source: 'Illustrative. Small rooms rarely beat 2.0.' },
];

/** Hours in an average month (8760 / 12). */
export const HOURS_PER_MONTH = 730;
export const HOURS_PER_YEAR = 8760;
