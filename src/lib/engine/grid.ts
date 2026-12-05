/**
 * Grid catalogue: resolves a grid key to an annual-average carbon intensity.
 *
 * Keys:
 *   gcp:<region>      Google Cloud region, value from Google's region-carbon-info (2025).
 *   aws:<region>      AWS region, mapped to the GCP region on the same grid zone, or to the country.
 *   azure:<region>    Azure region, mapped the same way.
 *   country:<ISO3>    National annual average from Our World in Data / Ember.
 *   custom            A value the user supplies (e.g. marginal intensity from a live provider).
 */
import data from '../data/grid-annual.json';

export type Provider = 'aws' | 'azure' | 'gcp';

export interface GridZone {
  key: string;
  label: string;
  /** gCO2e/kWh */
  g: number;
  /** Where the number comes from, shown on the label as provenance. */
  source: string;
  year: number;
  /** Live forecast zone id served by /api/grid, when one exists. */
  live?: string;
  provider?: Provider;
  /** Country or area shown beside the region. */
  place: string;
}

interface CloudRegion {
  id: string;
  place: string;
  /** Either a GCP region id on the same grid zone, or a country ISO3 code prefixed with "country:". */
  grid: string;
  live?: string;
}

const AWS: CloudRegion[] = [
  { id: 'us-east-1', place: 'N. Virginia', grid: 'us-east4' },
  { id: 'us-east-2', place: 'Ohio', grid: 'us-east5' },
  { id: 'us-west-1', place: 'N. California', grid: 'us-west2' },
  { id: 'us-west-2', place: 'Oregon', grid: 'us-west1' },
  { id: 'ca-central-1', place: 'Montréal', grid: 'northamerica-northeast1' },
  { id: 'mx-central-1', place: 'Querétaro', grid: 'northamerica-south1' },
  { id: 'sa-east-1', place: 'São Paulo', grid: 'southamerica-east1' },
  { id: 'eu-west-1', place: 'Ireland', grid: 'country:IRL' },
  { id: 'eu-west-2', place: 'London', grid: 'europe-west2', live: 'gb' },
  { id: 'eu-west-3', place: 'Paris', grid: 'europe-west9', live: 'fr' },
  { id: 'eu-central-1', place: 'Frankfurt', grid: 'europe-west3', live: 'de' },
  { id: 'eu-central-2', place: 'Zürich', grid: 'europe-west6', live: 'ch' },
  { id: 'eu-north-1', place: 'Stockholm', grid: 'europe-north2', live: 'se' },
  { id: 'eu-south-1', place: 'Milan', grid: 'europe-west8', live: 'it' },
  { id: 'eu-south-2', place: 'Aragón, Spain', grid: 'europe-southwest1', live: 'es' },
  { id: 'il-central-1', place: 'Tel Aviv', grid: 'me-west1' },
  { id: 'me-central-1', place: 'UAE', grid: 'country:ARE' },
  { id: 'me-south-1', place: 'Bahrain', grid: 'country:BHR' },
  { id: 'af-south-1', place: 'Cape Town', grid: 'africa-south1' },
  { id: 'ap-east-1', place: 'Hong Kong', grid: 'asia-east2' },
  { id: 'ap-south-1', place: 'Mumbai', grid: 'asia-south1' },
  { id: 'ap-south-2', place: 'Hyderabad', grid: 'country:IND' },
  { id: 'ap-northeast-1', place: 'Tokyo', grid: 'asia-northeast1' },
  { id: 'ap-northeast-2', place: 'Seoul', grid: 'asia-northeast3' },
  { id: 'ap-northeast-3', place: 'Osaka', grid: 'asia-northeast2' },
  { id: 'ap-southeast-1', place: 'Singapore', grid: 'asia-southeast1' },
  { id: 'ap-southeast-2', place: 'Sydney', grid: 'australia-southeast1' },
  { id: 'ap-southeast-3', place: 'Jakarta', grid: 'asia-southeast2' },
  { id: 'ap-southeast-4', place: 'Melbourne', grid: 'australia-southeast2' },
  { id: 'ap-southeast-7', place: 'Thailand', grid: 'asia-southeast3' },
];

