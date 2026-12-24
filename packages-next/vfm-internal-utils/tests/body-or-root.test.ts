import type * as hast from 'hast';
import { h } from 'hastscript';
import { expect, test } from 'vitest';
import { bodyOrRoot } from '../src/index.js';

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
  expect(bodyOrRoot(tree)).toBe(body);
});

test('the root of a fragment', () => {
  const tree = root(h('p', 'text'));
  expect(bodyOrRoot(tree)).toBe(tree);
});

test('the root when `html` has no `body`', () => {
  const tree = root(h('html', [h('head')]));
  expect(bodyOrRoot(tree)).toBe(tree);
});

test('a `body` that is not a child of `html` at the root is content', () => {
  const tree = root(h('div', [h('html', [h('body')])]), h('body'));
  expect(bodyOrRoot(tree)).toBe(tree);
});
