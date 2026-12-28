# Next-cycle execution plan

This plan covers the next maintenance and development cycle for
`atherdon/remix-nmtg-template`. It is a documentation-only snapshot taken on
2026-12-29 at about 01:00 Kyiv time (UTC+2). This repository is a React and
Rollup email-template project, not a Remix application.

**Recommended outcome for this cycle:** make installs reproducible, put the
already-passing Jest tests into CI, enable dependency monitoring, and ship one
usable exported component. Keep the legacy `js version/` sources intact.

## 1. Current baseline

| Item                     | Verified state                                                                                                                                                                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default branch           | `main` at [`ffa540149489bce3dce71a20d44dbafbfc26878a`](https://github.com/atherdon/remix-nmtg-template/commit/ffa540149489bce3dce71a20d44dbafbfc26878a), merged 2026-12-21 09:45 Kyiv time (UTC+2)                                                       |
| Package                  | `*-email-components-template`, version `0.1.0`, MIT; `publishConfig.access` is `public` and the package is not marked `private`                                                                                                                          |
| Repository contents      | 166 tracked files; `src/` is mostly stubs, and `js version/` holds 127 files across seven legacy libraries                                                                                                                                               |
| Node                     | CI uses Node 22; local checks used Node 22.24.0 with npm 10.9.9; `.nvmrc` still says `16.17.0`                                                                                                                                                           |
| Lockfile                 | None committed, so `npm ci` is unavailable                                                                                                                                                                                                               |
| GitHub CI on this commit | [CI](https://github.com/atherdon/remix-nmtg-template/actions/runs/50754007769) succeeded; [Build output tests](https://github.com/atherdon/remix-nmtg-template/actions/runs/50754007676) succeeded                                                       |
| Open work                | 0 open pull requests, 0 open issues, and no closed issues                                                                                                                                                                                                |
| Dependabot               | The alerts API returned HTTP 403: "Dependabot alerts are disabled for this repository." This is not a report of zero alerts. Dependabot security updates and secret scanning are also disabled according to the repository settings returned by the API. |

Recent history: [#3](https://github.com/atherdon/remix-nmtg-template/pull/3)
added `docs/architecture.md` and the build-output tests,
[#1](https://github.com/atherdon/remix-nmtg-template/pull/1) added `AGENTS.md`
and CI, and [#2](https://github.com/atherdon/remix-nmtg-template/pull/2) fixed
the Jest setup. All three merged on 2026-12-21.

### Local verification

Dependencies were installed with the same command as CI:
`npm install --legacy-peer-deps --ignore-scripts --no-audit --no-fund`.
The install ran on Node 24.24.0 with npm 11.21.2, exited 0, and added 3,074
packages. It printed 90 deprecation-warning lines. No GitHub Packages
authentication was needed. The installed peers were React 16.14.0,
ReactDOM 16.14.0 and prop-types 15.8.1.

| Command                                                                                | Result                                                                                                                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                                                                        | Passed. Rollup warned `(!) Generated an empty chunk` three times. Output: `build/index.js` 138 bytes, `build/index.cjs.js` 15 bytes, `build/index.esm.js` 1 byte.               |
| `npm run is-build-es5`                                                                 | Passed.                                                                                                                                                                         |
| `node --test scripts/test/*.test.mjs`                                                  | 25 passed, 0 failed, 0 skipped.                                                                                                                                                 |
| `npm test -- --runInBand`                                                              | 1 suite, 5 tests passed. Coverage: 84.21% statements, 79.16% branches, 100% functions, 100% lines.                                                                              |
| `npm run lint`                                                                         | Failed: 528 problems, 521 errors and 7 warnings. ESLint marked 408 errors as fixable with `--fix`.                                                                              |
| `./node_modules/.bin/eslint --ext .js,.jsx src tests`                                  | Failed: 26 problems, 25 errors and 1 warning, all in `src/`. `tests/` is clean.                                                                                                 |
| Manual Jest run over all 12 legacy test files in `js version/`                         | Failed before executing tests: 12 of 12 suites failed to load, 0 tests ran. These files are excluded from the normal Jest run by `jest.config.js`.                              |
| `./node_modules/.bin/prettier --check README.md AGENTS.md docs scripts/test/README.md` | Failed for `README.md`, `docs/architecture.md` and `scripts/test/README.md`; `AGENTS.md` passed. Prettier 2.3.0 is only a transitive dependency; there is no formatting script. |
| `npm audit --json`                                                                     | 185 vulnerable packages: 10 critical, 88 high, 67 moderate, 20 low.                                                                                                             |
| `npm audit --omit=dev --json`                                                          | 0 vulnerabilities reported for the production dependency tree.                                                                                                                  |

Lint breakdown: `js version/` has 492 errors and 6 warnings across 24 files,
including 216 `linebreak-style` errors; `src/` has 25 errors and 1 warning
across 6 files; `rollup.config.js` has 4 errors. The single `src/` warning is
`react/no-danger` for the `dangerouslySetInnerHTML` style block in
`src/Template/HeadStyles/HeadStyles.jsx`.
`src/Interior/Layouts/SocialMediaLayout/SocialMediaLayout.jsx` contains only
`---`, which ESLint reports as a parsing error.

The legacy tests failed because of missing modules (for example `typo` and
`../src/components/recipeComponent`) and because Jest has no TypeScript
transform configured.

Not run locally: Storybook, watch mode, publishing, deployment and coverage
upload. There is no typecheck script and no root `tsconfig.json`.

### Audit details

All 185 audit findings are in the development tree. Critical findings include
`@storybook/storybook-deployer`, `webpack`, `tar`, `request`,
`cross-spawn`, `form-data`, `websocket-driver`, `git-up`, `git-url-parse`
and `parse-url`. npm reports no available fix for
`@storybook/storybook-deployer`, `git-up`, `git-url-parse` and `parse-url`.
Some suggested fixes are non-major: `rollup` 2.80.0, `postcss` 8.5.35 and
`sass-loader` 13.3.3. Other suggestions are major upgrades or downgrades, so do
not run a blanket `npm audit fix --force`.

### Remote branches

| Branch                                     | Head      | Relation to `main` | History                                                                                |
| ------------------------------------------ | --------- | ------------------ | -------------------------------------------------------------------------------------- |
| `chore/bump-markup-generator-4`            | `8e68e3d` | 0 ahead, 7 behind  | No PR was ever opened for this branch. Last commit 2023-03-16 21:01 Kyiv time (UTC+2). |
| `ci/add-agents-and-ci-workflow`            | `f705e51` | 0 ahead, 6 behind  | Merged in #1.                                                                          |
| `docs/architecture-and-build-output-tests` | `7568ae4` | 0 ahead, 5 behind  | Merged in #3.                                                                          |
| `fix/jest-test-setup`                      | `f3ffadd` | 0 ahead, 6 behind  | Merged in #2.                                                                          |

All four branches are ancestors of `main` and contain no unique commits.
Automatic deletion of merged head branches is disabled. Leave these branches
alone unless Arthur approves cleanup.

## 2. Ordered merge plan for open pull requests

There were **no open pull requests** at the time of this snapshot, so there are
no conflicting, failing or stale open PRs and no overlapping changed files.

1. Merge this documentation-only plan first, after review. It adds only
   `docs/plans/next-cycle-execution-plan.md`.
2. Then open and merge the milestones below in the suggested order.

If new PRs appear before this plan merges, recheck their changed files. Put
changes that touch the same files into one PR, and add a "merge after #N" note
to any dependent PR. Merge only when CI is green and the repository's required
approvals are present.

## 3. Auto-rebase and workflow baseline

- **Auto-rebase: none.** `main` has neither a `LLazyEmail/pr-rebase` caller nor
  a `LLazyEmail/documentation-actions@v2` caller. Add the current shared
  workflow, `LLazyEmail/pr-rebase/.github/workflows/reusable-auto-rebase.yml`,
  following the caller in `LLazyEmail/template-runtime-display`.
- **CI:** `.github/workflows/ci.yml` installs dependencies, builds and checks
  ES5 output on Node 22. `.github/workflows/build-output-tests.yml` repeats the
  install and build, then runs the build-output tests. Both run on pull
  requests and pushes to `main`, and both use read-only `contents` permissions.
- **Gaps:** neither workflow runs Jest or ESLint. Both use floating
  `actions/checkout@v4` and `actions/setup-node@v4` tags.
- **Dependency updates:** `renovate.json` extends `config:base`, but no
  Renovate PR exists in the repository history. There is no
  `.github/dependabot.yml`.
- **Review and protection:** `main` is not protected and has no active branch
  rulesets. There is no CODEOWNERS file or pull request template.
- **Releases:** there is no publishing workflow. `semantic-release` exists only
  as an npm script. The package name is still a placeholder, and the
  `repository`, `bugs` and `homepage` fields point to
  `LLazyEmail/template-react-email-template`.
- **Developer setup:** `.gitpod.yml` runs a plain `npm install`, which the
  repository docs say fails because of peer-dependency conflicts and the native
  `fibers` build.

## 4. Next-cycle milestones

Each milestone is one small draft PR. Update the relevant existing documentation
in the same PR, keeping existing README content in place. Do not delete legacy
or placeholder files; if a later PR proposes removal, explain what the code did,
what replaces it and how to recover it. Never commit generated `build/` output.

### M1. Correct the stale agent and architecture documentation

- **Files:** `AGENTS.md`, `docs/architecture.md`, `README.md`.
- **Change:** update the statements that `setupTests.js` is missing and that
  `npm test` fails. #2 restored `setupTests.js` and added
  `tests/smoke.test.js`. Document the build-output test workflow in
  `AGENTS.md`, and add a link to this plan in an appended README section.
- **Acceptance:** both guides describe the passing Jest command, both CI
  workflows and the current lint baseline; existing README content remains.
- **Verify:** `npm test -- --runInBand && rg -n "setupTests|build-output-tests" AGENTS.md docs/architecture.md`

### M2. Run the passing Jest tests in CI

- **Files:** `.github/workflows/ci.yml`, `AGENTS.md`.
- **Change:** add `npm test -- --runInBand` after the build step. Do not make
  the currently failing full lint command a required check yet.
- **Acceptance:** every pull request runs the existing 5 Jest tests plus the
  existing build and ES5 checks.
- **Verify:** `npm run build && npm run is-build-es5 && npm test -- --runInBand`

### M3. Commit a lockfile and ignore generated build output

- **Files:** `package-lock.json`, `.gitignore`,
  `.github/workflows/ci.yml`, `.github/workflows/build-output-tests.yml`,
  `AGENTS.md`, `docs/architecture.md`.
- **Change:** generate and commit `package-lock.json` without changing
  declared dependency versions. Add `/build/` to `.gitignore`. Switch both
  workflows to `npm ci --legacy-peer-deps --ignore-scripts --no-audit --no-fund`.
  Keep the custom `jest.babel-transform.js`, which works around Babel
  incompatibilities.
- **Acceptance:** a fresh checkout installs from the lockfile; `build/` is
  ignored; all existing tests pass. Because this touches the same workflows as
  M2, either combine M2 and M3 or merge M2 first and update M3.
- **Verify:** `npm ci --legacy-peer-deps --ignore-scripts --no-audit --no-fund && npm run build && npm test -- --runInBand && node --test scripts/test/*.test.mjs && git check-ignore -v build/index.js`

### M4. Enable dependency monitoring and apply small compatible security updates

- **Files:** repository settings (Arthur), optionally `.github/dependabot.yml`,
  then `package.json`, `package-lock.json`, `AGENTS.md`.
- **Change:** Arthur enables Dependabot alerts. Choose either Renovate or
  Dependabot version-update PRs to avoid duplicate updates. After M3, update
  only `rollup` (2.79.1 to 2.80.0), `postcss` (8.4.19 to 8.5.35) and
  `sass-loader` (13.0.2 to 13.3.3), reviewing the resulting lockfile.
- **Acceptance:** the Dependabot alerts API returns a list; the three updates
  pass all checks; the PR records before-and-after audit counts. Handle
  Storybook, webpack, native Sass and other major changes in separate later PRs.
- **Verify:** `npm run build && npm run is-build-es5 && npm test -- --runInBand && node --test scripts/test/*.test.mjs`, then `npm audit` and `gh api repos/atherdon/remix-nmtg-template/dependabot/alerts?state=open`.

### M5. Add the shared auto-rebase workflow

- **Files:** new `.github/workflows/auto-rebase-prs.yml`, `AGENTS.md`.
- **Change:** copy the caller from
  `LLazyEmail/template-runtime-display/.github/workflows/auto-rebase-prs.yml`,
  which pins `LLazyEmail/pr-rebase/.github/workflows/reusable-auto-rebase.yml`
  to commit `d21107a8e832694916967900df1aedb041fa0e50` (v1.0.0). Keep automatic
  force-pushing disabled and report conflicts.
- **Acceptance:** the workflow supports manual dispatch for selected PRs and
  updates behind PRs without force-pushing. Confirm that the caller can trigger
  CI on updated branches; the reference caller notes that an optional
  `AUTO_REBASE_TOKEN` secret is used for this.
- **Verify:** `gh workflow list -R atherdon/remix-nmtg-template`, followed by a
  manual run after the workflow is on `main`:
  `gh workflow run auto-rebase-prs.yml -R atherdon/remix-nmtg-template`.

### M6. Align local development setup with CI

- **Files:** `.nvmrc`, `.gitpod.yml`, `AGENTS.md`.
- **Change:** set `.nvmrc` to 22 and make `.gitpod.yml` use the same install
  flags as CI (`npm ci` if M3 has landed). Optionally have both workflows read
  `node-version-file: .nvmrc`.
- **Acceptance:** local, Gitpod and CI setup use Node 22 and the same install
  options.
- **Verify:** `cat .nvmrc .gitpod.yml && npm run build`

### M7. Clean up lint in the active React sources

- **Files:** `src/index.js`, `src/Interior/Layouts/`,
  `src/Template/HeadStyles/HeadStyles.jsx`, `rollup.config.js`,
  `scripts/test/build-output.test.mjs`, `package.json`, `AGENTS.md`.
- **Change:** fix trailing whitespace, missing final newlines and unused
  imports while preserving the commented-out component drafts. Turn the
  `---` placeholder in `SocialMediaLayout.jsx` into a comment. Add a separate
  `lint:src` script for `src tests`. Leave `js version/` unchanged and keep
  the full `lint` script. If HeadStyles changes, keep its rendered output and
  update any source-text assertion in the build-output tests.
- **Acceptance:** active sources have no lint errors; the remaining
  `react/no-danger` warning is either documented or resolved; rendered
  HeadStyles markup is unchanged. Coordinate with M8 because both touch
  `src/index.js`, HeadStyles and the build-output tests.
- **Verify:** `npm run lint:src && npm test -- --runInBand && npm run build && node --test scripts/test/*.test.mjs`

### M8. Export HeadStyles as the first usable component

- **Files:** `src/index.js`, `src/Template/HeadStyles/HeadStyles.jsx`,
  `tests/smoke.test.js`, `scripts/test/build-output.test.mjs`,
  `docs/architecture.md`, `scripts/test/README.md`, `README.md`.
- **Change:** export `HeadStyles` from `src/index.js` and accept an optional
  `css` prop containing trusted, author-written CSS. Default to the current
  empty style. Document that untrusted input must not be passed to this prop.
- **Acceptance:** all three bundles are non-empty and expose `HeadStyles`;
  React remains external; tests cover the default render and a custom CSS
  value; the build-output test that currently expects no exports is updated.
- **Verify:** `npm run build && npm run is-build-es5 && npm test -- --runInBand && node --test scripts/test/*.test.mjs && node -e "console.log(Object.keys(require('./build/index.cjs.js')))"`

### M9. Implement one content layout

- **Files:** `src/Interior/Layouts/ContentLayout/ContentLayout.jsx`,
  `src/Interior/Layouts/ContentLayout/readme.md`, `src/index.js`,
  `tests/content-layout.test.js`, `docs/architecture.md`.
- **Change:** after M8, implement a table-based `ContentLayout` that renders
  its children, using `js version/html-typography-tags/src/components/div.ts`
  and `js version/html-typography-tags/src/components/paragraph.ts` only as
  references. Render text through React so it is escaped.
- **Acceptance:** the component renders children, escapes HTML-like text, and
  is exported; legacy sources are unchanged.
- **Verify:** `./node_modules/.bin/eslint src/Interior/Layouts/ContentLayout src/index.js tests/content-layout.test.js && ./node_modules/.bin/jest tests/content-layout.test.js --runInBand && npm run build && node --test scripts/test/*.test.mjs`

### M10. Define package identity and prevent accidental publication

- **Files:** `package.json`, `package-lock.json` (if M3 landed),
  `scripts/test/build-output.test.mjs`, `README.md`, `docs/architecture.md`.
- **Change:** mark the placeholder package `"private": true` until Arthur
  chooses a publishable name, or set an approved name and correct the
  repository metadata. Separately decide whether to remove or produce the
  declared `style` file, `build/index.css`, which the build does not generate.
- **Acceptance:** the package cannot be published accidentally under the
  placeholder name; metadata points to the intended repository; the dry-run
  tarball still contains only the expected files.
- **Verify:** `npm run build && node --test scripts/test/*.test.mjs && npm pack --dry-run --ignore-scripts`

### M11. Pilot recovery of one legacy library

- **Files:** new `js version/html-typography-tags/README.md`, optionally a new
  isolated Jest configuration, `AGENTS.md`.
- **Change:** only if Arthur wants to revive the legacy implementation, start
  with `html-typography-tags` (14 files). Record its imports and recover its
  former manifest for reference with
  `git show 4ad0043:"js version/html-typography-tags/package.json"`. Its
  `src/index.ts` logs demo output at import time, so account for that side
  effect. Keep the existing root Jest exclusions.
- **Acceptance:** the pilot documents every missing dependency and either runs
  the self-contained placeholder spec through a separate opt-in command or
  records why it cannot. No legacy file is deleted.
- **Verify:** `git diff --exit-code origin/main -- "js version/html-typography-tags/src" && npm test -- --runInBand`

### Suggested sequence

1. M1 and M5 can proceed independently.
2. M2, then M3, then M4 establish reproducible and monitored builds.
3. M6 can follow M3.
4. Combine M7 and M8 into one PR, or merge M7 before M8, because they edit the
   same files. Then do M9.
5. M10 depends on Arthur's packaging decision. M11 is optional and depends on
   the legacy-code decision.

## 5. Decisions for Arthur

1. Should GitHub Dependabot alerts and security updates be enabled for this
   repository now?
2. Should the next cycle commit a `package-lock.json` and switch CI to
   `npm ci`?
3. Should this repository add the shared `LLazyEmail/pr-rebase` auto-rebase
   workflow?
4. Should the next feature work build out the React components in `src/`,
   starting with exporting `HeadStyles`, while keeping `js version/` as
   preserved reference material?
5. Should `package.json` be marked `private` until a real package name and
   release process are chosen?
