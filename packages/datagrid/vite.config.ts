import solid from 'vite-plugin-solid';
import { defineConfig } from 'vitest/config';

// Two projects: the grid in a DOM, and the grid on a server (plain Node, Solid's server runtime, no DOM globals).
export default defineConfig({
  test: {
    projects: [
      {
        plugins: [solid()],
        test: {
          name: 'dom',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./tests/setup.ts'],
          include: ['tests/**/*.test.{ts,tsx}'],
          exclude: ['tests/ssr/**', 'tests/pack/**'],
        },
      },
      {
        plugins: [solid({ ssr: true, solid: { generate: 'ssr', hydratable: true } })],
        test: { name: 'ssr', environment: 'node', globals: true, include: ['tests/ssr/**/*.test.{ts,tsx}'] },
      },
    ],
  },
});
