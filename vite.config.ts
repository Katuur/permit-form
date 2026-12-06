import { defineConfig } from 'vite';

// The site is served from https://katuur.github.io/permit-form/, so every asset
// URL is prefixed with /permit-form/. public/ (including public/data/*.json) is
// copied into dist/ as is. legacy/ and old-prototype/ are not part of the build:
// the Pages deploy job copies old-prototype/ into dist/ separately.
export default defineConfig({
  base: '/permit-form/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
  },
});
