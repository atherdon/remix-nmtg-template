// Jest setup file, loaded through `setupFilesAfterEnv` in jest.config.js.
//
// This file was missing from the repository, so `npm test` stopped during
// configuration with:
//   Module <rootDir>/setupTests.js in the setupFilesAfterEnv option was not found.
//
// It is intentionally empty for now. The devDependencies include Enzyme and
// enzyme-adapter-react-16, but Enzyme cannot load on current Node versions
// (its cheerio dependency fails with ERR_PACKAGE_PATH_NOT_EXPORTED on Node 22),
// so no Enzyme adapter is registered here. Add shared setup (custom matchers,
// global mocks, ...) to this file when tests need it.
