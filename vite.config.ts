import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // File events don't reliably cross a Docker bind mount on macOS, so the dev container polls.
  server: process.env.VITE_POLL ? { watch: { usePolling: true, interval: 300 } } : undefined,
  test: {
    environment: 'node',
  },
});
