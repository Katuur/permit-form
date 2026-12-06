# West Vancouver Permit Hub: application form (test build)

A test build of the District of West Vancouver building and trade permit
application form. It is not an official District of West Vancouver service.
Nothing typed into it is sent anywhere: answers stay in the tester's own
browser, and "submit" produces a downloadable application package. Please don't
enter real personal information.

- Live test page: https://katuur.github.io/permit-form/
- Stack: Vite + TypeScript (strict), Vitest, Playwright, GitHub Actions → GitHub Pages.
  See `docs/DEPLOY.md` (including the one-time Pages source switch).
- Rules: `docs/RULES-CONTRACT.md` and `src/rules/contract.ts` specify what the
  form requires for each answer, row by row against
  `research/requirements-matrix.md`.
- Parcel data: `data/parcels.json` and `data/address-index.json` (built by
  `scripts/build-parcels.py`; copied to `public/data/` by `npm run data:sync`),
  loaded and searched by `src/data/parcels.ts`. No owner names.
- `legacy/index.html`: the previous single-file prototype (not built or served).
- `old-prototype/`: the earlier address-first prototype, still served at
  https://katuur.github.io/permit-form/old-prototype/

```sh
npm install
npm run dev        # http://localhost:5173/permit-form/
npm run typecheck && npm run lint && npm test && npm run build
npm run test:e2e
```