const AZURE: CloudRegion[] = [
  { id: 'eastus', place: 'Virginia', grid: 'us-east4' },
  { id: 'eastus2', place: 'Virginia', grid: 'us-east4' },
  { id: 'centralus', place: 'Iowa', grid: 'us-central1' },
  { id: 'southcentralus', place: 'Texas', grid: 'us-south1' },
  { id: 'westus2', place: 'Washington', grid: 'us-west1' },
  { id: 'canadacentral', place: 'Toronto', grid: 'northamerica-northeast2' },
  { id: 'canadaeast', place: 'Québec City', grid: 'northamerica-northeast1' },
  { id: 'brazilsouth', place: 'São Paulo', grid: 'southamerica-east1' },
  { id: 'northeurope', place: 'Ireland', grid: 'country:IRL' },
  { id: 'westeurope', place: 'Netherlands', grid: 'europe-west4', live: 'nl' },
  { id: 'uksouth', place: 'London', grid: 'europe-west2', live: 'gb' },
  { id: 'francecentral', place: 'Paris', grid: 'europe-west9', live: 'fr' },
  { id: 'germanywestcentral', place: 'Frankfurt', grid: 'europe-west3', live: 'de' },
  { id: 'switzerlandnorth', place: 'Zürich', grid: 'europe-west6', live: 'ch' },
  { id: 'swedencentral', place: 'Gävle', grid: 'europe-north2', live: 'se' },
  { id: 'norwayeast', place: 'Oslo', grid: 'country:NOR', live: 'no' },
  { id: 'polandcentral', place: 'Warsaw', grid: 'europe-central2', live: 'pl' },
  { id: 'italynorth', place: 'Milan', grid: 'europe-west8', live: 'it' },
  { id: 'spaincentral', place: 'Madrid', grid: 'europe-southwest1', live: 'es' },
  { id: 'israelcentral', place: 'Israel', grid: 'me-west1' },
  { id: 'qatarcentral', place: 'Doha', grid: 'me-central1' },
  { id: 'uaenorth', place: 'Dubai', grid: 'country:ARE' },
  { id: 'southafricanorth', place: 'Johannesburg', grid: 'africa-south1' },
  { id: 'centralindia', place: 'Pune', grid: 'country:IND' },
  { id: 'eastasia', place: 'Hong Kong', grid: 'asia-east2' },
  { id: 'southeastasia', place: 'Singapore', grid: 'asia-southeast1' },
  { id: 'japaneast', place: 'Tokyo', grid: 'asia-northeast1' },
  { id: 'koreacentral', place: 'Seoul', grid: 'asia-northeast3' },
  { id: 'australiaeast', place: 'New South Wales', grid: 'australia-southeast1' },
];

/** GCP regions that sit on a grid with a live feed. */
const GCP_LIVE: Record<string, string> = {
  'europe-west2': 'gb',
  'europe-west9': 'fr',
  'europe-west3': 'de',
  'europe-west10': 'de',
  'europe-west6': 'ch',
  'europe-north2': 'se',
  'europe-north1': 'fi',
  'europe-west8': 'it',
  'europe-west12': 'it',
  'europe-southwest1': 'es',
  'europe-west4': 'nl',
  'europe-west1': 'be',
  'europe-central2': 'pl',
};

const COUNTRY_LIVE: Record<string, string> = {
  GBR: 'gb', DEU: 'de', FRA: 'fr', ESP: 'es', ITA: 'it', NLD: 'nl', AUT: 'at', CHE: 'ch',
  POL: 'pl', SWE: 'se', NOR: 'no', DNK: 'dk', BEL: 'be', CZE: 'cz', PRT: 'pt', FIN: 'fi',
};

const GCP_SOURCE = 'Google Cloud region-carbon-info 2025 (Electricity Maps)';
const OWID_SOURCE = 'Our World in Data / Ember';

