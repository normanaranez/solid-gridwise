import { defineConfig } from 'vite';

export default defineConfig({ build: { outDir: 'dist-plain', rolldownOptions: { input: 'plain.html' } } });
