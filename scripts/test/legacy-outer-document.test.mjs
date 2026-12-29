// Characterization tests for the legacy "js version/outer" email document.
// Run: node --test scripts/test/legacy-outer-document.test.mjs
// The existing Build output tests workflow runs every scripts/test/*.test.mjs.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const COMPONENTS = path.join(ROOT, 'js version', 'outer', 'src', 'components');
const cache = new Map();

// Root Jest and Rollup do not load the legacy TypeScript sources. Transpile
// only the selected outer components using the existing TypeScript dependency.
function load(filename) {
  const resolved = path.resolve(filename);
  assert.ok(resolved.startsWith(COMPONENTS + path.sep), 'module must be an outer component');
  if (cache.has(resolved)) return cache.get(resolved).exports;

  const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {
    fileName: resolved,
    reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  assert.equal(diagnostics.length, 0, 'syntax errors in ' + resolved);

  const loaded = { exports: {} };
  cache.set(resolved, loaded);
  const localRequire = (request) => {
    assert.ok(request.startsWith('./') || request.startsWith('../'), 'unexpected dependency: ' + request);
    return load(path.resolve(path.dirname(resolved), request + '.ts'));
  };
  const wrapper = vm.runInThisContext(
    '(function (exports, require, module) {\n' + outputText + '\n})',
    { filename: resolved },
  );
  wrapper(loaded.exports, localRequire, loaded);
  return loaded.exports;
}

const component = (...parts) => load(path.join(COMPONENTS, ...parts));
const mainComponent = component('mainComponent.ts').default;
const headComponent = component('headComponent.ts').default;
const meta = component('head', 'metaTags.ts').default;
const tags = component('head', 'tags.ts');
const socialPanel = component('footer', 'social.ts').default;

const validParts = () => ({
  head: '<head><title>Weekly menu</title></head>',
  body: '<body><table><tr><td>Щотижневе меню</td></tr></table></body>',
  footer: '<table><tr><td>Unsubscribe</td></tr></table>',
});

function rejects(fn, message) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof Error);
    assert.equal(error.message, message);
    return true;
  });
}

describe('legacy outer email document assembly', () => {
  test('wraps the supplied parts in an English HTML document', () => {
    const html = mainComponent(validParts());
    assert.equal(typeof html, 'string');
    assert.ok(html.startsWith('<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 3.2//EN">'));
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<\/html>$/);
    assert.equal(html.match(/<html\b/g).length, 1);
  });

  test('preserves head, body, footer order and the original markup', () => {
    const parts = validParts();
    const html = mainComponent(parts);
    const positions = Object.values(parts).map((part) => {
      assert.equal(html.split(part).length - 1, 1);
      return html.indexOf(part);
    });
    assert.ok(positions[0] > html.indexOf('<html lang="en">'));
    assert.ok(positions[0] < positions[1]);
    assert.ok(positions[1] < positions[2]);
    assert.ok(positions[2] < html.lastIndexOf('</html>'));
  });

  test('keeps mail merge tags and special replacement characters literal', () => {
    const parts = {
      head: '<head><title>$& $$</title></head>',
      body: "<body>{$name} $'</body>",
      footer: '<footer>{$unsubscribe}</footer>',
    };
    const html = mainComponent(parts);
    for (const part of Object.values(parts)) assert.ok(html.includes(part));
  });

  test('does not mutate frozen input and keeps separate renders independent', () => {
    const first = Object.freeze(validParts());
    const snapshot = { ...first };
    const initial = mainComponent(first);
    const second = mainComponent({ ...first, body: '<body>Another email</body>' });
    assert.deepEqual(first, snapshot);
    assert.ok(second.includes('<body>Another email</body>'));
    assert.ok(!second.includes(first.body));
    assert.equal(mainComponent(first), initial);
  });

  test('rejects a missing set of components', () => {
    for (const input of [undefined, null]) {
      rejects(() => mainComponent(input), 'no Sub Components was passed');
    }
  });

  for (const field of ['head', 'body', 'footer']) {
    test('requires ' + field + ' to be a non-empty string', () => {
      const message = 'no ' + field + ' was passed';
      const missing = validParts();
      delete missing[field];
      rejects(() => mainComponent(missing), message);
      for (const value of ['', undefined, null, 0, 42, false, [], {}, () => 'html']) {
        rejects(() => mainComponent({ ...validParts(), [field]: value }), message);
      }
    });
  }

  test('reports validation errors in head, body, footer order', () => {
    rejects(() => mainComponent({}), 'no head was passed');
    rejects(() => mainComponent({ head: '<head></head>' }), 'no body was passed');
    rejects(
      () => mainComponent({ head: '<head></head>', body: '<body></body>' }),
      'no footer was passed',
    );
  });
});

