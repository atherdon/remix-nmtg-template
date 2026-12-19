# Architecture

This document describes how `atherdon/remix-nmtg-template` is laid out and how
it builds today. Everything below was checked against the files in the
repository (and, where noted, against its git history). It complements
`README.md`; nothing in the README is changed or moved.

> Despite the "remix" in the repository name, this is **not** a Remix
> application: there is no Remix dependency, no route folder and no root
> TypeScript config.

## 1. High-level picture

The repository holds two unrelated layers:

| Layer | Location | State |
| --- | --- | --- |
| React component library template (Rollup + Babel) | repository root + `src/` | Skeleton. The build works but produces **empty bundles**, because the entry point only contains comments. |
| Plain JS/TS "No More To-Go" (nmtg) email template sources | `js version/` | Legacy snapshot of seven small libraries that generate MailerLite-style HTML strings. Not wired into the root build. |

The root tooling comes from `LLazyEmail/template-react-email-template`
(the `repository`, `bugs` and `homepage` fields in `package.json` still point
there), and the package name is the placeholder `*-email-components-template`.

## 2. Repository layout

```
.
├── .babelrc                 Babel presets/plugins (see §3.2)
├── .eslintrc / .eslintignore  ESLint (airbnb config)
├── .gitignore               build/ is NOT ignored (only build/Release)
├── .gitpod.yml              Gitpod: npm install && npm run build, then npm run start
├── .npmignore               excludes src/, tests, stories, configs from the tarball
├── .nvmrc                   16.17.0
├── .storybook/main.js       Storybook 6 stories glob: ../src/**/*.stories.jsx
├── commitlint.config.js     @commitlint/config-angular
├── jest.config.js           Jest 29 config (references setupTests.js, see §5)
├── LICENSE                  MIT, (c) 2022 LLazyEmail
├── package.json             scripts, dependencies (no lockfile committed)
├── renovate.json            extends config:base
├── rollup.config.js         build configuration (see §3)
├── README.md
├── src/                     React skeleton (see §4)
└── js version/              legacy plain JS/TS template sources (see §6)
```

There is no committed `package-lock.json`, so `npm ci` cannot be used.

## 3. Build pipeline (React / Rollup / Babel)

### 3.1 Rollup configuration (`rollup.config.js`)

- **Input:** `INPUT_FILE_PATH = 'src/index.js'`.
- **UMD global name:** `OUTPUT_NAME = 'Example'`.
- **Outputs:** three bundles, with file names taken from `package.json`:

| `package.json` field | File | Rollup format | External modules |
| --- | --- | --- | --- |
| `browser` | `build/index.js` | `umd` | `react`, `react-dom`, `prop-types` |
| `main` | `build/index.cjs.js` | `cjs` | the three above **plus** `@babel/runtime` (regex) |
| `module` | `build/index.esm.js` | `es` | the three above **plus** `@babel/runtime` (regex) |

- **Globals** (for UMD): `react → React`, `react-dom → ReactDOM`, `prop-types → PropTypes`.
- **Plugins**, in order:
  1. `rollup-plugin-postcss` with `extract: true` and `autoprefixer` (would write `build/index.css`; no CSS is imported today, so no CSS file is produced).
  2. `@rollup/plugin-babel` with `babelHelpers: 'runtime'`, excluding `node_modules/**`.
  3. `@rollup/plugin-node-resolve` with `browser: true`; `resolveOnly` deliberately skips `react`, `react-dom` and `prop-types`.
  4. `@rollup/plugin-commonjs`.
  5. `rollup-plugin-filesize` (prints bundle sizes).

`extensions` (`.js`, `.jsx`) is declared but not used by any plugin.

Because `src/index.js` contains only commented-out `import` lines, Rollup
reports `(!) Generated an empty chunk` three times. The observed output on
Node 24 is:

| File | Size | Content |
| --- | --- | --- |
| `build/index.js` | 138 B | UMD wrapper: `(function (factory) { typeof define === 'function' && define.amd ? define(factory) : factory(); })((function () { 'use strict'; }));` |
| `build/index.cjs.js` | 15 B | `'use strict';` |
| `build/index.esm.js` | 1 B | a single newline |

### 3.2 Babel (`.babelrc`)

- Default: `@babel/preset-env` with `"modules": false` (Rollup handles modules)
  and `@babel/preset-react`; plugin `@babel/plugin-transform-runtime`; ignores
  `node_modules/**`.
- `env.test`: `@babel/preset-env` **with** module transformation (so Jest can
  `require` ESM/JSX sources) and `@babel/preset-react`.

The `@babel/runtime` helpers are therefore left as external imports in the CJS
and ESM bundles and inlined/expected as globals only for UMD.

