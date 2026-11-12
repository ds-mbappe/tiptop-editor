import { defineConfig } from 'vitest/config'

// Tests only. Kept apart from vite.config.ts so the library build is untouched.
// Two forks at most: this box shares its RAM with an Android emulator.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    pool: 'forks',
    poolOptions: { forks: { maxForks: 2, minForks: 1 } },
    css: false,
  },
})
