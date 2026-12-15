import { defineConfig } from 'vitest/config'

// Settings for the automated tests (npm test).
export default defineConfig({
  test: {
    setupFiles: ['./tests/setup.js'], // runs before every test file
    fileParallelism: false, // one test file at a time: simpler, and plenty fast
    testTimeout: 20000,
    hookTimeout: 120000, // the first run downloads MongoDB, which can take a while
  },
})
