/// <reference types='vitest' />
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';
import { breakpointsToSassMap } from './src/shared/config/breakpoints';

const apiProxy = {
  '/api': {
    target: `http://localhost:${process.env.API_PORT ?? 3000}`,
    changeOrigin: true,
  },
};

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/web',
  ssr: {
    // Vitest otherwise loads this package with its own React Router,
    // so useTypedSearchParams cannot see the app router.
    noExternal: ['react-router-typesafe-routes'],
  },
  server: {
    port: 4200,
    host: 'localhost',
    proxy: apiProxy,
  },
  preview: {
    port: 4300,
    host: 'localhost',
    proxy: apiProxy,
  },
  resolve: {
    // Reads the @/* alias from tsconfig.app.json, the single source of truth.
    tsconfigPaths: true,
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Breakpoints live in src/shared/config/breakpoints.ts; every SCSS file
        // gets them as `media.up(sm)` / `media.down(sm)`.
        additionalData: `@use "${resolve(
          import.meta.dirname,
          'src/shared/config/media',
        )}" as media with ($breakpoints: ${breakpointsToSassMap()});\n`,
      },
    },
  },
  plugins: [react({ jsxImportSource: '@emotion/react' }), nxReadySignal()],
  // Uncomment this if you are using workers.
  // worker: {
  //  plugins: [],
  // },
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  test: {
    name: '@practio/web',
    watch: false,
    globals: true,
    environment: 'jsdom',
    // Dates render in local time; pin it so a test means the same everywhere.
    env: { TZ: 'UTC' },
    setupFiles: ['src/test/setup.ts'],
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
