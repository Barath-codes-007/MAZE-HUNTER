import { defineConfig } from 'vite';

export default defineConfig({
  base: '/MAZE-HUNTER/',
  server: {
    port: 5173,
    host: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
