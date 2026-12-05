/**
 * Starting points for a label. Each is a complete, synthetic system so a new user
 * sees every field filled in sensibly. They are examples, not measurements of any
 * real product, and the interface says so wherever they appear.
 */
import { COEFFICIENTS, HOURS_PER_MONTH } from '../engine/coefficients';
import type { ComputeComponent, Label } from '../engine/types';

/** Today's date in the user's own time zone, yyyy-mm-dd. */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export interface Template {
  id: string;
  title: string;
  summary: string;
  /** Paper stock the specimen card is printed on. */
  stock: 'pristine' | 'citrine' | 'vermilion' | 'mist';
  build: () => Label;
}

export function computeDefaults(partial: Partial<ComputeComponent> = {}): ComputeComponent {
  return {
    id: 'compute',
    kind: 'compute',
    name: 'Application servers',
    included: true,
    grid: 'aws:us-east-1',
    hosting: 'public-cloud',
    method: 'calculated',
    count: 4,
    hours: HOURS_PER_MONTH,
    tdpW: 51,
    utilization: 0.25,
    memoryGb: 16,
    pue: 1.15,
    embodiedKg: COEFFICIENTS.serverEmbodiedKg.value,
    lifespanYears: COEFFICIENTS.serverLifespanYears.value,
    hostShare: 0.125,
    ...partial,
  };
}

export const TEMPLATES: Template[] = [
  {
    id: 'api',
    title: 'Photo-sharing API',
    summary: 'REST API on AWS with object storage and a CDN. Weighed per request.',
    stock: 'pristine',
    build: () => ({
      v: 1,
      name: 'Photo-sharing API',
      org: 'Example Co.',
      date: today(),
      periodHours: HOURS_PER_MONTH,
      unit: { name: 'request', count: 120_000_000 },
      components: [
        computeDefaults({ id: 'api', name: 'API servers (8 vCPU each)', count: 12, utilization: 0.22 }),
        {
          id: 'objects',
          kind: 'storage',
          name: 'Photo storage, three replicas',
          included: true,
          grid: 'aws:us-east-1',
          hosting: 'public-cloud',
          terabytes: 120,
          media: 'hdd',
          pue: 1.15,
          embodiedKgPerTb: COEFFICIENTS.storageEmbodiedKgPerTb.value,
          lifespanYears: 4,
        },
        {
          id: 'cdn',
          kind: 'network',
          name: 'CDN egress',
          included: true,
          grid: 'country:OWID_WRL',
          hosting: 'public-cloud',
          gigabytes: 180_000,
          kwhPerGb: COEFFICIENTS.networkKwhPerGb.value,
        },
        {
          id: 'phones',
          kind: 'device',
          name: 'Customer phones',
          included: false,
          note: 'Excluded: app energy on phones is reported by the mobile team in its own label.',
          grid: 'country:OWID_WRL',
          hosting: 'customer-device',
          activeHours: 2_000_000,
          powerW: 2.5,
          embodiedKg: COEFFICIENTS.phoneEmbodiedKg.value,
          lifespanYears: 3,
          dailyUseHours: 4,
        },
      ],
    }),
  },
  {
    id: 'saas',
    title: 'Team workspace (SaaS)',
    summary: 'Web app in London with users’ laptops inside the boundary. Weighed per monthly active user.',
    stock: 'citrine',
    build: () => ({
      v: 1,
      name: 'Team workspace',
      org: 'Example Co.',
      date: today(),
      periodHours: HOURS_PER_MONTH,
      unit: { name: 'monthly active user', count: 25_000 },
      components: [
        computeDefaults({ id: 'web', name: 'Web and API tier', grid: 'gcp:europe-west2', count: 6, utilization: 0.18, pue: 1.09, tdpW: 51 }),
        computeDefaults({ id: 'db', name: 'PostgreSQL primary and replica', grid: 'gcp:europe-west2', count: 2, utilization: 0.35, pue: 1.09, tdpW: 102, memoryGb: 64, hostShare: 0.25 }),
        {
          id: 'laptops',
          kind: 'device',
          name: 'Users’ laptops while the app is open',
          included: true,
          grid: 'country:OWID_WRL',
          hosting: 'customer-device',
          activeHours: 500_000,
          powerW: 12,
          embodiedKg: COEFFICIENTS.laptopEmbodiedKg.value,
          lifespanYears: 4,
          dailyUseHours: 6,
        },
      ],
    }),
  },
  {
    id: 'inference',
    title: 'Model inference API',
    summary: 'GPU hosts in Iowa serving a language model. Weighed per 1,000 tokens.',
    stock: 'vermilion',
    build: () => ({
      v: 1,
      name: 'Model inference API',
      org: 'Example Co.',
      date: today(),
      periodHours: HOURS_PER_MONTH,
      unit: { name: '1,000 tokens', count: 2_400_000 },
      components: [
        computeDefaults({
          id: 'gpu',
          name: 'GPU hosts (8 accelerators each)',
          grid: 'gcp:us-central1',
          count: 4,
          utilization: 0.45,
          tdpW: 6300,
          memoryGb: 2048,
          pue: 1.09,
          embodiedKg: 3500,
          hostShare: 1,
        }),
      ],
    }),
  },
  {
    id: 'streaming',
    title: 'Lecture streaming',
    summary: 'Video platform in Frankfurt. Weighed per minute streamed.',
    stock: 'mist',
    build: () => ({
      v: 1,
      name: 'Lecture streaming',
      org: 'Example University',
      date: today(),
      periodHours: HOURS_PER_MONTH,
      unit: { name: 'minute streamed', count: 30_000_000 },
      components: [
        computeDefaults({ id: 'transcode', name: 'Transcoding and origin', grid: 'aws:eu-central-1', count: 10, utilization: 0.4 }),
        {
          id: 'egress',
          kind: 'network',
          name: 'Video delivery',
          included: true,
          grid: 'country:DEU',
          hosting: 'public-cloud',
          gigabytes: 1_125_000,
          kwhPerGb: COEFFICIENTS.networkKwhPerGb.value,
        },
        {
          id: 'viewers',
          kind: 'device',
          name: 'Students’ laptops',
          included: true,
          grid: 'country:DEU',
          hosting: 'customer-device',
          activeHours: 500_000,
          powerW: 15,
          embodiedKg: COEFFICIENTS.laptopEmbodiedKg.value,
          lifespanYears: 4,
          dailyUseHours: 6,
        },
      ],
    }),
  },
];

export function blankLabel(): Label {
  return {
    v: 1,
    name: '',
    date: today(),
    periodHours: HOURS_PER_MONTH,
    unit: { name: 'request', count: 1_000_000 },
    components: [computeDefaults()],
  };
}

/** The landing page's quick weigh: a small API, parameterised by three inputs. */
export function quickLabel(requestsPerMonth: number, servers: number, grid: string): Label {
  return {
    v: 1,
    name: 'Your service',
    date: today(),
    periodHours: HOURS_PER_MONTH,
    unit: { name: 'request', count: Math.max(1, requestsPerMonth) },
    components: [computeDefaults({ id: 'servers', name: 'Servers (8 vCPU each)', count: Math.max(1, servers), grid, utilization: 0.25 })],
  };
}
