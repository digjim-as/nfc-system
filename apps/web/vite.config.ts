import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/nfc-system/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
