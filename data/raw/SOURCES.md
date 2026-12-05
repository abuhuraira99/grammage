# Raw data sources

These files are inputs to `scripts/build-data.mjs`, which writes `src/lib/data/grid-annual.json`. The app only reads the generated JSON.

| File | Source | License | Retrieved |
|---|---|---|---|
| `owid-carbon-intensity-electricity.csv` | [Our World in Data: Carbon intensity of electricity generation](https://ourworldindata.org/grapher/carbon-intensity-electricity), based on Ember and the Energy Institute Statistical Review of World Energy | CC BY 4.0 | 2026-12-06 |
| `gcp-region-carbon-2025.csv` | [GoogleCloudPlatform/region-carbon-info](https://github.com/GoogleCloudPlatform/region-carbon-info), `data/yearly/2025.csv` (grid data from Electricity Maps) | Apache-2.0 | 2026-12-06 |

Live data is fetched at request time by the Worker and is not stored here:

| Zone | Source | License |
|---|---|---|
| Great Britain, national and 14 regions | [National Energy System Operator Carbon Intensity API](https://carbonintensity.org.uk/) | CC BY 4.0 |
| 15 European countries | [Fraunhofer ISE Energy-Charts API](https://api.energy-charts.info/) | CC BY 4.0 |
