// Custom Jest transformer built directly on @babel/core.
//
// Why not `babel-jest`? There is no lockfile in this repository, so installs
// resolve `babel-jest@29.0.3` -> `babel-preset-jest@^29.0.2` to the latest
// 29.x release. Newer `babel-preset-jest` releases pull in
// `babel-preset-current-node-syntax`, which loads
// `@babel/plugin-syntax-import-attributes@7.29`. That plugin calls
// `api.assertVersion('^7.22.0 || ^8.0.0-0')`, but this project pins
// `@babel/core@7.20.2`, so every test file failed with:
//   Requires Babel "^7.22.0 || ^8.0.0-0", but was loaded with "7.20.2".
//
// This transformer applies the project's own Babel config (.babelrc) and does
// not inject `babel-preset-jest`. Jest still hoists `jest.mock()` calls itself,
// so test files behave the same. Once dependencies are upgraded (or a lockfile
// pins compatible Babel versions), this file can be removed and the transform
// in jest.config.js can point back to `babel-jest`.
// @babel/core is a declared devDependency; this file only runs as Jest tooling.
// eslint-disable-next-line import/no-extraneous-dependencies
const babel = require('@babel/core');

module.exports = {
  process(sourceText, sourcePath) {
    const result = babel.transformSync(sourceText, {
      filename: sourcePath,
      babelrc: true,
      // Same caller flags babel-jest passes, so Babel keeps CommonJS output
      // that Jest's module runtime can execute.
      caller: {
        name: 'babel-jest',
        supportsDynamicImport: false,
        supportsExportNamespaceFrom: false,
        supportsStaticESM: false,
        supportsTopLevelAwait: false,
      },
    });

    return {
      code: result ? result.code : sourceText,
      map: result ? result.map : null,
    };
  },
};
