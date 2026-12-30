import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { publicSettings } from './community/publicSettings';

const revision = process.env.VCS_REF || process.env.GITHUB_SHA || 'Unknown';
const packageVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  .version as string;
const buildInfo = { revision, version: revision === 'Unknown' ? 'Local' : packageVersion };

export default defineConfig(({ mode }) => ({
  envPrefix: [],
  define: { __ADMIN_BUILD__: JSON.stringify(buildInfo), ...publicSettings(mode) },
  plugins: [
    react(),
    {
      name: 'distribution-notices',
      apply: 'build',
      generateBundle() {
        for (const fileName of [
          'LICENSE.txt',
          'THIRD_PARTY_LICENSES.txt',
          'THIRD_PARTY_NOTICES.md',
        ]) {
          this.emitFile({
            type: 'asset',
            fileName,
            source: readFileSync(new URL(fileName, import.meta.url)),
          });
        }
      },
    },
    {
      name: 'admin-build-info',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'build-info.json',
          source: JSON.stringify(buildInfo),
        });
      },
      configureServer(server) {
        server.middlewares.use('/build-info.json', (_request, response) => {
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(buildInfo));
        });
      },
    },
  ],
  cacheDir: `node_modules/.vite-${mode}`,
  server: { host: 'localhost', port: 5176, strictPort: true },
  build: {
    sourcemap: false,
    ...(mode === 'static-web-apps' && { assetsDir: 'admin-assets' }),
  },
}));
