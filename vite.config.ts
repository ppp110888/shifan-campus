import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: { proxy: { '/api': 'http://127.0.0.1:18787' } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/components/**/*.{vue,tsx}'], reporter: ['text', 'json-summary'] },
  },
})
