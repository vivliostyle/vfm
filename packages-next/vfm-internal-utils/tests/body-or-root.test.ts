import type * as hast from 'hast';
import { h } from 'hastscript';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bodyOrRoot } from '../src/index.ts';

const root = (...children: hast.RootContent[]): hast.Root => ({
  type: 'root',
  children,
});

test('the body of a document', () => {
  const body = h('body', [h('p', 'text')]);
  const tree = root(
    { type: 'doctype' },
    { type: 'text', value: '\n' },
    h('html', [h('head'), { type: 'text', value: '\n' }, body]),
  );
  assert.strictEqual(bodyOrRoot(tree), body);
});

test('the root of a fragment', () => {
  const tree = root(h('p', 'text'));
  assert.strictEqual(bodyOrRoot(tree), tree);
});

test('the root when `html` has no `body`', () => {
  const tree = root(h('html', [h('head')]));
  assert.strictEqual(bodyOrRoot(tree), tree);
});

test('a `body` that is not a child of `html` at the root is content', () => {
  const tree = root(h('div', [h('html', [h('body')])]), h('body'));
  assert.strictEqual(bodyOrRoot(tree), tree);
});
