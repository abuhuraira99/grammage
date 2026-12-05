# Contributing

Thanks for helping. Grammage is small on purpose, so a short checklist covers most changes.

## Set up

```bash
npm install
npm run dev          # Vite dev server for the app, http://localhost:5173
npm run preview      # Worker and app together, http://127.0.0.1:8787 (run npm run build first)
```

## Before opening a pull request

```bash
npm run check        # svelte-check and the Worker's TypeScript
npm test             # engine unit tests
npm run test:e2e     # Playwright across Chromium, Firefox, WebKit and two phones
```

## Ground rules

- Every coefficient needs a public source in `src/lib/engine/coefficients.ts`. Values that are only reasonable defaults must be marked `illustrative` so the label shows them as estimates.
- Offsets, RECs and PPAs never touch the SCI calculation. They belong in `claims.ts`.
- Keep the bundle light. The landing bundle is about 60 kB gzipped and new dependencies need a reason.
- Grid data is regenerated with `npm run data` from the CSVs in `data/raw`. Update `data/raw/SOURCES.md` when you add a source.
