import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

const frontendDir = import.meta.dirname
const repoRoot = resolve(frontendDir, '..')

export default defineConfig({
  root: repoRoot,
  resolve: {
    alias: {
      '~': resolve(frontendDir, 'app'),
      '@': resolve(frontendDir, 'app'),
    },
  },
  test: {
    environment: 'node',
    setupFiles: [resolve(frontendDir, 'tests/setup.ts')],
    include: ['frontend/tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['frontend/app/**/*.ts'],
    },
  },
})
