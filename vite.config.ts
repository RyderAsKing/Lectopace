import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { target: 'es2022', license: { fileName: 'licenses.md' }, chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});
