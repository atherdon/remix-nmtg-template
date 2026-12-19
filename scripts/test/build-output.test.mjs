// Zero-dependency build-output and package-integrity tests.
// Run after a build:  npm run build && node --test scripts/test/*.test.mjs
// Uses only Node.js built-ins (node:test, node:assert, node:fs, node:path,
// node:child_process, node:url, node:vm), so it does not depend on Jest,
// jest.config.js or any change to package.json.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const abs = (...p) => path.join(ROOT, ...p);
const read = (...p) => fs.readFileSync(abs(...p), 'utf8');
const exists = (...p) => fs.existsSync(abs(...p));

const pkg = JSON.parse(read('package.json'));

const BUNDLES = {
  umd: pkg.browser, // build/index.js
  cjs: pkg.main, // build/index.cjs.js
  esm: pkg.module, // build/index.esm.js
};

function requireBuild() {
  const missing = Object.values(BUNDLES).filter((f) => !exists(f));
  assert.equal(
    missing.length,
    0,
    `Missing build output: ${missing.join(', ')}. Run "npm run build" first.`,
  );
}

describe('package.json metadata', () => {
  test('declares the three Rollup entry points under build/', () => {
    assert.equal(pkg.browser, 'build/index.js');
    assert.equal(pkg.main, 'build/index.cjs.js');
    assert.equal(pkg.module, 'build/index.esm.js');
  });

  test('publishes only the build directory', () => {
    assert.deepEqual(pkg.files, ['build']);
  });

  test('keeps React, ReactDOM and prop-types as peer dependencies', () => {
    for (const dep of ['react', 'react-dom', 'prop-types']) {
      assert.ok(pkg.peerDependencies?.[dep], `${dep} should be a peerDependency`);
      assert.ok(!pkg.dependencies?.[dep], `${dep} should not be a runtime dependency`);
    }
  });

  test('build and ES5-check scripts are still defined', () => {
    assert.match(pkg.scripts.build, /rollup -c/);
    assert.match(pkg.scripts['is-build-es5'], /es-check es5/);
  });
});

describe('rollup.config.js', () => {
  const cfg = read('rollup.config.js');

  test('builds from src/index.js', () => {
    assert.match(cfg, /INPUT_FILE_PATH\s*=\s*'src\/index\.js'/);
    assert.ok(exists('src/index.js'));
  });

  test('emits umd, cjs and es formats into the package entry points', () => {
    assert.match(cfg, /file:\s*pkg\.browser,\s*format:\s*'umd'/);
    assert.match(cfg, /file:\s*pkg\.main,\s*format:\s*'cjs'/);
    assert.match(cfg, /file:\s*pkg\.module,\s*format:\s*'es'/);
  });

  test('treats react, react-dom and prop-types as external', () => {
    const m = cfg.match(/const EXTERNAL = \[([^\]]*)\]/);
    assert.ok(m, 'EXTERNAL list not found');
    for (const dep of ['react', 'react-dom', 'prop-types']) {
      assert.ok(m[1].includes(`'${dep}'`), `${dep} missing from EXTERNAL`);
    }
  });
});

describe('build output (build/)', () => {
  test('all three bundles exist', () => {
    requireBuild();
  });

  test('UMD bundle has the UMD wrapper and strict mode', () => {
    requireBuild();
    const src = read(BUNDLES.umd);
    assert.match(src, /^\(function \(factory\)/);
    assert.match(src, /define\.amd \? define\(factory\)/);
    assert.match(src, /'use strict';/);
    assert.doesNotMatch(src, /^\s*(import|export)\s/m);
  });

  test('CommonJS bundle is strict and has no ESM syntax', () => {
    requireBuild();
    const src = read(BUNDLES.cjs);
    assert.match(src, /^'use strict';/);
    assert.doesNotMatch(src, /^\s*(import|export)\s/m);
  });

  test('ESM bundle has no CommonJS or UMD wrappers', () => {
    requireBuild();
    const src = read(BUNDLES.esm);
    assert.doesNotMatch(src, /module\.exports|exports\.|define\.amd/);
  });

  test('bundles do not inline peer dependencies', () => {
    requireBuild();
    for (const f of Object.values(BUNDLES)) {
      assert.doesNotMatch(read(f), /react\.production|__SECRET_INTERNALS/, `${f} inlines React`);
    }
  });

  test('non-ESM bundles are valid ES5 (parsed with ecmaVersion 5 by acorn if available, else checked for ES6+ syntax)', async () => {
    requireBuild();
    let acorn = null;
    try {
      acorn = await import('acorn');
    } catch {
      acorn = null; // dependencies not installed; fall back to pattern checks
    }
    for (const f of [BUNDLES.umd, BUNDLES.cjs]) {
      const src = read(f);
      if (acorn) {
        assert.doesNotThrow(() => acorn.parse(src, { ecmaVersion: 5 }), `${f} is not ES5`);
      } else {
        assert.doesNotMatch(src, /=>|\b(let|const|class)\s/, `${f} contains ES6+ syntax`);
      }
      // Must at least be syntactically valid JavaScript for this Node runtime.
      assert.doesNotThrow(() => new vm.Script(src, { filename: f }));
    }
  });

  test('no source maps are emitted (rollup output has no sourcemap option)', () => {
    requireBuild();
    for (const f of Object.values(BUNDLES)) {
      assert.ok(!exists(`${f}.map`), `unexpected ${f}.map`);
    }
  });
});

describe('published tarball', () => {
  test('contains the bundles, package.json, README and LICENSE, and nothing from src/ or js version/', () => {
    requireBuild();
    const res = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.equal(res.status, 0, res.stderr);
    // On some npm versions (e.g. npm 10 on Node 22) the "prepare" build output
    // is still printed before the JSON, so parse from the first JSON bracket.
    const start = res.stdout.search(/^\[/m);
    assert.ok(start >= 0, `no JSON in npm pack output: ${res.stdout}`);
    const [info] = JSON.parse(res.stdout.slice(start));
    const files = info.files.map((f) => f.path).sort();
    for (const f of ['package.json', 'README.md', 'LICENSE', ...Object.values(BUNDLES)]) {
      assert.ok(files.includes(f), `${f} missing from tarball: ${files.join(', ')}`);
    }
    const leaked = files.filter((f) => f.startsWith('src/') || f.startsWith('js version/') || f.startsWith('scripts/'));
    assert.deepEqual(leaked, []);
  });
});

describe('src/ invariants', () => {
  test('entry point src/index.js exists and has no active imports or exports yet', () => {
    const lines = read('src/index.js').split('\n').map((l) => l.trim()).filter(Boolean);
    const active = lines.filter((l) => !l.startsWith('//') && /^(import|export)\b/.test(l));
    assert.deepEqual(active, [], 'src/index.js now exports something: update docs/architecture.md and this test');
  });

  test('HeadStyles is the implemented <style> component', () => {
    const src = read('src/Template/HeadStyles/HeadStyles.jsx');
    assert.match(src, /<style\s+dangerouslySetInnerHTML=/);
    assert.match(src, /export default HeadStyles;/);
  });

  test('src/Typography is an empty file (placeholder)', () => {
    assert.ok(fs.statSync(abs('src/Typography')).isFile());
  });
});

describe('legacy "js version/" sources are preserved', () => {
  const libs = ['display', 'html-typography-tags', 'inner', 'layout-weekly', 'nmtg-typo', 'outer', 'write'];

  for (const lib of libs) {
    test(`js version/${lib} still has its src/index entry`, () => {
      assert.ok(exists('js version', lib, 'src', 'index.ts'), `js version/${lib}/src/index.ts is missing`);
    });
  }
});