### 3.3 Package contents

`package.json` publishes only `"files": ["build"]`. `npm pack --dry-run`
currently produces 6 files: `LICENSE`, `README.md`, `package.json`,
`build/index.js`, `build/index.cjs.js`, `build/index.esm.js`. The declared
`style` entry `build/index.css` is not produced (see §3.1).

`react`, `react-dom` and `prop-types` are **peer** dependencies. Runtime
dependencies are `@babel/runtime`, `react-email-components-table`,
`react-email-components-typography` and
`react-emails-components-miscellaneous` (none of them is imported from `src/`
today).

### 3.4 Installing dependencies

Plain `npm install` fails on Node 22/24: `react-test-renderer@18.2.0` needs
`react@^18.2` while React resolves to 16.14.0, and the native `fibers`
package needs a node-gyp build. This works (verified locally):

```
npm install --legacy-peer-deps --ignore-scripts --no-audit --no-fund
npm run build
```

## 4. `src/`: React component skeleton

```
src/
├── index.js                                   library entry (comments only)
├── Typography                                 0-byte FILE, not a folder
├── Interior/
│   ├── src/readme.md                          "---"
│   └── Layouts/
│       ├── ContentLayout/ContentLayout.jsx    import React; commented-out component
│       ├── ContentLayout/readme.md            "---"
│       ├── Feature/Feature.jsx                import React; commented-out component
│       ├── Feature/readme.md                  "---"
│       ├── Features/readme.md                 "---"
│       ├── HeroUnit/HeroUnit.jsx              import React; commented-out component
│       ├── HeroUnit/readme.md                 "---"
│       ├── MiscLayout/readme.md               "---"
│       └── SocialMediaLayout/SocialMediaLayout.jsx  contains only "---"
├── Sections/readme.md                         "---"
└── Template/
    ├── readme.md                              "---"
    └── HeadStyles/HeadStyles.jsx              the only implemented component
```

### 4.1 Entry point

`src/index.js` lists the intended public API as comments:

```js
// import ContentLayout
// import FooterLayout
// import HeaderLayout
// import HeroLayout
// import ProductLayout

// import Logo
// import Typography
```

Note that this planned layout (`FooterLayout`, `HeaderLayout`, `HeroLayout`,
`ProductLayout`, `Logo`) matches the sketch in `README.md` but not the folders
that actually exist under `src/Interior/Layouts/` (`ContentLayout`, `Feature`,
`Features`, `HeroUnit`, `MiscLayout`, `SocialMediaLayout`).

### 4.2 Component hierarchy (intended vs. actual)

There is no runtime component tree yet, because nothing imports anything.
The folder structure suggests this intended grouping:

```
Template (email document shell)
├── HeadStyles            ← implemented: <style> via dangerouslySetInnerHTML
├── Interior
│   └── Layouts
│       ├── HeroUnit
│       ├── ContentLayout
│       ├── Feature(s)
│       ├── SocialMediaLayout
│       └── MiscLayout
├── Sections
└── Typography            ← empty file
```

`HeadStyles` renders a `Fragment` containing a single empty `<style>` element
whose CSS is injected with `dangerouslySetInnerHTML={{ __html: ... }}`. It is
not exported from `src/index.js`, so it is not part of any bundle.

## 5. npm scripts

Verified against `package.json` and run locally where noted.

| Script | Command | Status / notes |
| --- | --- | --- |
| `build` | `npx rollup -c` | ✅ works; writes the three empty bundles in §3.1 |
| `prepare` | `npm run build` | runs on install unless `--ignore-scripts` is used |
| `start` | `npm run build -- -w` | Rollup watch mode |
| `is-build-es5` | `npx es-check es5 './build/**/*.!(esm).js'` | ✅ passes (checks `index.js` and `index.cjs.js`; the ESM bundle is excluded on purpose) |
| `lint` | `npx eslint --ext .js,.jsx .` | ❌ fails (many errors, including files in `js version/`) |
| `test` | `npx jest --coverage` | ❌ fails on `main`: `setupFilesAfterEnv` points to `<rootDir>/setupTests.js`, which does not exist |
| `storybook` | `npx start-storybook -p 6006` | no `*.stories.jsx` files exist under `src/` |
| `deploy-storybook-ci` | `npx storybook-to-ghpages --ci` | Storybook publishing |
| `codecov` | `npx codecov` | coverage upload |
| `commitmsg` | `npx commitlint -e $GIT_PARAMS` | husky commit-msg hook (angular convention) |
| `gc` | `commit` | not a real command; looks like a leftover alias |
| `semantic-release` | `npx semantic-release` | release automation |
| `travis-deploy-once` | `npx travis-deploy-once` | legacy Travis helper |

