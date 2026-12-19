import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import * as entry from '../src/index';
import HeadStyles from '../src/Template/HeadStyles/HeadStyles';

// Minimal smoke tests for the template's React sources in src/.
// src/index.js is the rollup entry point; today it only contains commented-out
// exports, so it is checked for loading cleanly rather than for named exports.
//
// Rendering uses react-dom/server instead of react-test-renderer or Enzyme:
// the installed react-test-renderer is v18 while React resolves to 16.14
// (it throws "Cannot read properties of undefined (reading 'isBatchingLegacy')"),
// and Enzyme cannot load on Node 22.

describe('src/index.js entry point', () => {
  it('loads without throwing', () => {
    expect(entry).toBeDefined();
  });

  it('exposes a module exports object', () => {
    expect(typeof entry).toBe('object');
  });
});

describe('HeadStyles', () => {
  it('is a React component function', () => {
    expect(typeof HeadStyles).toBe('function');
  });

  it('renders to static markup containing a <style> tag', () => {
    const html = renderToStaticMarkup(React.createElement(HeadStyles));
    expect(html).toMatch(/^<style[\s>]/);
    expect(html).toMatch(/<\/style>$/);
  });

  it('renders the same markup inside a wrapper element', () => {
    const html = renderToStaticMarkup(
      React.createElement('div', null, React.createElement(HeadStyles)),
    );
    expect(html).toContain('<style>');
  });
});