const gcpById = new Map(data.gcp.map((r) => [r.id, r]));
const countryByCode = new Map(data.countries.map((c) => [c.code, c]));

function resolveCloud(provider: Provider, r: CloudRegion): GridZone | undefined {
  const providerName = provider === 'aws' ? 'AWS' : 'Azure';
  if (r.grid.startsWith('country:')) {
    const c = countryByCode.get(r.grid.slice(8));
    if (!c) return undefined;
    return {
      key: `${provider}:${r.id}`,
      label: `${providerName} ${r.id}`,
      place: r.place,
      g: c.g,
      year: c.year,
      source: `${OWID_SOURCE}, ${c.name} national average ${c.year}`,
      live: r.live,
      provider,
    };
  }
  const gcp = gcpById.get(r.grid);
  if (!gcp) return undefined;
  return {
    key: `${provider}:${r.id}`,
    label: `${providerName} ${r.id}`,
    place: r.place,
    g: gcp.g,
    year: 2025,
    source: `${GCP_SOURCE}, same grid zone as ${gcp.id}`,
    live: r.live,
    provider,
  };
}

function buildCatalogue(): GridZone[] {
  const zones: GridZone[] = [];
  for (const r of data.gcp) {
    if (r.location === 'N/A') continue;
    zones.push({
      key: `gcp:${r.id}`,
      label: `Google Cloud ${r.id}`,
      place: r.location,
      g: r.g,
      year: 2025,
      source: GCP_SOURCE,
      live: GCP_LIVE[r.id],
      provider: 'gcp',
    });
  }
  for (const r of AWS) {
    const z = resolveCloud('aws', r);
    if (z) zones.push(z);
  }
  for (const r of AZURE) {
    const z = resolveCloud('azure', r);
    if (z) zones.push(z);
  }
  for (const c of data.countries) {
    if (c.code.startsWith('OWID_')) continue;
    zones.push({
      key: `country:${c.code}`,
      label: c.name,
      place: c.name,
      g: c.g,
      year: c.year,
      source: `${OWID_SOURCE}, national average ${c.year}`,
      live: COUNTRY_LIVE[c.code],
    });
  }
  return zones;
}

export const ZONES: ReadonlyArray<GridZone> = buildCatalogue();
const zoneByKey = new Map(ZONES.map((z) => [z.key, z]));

/** World average, used as a fallback for unknown keys so a malformed label never crashes. */
const world = countryByCode.get('OWID_WRL');
export const WORLD_AVERAGE: GridZone = {
  key: 'country:OWID_WRL',
  label: 'World average',
  place: 'World',
  g: world?.g ?? 458,
  year: world?.year ?? 2025,
  source: `${OWID_SOURCE}, world average`,
};

export function zone(key: string): GridZone | undefined {
  if (key === WORLD_AVERAGE.key) return WORLD_AVERAGE;
  return zoneByKey.get(key);
}

export function zonesFor(provider: Provider): GridZone[] {
  return ZONES.filter((z) => z.provider === provider);
}

export const COUNTRY_ZONES: ReadonlyArray<GridZone> = ZONES.filter((z) => z.key.startsWith('country:'));

/**
 * Resolve the intensity used for a component.
 * Unknown keys fall back to the world average and say so, rather than failing.
 */
export function intensityFor(key: string, custom?: number): { g: number; source: string; fallback: boolean } {
  if (key === 'custom') {
    if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 0) {
      return { g: custom, source: 'Supplied by the label author', fallback: false };
    }
    return { g: WORLD_AVERAGE.g, source: `${WORLD_AVERAGE.source} (no custom value given)`, fallback: true };
  }
  const z = zone(key);
  if (z) return { g: z.g, source: z.source, fallback: false };
  return { g: WORLD_AVERAGE.g, source: `${WORLD_AVERAGE.source} (unknown grid "${key}")`, fallback: true };
}

export const GRID_SOURCES = data.sources;