## 6. `js version/`: legacy plain JS/TS template sources

`js version/` is kept as-is for reference. **Nothing in this PR deletes or
moves it.**

### 6.1 What it is

It is a snapshot of an earlier, non-React implementation of the No More To-Go
weekly email. Instead of React components it is built from TypeScript/JavaScript
functions that return **HTML strings** (MailerLite table-based markup), which
are concatenated into a full email document.

Git history shows how it arrived: commit `4ad0043` ("importing stuff from plain
repository", 2023-03-02) added the seven libraries, each with its own
`package.json`, `tsconfig*.json` and in some cases `yarn.lock`, i.e. they were
once separate packages in a workspace. Commit `281ea85` (same day) then removed
those per-library `package.json`, `tsconfig*.json` and `yarn.lock` files,
leaving only the sources.

### 6.2 The seven libraries

| Folder | Former package name (from history) | Files | Role (from its `src/index.ts` exports) |
| --- | --- | --- | --- |
| `display/` | `@template/display` | 18 | Assembles the email: exports `headHTMLString`, `contentHTMLString`, `BodyHTMLString`, `footerHTMLString`, `MainHTMLTemplate` built by `src/methods/*` from `src/content/*` data. `display/old/` holds two older drafts. |
| `html-typography-tags/` | `@template/html-typography-tags` | 14 | Low-level HTML tag helpers: button, div, image, image link, italic, link, list, list item, paragraph, strong. Its `index.ts` also runs `console.log` demos at import time. |
| `inner/` | `@template/inner` | 31 | Inner content blocks: header/top panel ("view in browser", logo), content container, instructions, static content, support section (Amazon Fresh), line block. |
| `layout-weekly/` | `nmtg-layout-weekly` | 16 | Weekly menu and recipe layouts (`recipesContainerComponent`, `WeeklyMenuContainerComponent`), including two `.jsx`-style `REACT.js` React wrappers. |
| `nmtg-typo/` | `nmtg-template-mailerlite-typography` | 8 | Typography blocks: `heading`, `renderSubHeading`, `spanHeadingBlock`, `separatorComponent`, `br`. |
| `outer/` | `@template/outer` | 29 | Document shell: `headComponent` (meta tags, Outlook conditional comments, styles), `bodyComponent`, `mainComponent` (full `<!DOCTYPE html>` document), `footerComponent` (address, social, unsubscribe). |
| `write/` | `@template/write` | 11 | Output step: `00_head` … `05_main` / `05_top` take rendered strings from `display` and pass them to `writeFileParticle` in `utils.js`, which calls `writingFile` from `markup-generator`. |

Each library also has a generated Nx-style placeholder `src/lib/<name>.ts`
(a function returning the library name) and a matching `.spec.ts`.

### 6.3 How the pieces fit (intended data flow)

```
html-typography-tags / nmtg-typo   (tags, headings, buttons)
        │
        ├──► inner            (header, content, instructions, support blocks)
        ├──► layout-weekly    (recipes, weekly menu)
        └──► outer            (head, body, main document, footer)
                 │
                 ▼
              display         (methods/head, body, header, footer, main → full HTML strings)
                 │
                 ▼
              write           (writes nmtg-Head, nmtg-Footer, ... files via markup-generator)
```

### 6.4 Why it does not build here

The sources still import each other by **bare package names** that are not
dependencies of the root `package.json` and are not installed:
`inner`, `outer`, `display`, `html-typography-tags`, `typo`, `utils`,
`nmtg-template-mailerlite-typography`, `nmtg-template-mailerlite-inner`,
`nmtg-template-mailerlite-outertemplate`, `@template/html-typography-tags`,
`markup-generator`, plus third-party `ow` and `stringify-attributes`.
There are also relative imports to files that are not in the snapshot (for
example `./Errors`, `../../createComponentUniversal`,
`../../node_modules/stringify-attributes`). A few files (`outer/.../App.js`,
`layout-weekly/.../REACT.js`) use JSX.

If it is ever revived, the per-library manifests can be recovered from git:
`git show 4ad0043:"js version/<library>/package.json"`.

## 7. Build-output and package-integrity tests

`scripts/test/build-output.test.mjs` is a zero-dependency `node:test` suite
that checks the invariants described above: package entry points, the three
Rollup bundles and their formats, ES5 syntax of the non-ESM bundles, tarball
contents, source invariants of `src/`, and the continued presence of the seven
`js version/` libraries. It runs in CI through
`.github/workflows/build-output-tests.yml`. See `scripts/test/README.md`.
