/**
 * Tests are written in TypeScript (app/__tests__) and run on the compiled
 * JavaScript (build/__tests__): `npm test` compiles first.
 * https://jestjs.io/docs/configuration
 */
module.exports = {
  coverageProvider: 'v8',
  rootDir: './build/__tests__',
  testEnvironment: 'node'
}
