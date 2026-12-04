import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

const frontendDir = import.meta.dirname
const repoRoot = resolve(frontendDir, '..')

export default defineConfig({
  root: repoRoot,
  cacheDir: resolve(frontendDir, 'node_modules/.vite'),
  resolve: {
    alias: {
      '~': resolve(frontendDir, 'app'),
      '@': resolve(frontendDir, 'app'),
    },
  },
  test: {
    environment: 'node',
    testTimeout: 30000,
    setupFiles: [resolve(frontendDir, 'tests/setup.ts')],
    include: ['frontend/tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: resolve(frontendDir, 'coverage'),
      include: ['frontend/app/**/*.ts', 'frontend/shared/**/*.ts', 'frontend/server/**/*.ts'],
    },
  },
})