describe('legacy outer email head', () => {
  test('includes mobile viewport and client format-detection metadata', () => {
    const html = meta();
    assert.ok(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0">'));
    assert.ok(html.includes('<meta http-equiv="X-UA-Compatible" content="IE=edge">'));
    for (const kind of ['address', 'telephone', 'email']) {
      assert.ok(html.includes('<meta name="format-detection" content="' + kind + '=no">'));
    }
  });

  test('places the title between the prefix and suffix head content', () => {
    const title = 'Тижневе меню | Weekly menu';
    const html = headComponent({ title });
    assert.match(html, /^<head>/);
    assert.match(html, /<\/head>$/);
    assert.ok(html.includes('<meta http-equiv="Content-Type" content="text/html;charset=UTF-8">'));
    assert.ok(html.includes('<meta name="robots" content="noindex, nofollow">'));
    const titleTag = '<title>' + title + '</title>';
    assert.equal(html.split(titleTag).length - 1, 1);
    const prefix = html.indexOf(tags.pre_tags());
    const suffix = html.indexOf(tags.post_tags());
    assert.ok(prefix >= 0 && prefix < html.indexOf(titleTag));
    assert.ok(html.indexOf(titleTag) < suffix);
    assert.ok(suffix < html.lastIndexOf('</head>'));
  });

  test('assembles the generated head and social footer into an email', () => {
    const head = headComponent({ title: 'Weekly menu' });
    const footer = socialPanel([
      { href: 'https://example.com/profile', src: 'https://example.com/icon.png' },
    ]);
    const html = mainComponent({ head, body: '<body>Menu</body>', footer });
    assert.ok(html.includes(head));
    assert.ok(html.includes(footer));
    assert.ok(html.includes('<title>Weekly menu</title>'));
  });
});

describe('legacy outer social panel', () => {
  test('renders an empty string when there are no social links', () => {
    assert.equal(socialPanel([]), '');
  });

  test('renders one linked icon per social entry in input order', () => {
    const socials = Object.freeze([
      Object.freeze({ href: 'https://example.com/one', src: 'https://example.com/one.png' }),
      Object.freeze({ href: 'https://example.com/two', src: 'https://example.com/two.png' }),
    ]);
    const html = socialPanel(socials);
    assert.equal(html.match(/<td\b/g).length, 2);
    assert.equal(html.match(/<\/td>/g).length, 2);
    assert.equal(html.match(/<a\b/g).length, 2);
    assert.equal(html.match(/<img\b/g).length, 2);
    assert.equal(html.match(/target="_self"/g).length, 2);
    const cells = html.split('</td>');
    socials.forEach(({ href, src }, index) => {
      assert.ok(cells[index].includes('href="' + href + '"'));
      assert.ok(cells[index].includes('src="' + src + '"'));
    });
  });

  test('does not retain links from a previous render', () => {
    const first = socialPanel([{ href: 'https://example.com/a', src: 'a.png' }]);
    const second = socialPanel([{ href: 'https://example.com/b', src: 'b.png' }]);
    assert.ok(first.includes('https://example.com/a'));
    assert.ok(!second.includes('https://example.com/a'));
    assert.equal(second.match(/<td\b/g).length, 1);
    assert.equal(socialPanel([]), '');
  });
});
