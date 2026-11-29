/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base './' damit die App auch unter einem Unterpfad (GitHub Pages) läuft
export default defineConfig({
  base: './',
  plugins: [svelte()],
  // three.js ist groß; ein Paket für alles reicht für die Offline-App
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['src/**/*.test.ts'] },
});
