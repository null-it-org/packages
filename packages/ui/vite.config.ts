/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import pkg from './package.json' with { type: 'json' };

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  build: {
    lib: {
      entry: path.resolve(import.meta.dirname, './src/index.ts'),
      formats: ['es'],
      fileName: 'index',
      cssFileName: 'style',
    },
    rolldownOptions: {
      external: id =>
        [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)].some(
          dep => id === dep || id.startsWith(`${dep}/`),
        ),
    },
  },
  // Lazily imported, so Vite doesn't find it up front and would reload in the middle of a test run
  optimizeDeps: {
    include: [
      '@inertiajs/vue3',
      '@tanstack/vue-table',
      'laravel-precognition-vue-inertia',
      'highlight.js/lib/common',
      'highlight.js/lib/core',
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
        },
      },
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({
            configDir: path.join(import.meta.dirname, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            // addon-vitest doesn't apply viewports with Vitest 5, and the default is below Tailwind's `sm` breakpoint
            viewport: { width: 1280, height: 720 },
            provider: playwright({}),
            instances: [
              {
                browser: 'chromium',
              },
            ],
          },
        },
      },
    ],
  },
});
