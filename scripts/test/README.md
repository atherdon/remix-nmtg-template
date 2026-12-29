# scripts/test

Zero-dependency tests for the build output and package integrity of
`atherdon/remix-nmtg-template`. They use only Node.js built-ins
(`node:test`, `node:assert`, `node:fs`, `node:vm`, `node:child_process`),
so they do not use Jest, do not read `jest.config.js`, and need no change to
`package.json`. (`acorn`, which ships with the repo's dev dependencies, is
used for the ES5 parse when it is installed; otherwise a syntax-pattern check
is used.)

## Run

```sh
# No lockfile is committed, and plain "npm install" fails on peer deps / fibers.
npm install --legacy-peer-deps --ignore-scripts --no-audit --no-fund
npm run build
node --test scripts/test/*.test.mjs
```

If `build/` is missing, the build-output tests fail with a message asking you
to run `npm run build` first.

## What is checked (`build-output.test.mjs`)

| Area | Checks |
| --- | --- |
| `package.json` | `browser`/`main`/`module` point at `build/index.js`, `build/index.cjs.js`, `build/index.esm.js`; `files` is `["build"]`; React, ReactDOM and prop-types stay peer dependencies; `build` and `is-build-es5` scripts exist. |
| `rollup.config.js` | input is `src/index.js`; UMD/CJS/ES outputs map to the package entry points; React family is external. |
| `build/` | all three bundles exist; UMD wrapper and strict mode in `index.js`; `'use strict'` and no ESM syntax in `index.cjs.js`; no CommonJS/UMD wrappers in `index.esm.js`; React is not inlined; the non-ESM bundles parse as ES5; no unexpected source maps. |
| Tarball | `npm pack --dry-run --json --ignore-scripts` includes the bundles, `package.json`, `README.md`, `LICENSE`, and nothing from `src/`, `js version/` or `scripts/`. |
| `src/` | `src/index.js` still has only commented-out imports/exports (update this test and `docs/architecture.md` when real exports are added); `HeadStyles` is the `<style>` component; `src/Typography` is a file. |
| `js version/` | each of the seven legacy libraries (`display`, `html-typography-tags`, `inner`, `layout-weekly`, `nmtg-typo`, `outer`, `write`) still has its `src/index.ts`, i.e. the legacy sources are preserved. |

## CI

`.github/workflows/build-output-tests.yml` installs dependencies, builds and
runs these tests on pull requests and pushes to `main`.

See also `docs/architecture.md` for the full description of the build pipeline.

## Legacy outer email document tests

`scripts/test/legacy-outer-document.test.mjs` checks the legacy
`js version/outer/src/components/` email document: assembly and validation in
`mainComponent.ts`, head metadata and titles, and the social links panel.
It uses the installed `typescript` dev dependency to transpile only those
components, so it needs the dependencies installed but does not need a build.
The original legacy sources remain unchanged. Run these tests with:

```sh
node --test scripts/test/legacy-outer-document.test.mjs
```

The full `node --test scripts/test/*.test.mjs` command and the
`Build output tests` CI workflow also run them automatically.
