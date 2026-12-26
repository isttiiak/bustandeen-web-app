export default {
  testEnvironment: 'node',
  // Tests are plain ESM .js files but import TypeScript sources with .js
  // specifiers (NodeNext style). Map the .js suffix back to the extensionless
  // path so jest resolves the .ts file, and compile it with ts-jest in ESM mode.
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    // Transactions need a replica set: every test's MongoMemoryServer.create()
    // becomes a one-node replica set (audit P0-5).
    '^mongodb-memory-server$': '<rootDir>/tests/support/mongoMemoryReplSetShim.js',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true }],
  },
  roots: ['<rootDir>/tests'],
  verbose: true,
  // Increase default timeout to accommodate mongodb-memory-server binary download/startup
  testTimeout: 120000,
  // One worker, restarted once it passes 1.5 GB. A bare `npx jest` started 9
  // workers at about 3 GB each and froze a 16 GB Mac; the npm test script has
  // the same limits.
  maxWorkers: 1,
  workerIdleMemoryLimit: '1536MB',
  // Global setup after env is ready
  setupFilesAfterEnv: ['<rootDir>/tests/setupTests.js'],
};
