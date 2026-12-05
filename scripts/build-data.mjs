// Builds src/lib/data/grid-annual.json from the raw CSVs in data/raw.
//
// Sources (both redistributable, see data/raw/SOURCES.md):
//   - Our World in Data / Ember: carbon intensity of electricity generation by country (CC BY 4.0)
//   - Google Cloud region-carbon-info: grid carbon intensity per GCP region, 2025 (Apache-2.0)
//
// Run with `npm run data`. The output is committed so the app never depends on these files at runtime.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const raw = (name) => readFileSync(join(root, 'data', 'raw', name), 'utf8');

/** Minimal CSV parser that handles quoted fields (OWID quotes names with commas). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

// Countries: keep the latest year per ISO3 code, and only years from 2020 on so stale rows never pose as current.
const owid = parseCsv(raw('owid-carbon-intensity-electricity.csv'));
const [owidHead, ...owidRows] = owid;
const iEntity = owidHead.indexOf('entity');
const iCode = owidHead.indexOf('code');
const iYear = owidHead.indexOf('year');
const iVal = owidHead.findIndex((h) => h.startsWith('co2_intensity'));
const latest = new Map();
for (const r of owidRows) {
  const code = r[iCode];
  if (!code) continue;
  const year = Number(r[iYear]);
  const value = Number(r[iVal]);
  if (!Number.isFinite(year) || !Number.isFinite(value)) continue;
  const prev = latest.get(code);
  if (!prev || year > prev.year) latest.set(code, { code, name: r[iEntity], year, g: value });
}
const countries = [...latest.values()]
  .filter((c) => c.year >= 2020)
  .map((c) => ({ ...c, g: Math.round(c.g * 10) / 10 }))
  .sort((a, b) => a.name.localeCompare(b.name));

// GCP regions.
const gcp = parseCsv(raw('gcp-region-carbon-2025.csv'));
const [, ...gcpRows] = gcp;
const gcpRegions = gcpRows
  .map((r) => ({
    id: r[0].trim(),
    // The source spells São Paulo with a macron (ā); fix it so the label prints the real name.
    location: r[1].trim().replace('Sāo', 'São'),
    cfe: Number(r[2]),
    g: Math.round(Number(r[3]) * 10) / 10,
  }))
  .filter((r) => r.id && Number.isFinite(r.g));

const out = {
  generated: new Date().toISOString().slice(0, 10),
  sources: {
    countries: {
      name: 'Our World in Data, based on Ember and the Energy Institute',
      dataset: 'Carbon intensity of electricity generation',
      url: 'https://ourworldindata.org/grapher/carbon-intensity-electricity',
      license: 'CC BY 4.0',
      unit: 'gCO2e/kWh (lifecycle, generation-based annual average)',
    },
    gcp: {
      name: 'Google Cloud region carbon data (Electricity Maps grid data)',
      dataset: 'region-carbon-info, 2025',
      url: 'https://github.com/GoogleCloudPlatform/region-carbon-info',
      license: 'Apache-2.0',
      unit: 'gCO2e/kWh (location-based annual average for the grid zone)',
    },
  },
  countries,
  gcp: gcpRegions,
};

writeFileSync(join(root, 'src', 'lib', 'data', 'grid-annual.json'), JSON.stringify(out));
console.log(`grid-annual.json: ${countries.length} countries, ${gcpRegions.length} GCP regions`);
