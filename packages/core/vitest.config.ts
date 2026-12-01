import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // The same pinned zone as the website's tests (frontend/vitest.config.ts).
    env: { TZ: 'Asia/Dhaka' },
  },
});
