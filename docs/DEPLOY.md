# Deploying the permit form

The site is static. It is built with Vite and published to GitHub Pages at
https://katuur.github.io/permit-form/ (base path `/permit-form/`).

## What the workflow does

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`:

1. `npm ci`
2. `npm run typecheck`, `npm run lint`, `npm test` (Vitest)
3. `npm run build` (writes `dist/`)
4. `npx playwright install --with-deps chromium`, then `npm run test:e2e` (traces off)

On a push to `main` only, a second job (`deploy`) takes the built `dist/`, copies
`old-prototype/` into `dist/old-prototype/` (so
https://katuur.github.io/permit-form/old-prototype/ keeps working), adds
`.nojekyll`, and publishes it with the GitHub Actions Pages deployment
(`actions/upload-pages-artifact` + `actions/deploy-pages`).

## One-time switch Jac must make when this is merged

Today the repository's Pages site is served **from the `main` branch root**
(the single-file prototype `index.html`). After this branch is merged:

1. Open the repository on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, choose **GitHub Actions**
   (instead of "Deploy from a branch").
3. Re-run the latest `CI` workflow on `main` (Actions tab → CI → Re-run all jobs),
   or push any commit to `main`.

Until the source is switched, Pages keeps serving the branch root, which after
the merge contains the Vite source `index.html` (it will not work there,
because it needs to be built). So switch the source in the same sitting as the merge.

## Where things live

| Path | Built into the site? | Notes |
|---|---|---|
| `index.html`, `src/` | yes | the new app |
| `public/data/parcels.json`, `public/data/address-index.json` | yes, at `/permit-form/data/` | copies of `data/`; refresh with `npm run data:sync` after re-running `scripts/build-parcels.py` (a unit test fails if the copies drift) |
| `old-prototype/` | yes, copied by the deploy job | earlier address-first prototype |
| `legacy/index.html` | no | the previous single-file prototype, kept for reference |
| `data/`, `research/`, `scripts/` | no | source data and research |

## Running locally

```sh
npm install
npm run dev          # http://localhost:5173/permit-form/
npm test             # unit tests
npm run build && npm run preview
npm run test:e2e     # builds, serves dist on :4173, runs Playwright
```

Locally, Playwright uses the Chromium already installed in the environment. If
`@playwright/test` and the installed browser ever disagree, run
`PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e`.
