import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { outDir: 'build' }, // the folder the existing Vercel project serves
  test: { environment: 'jsdom', globals: true },
});
