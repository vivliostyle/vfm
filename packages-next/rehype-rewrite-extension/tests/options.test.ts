import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type * as unist from 'unist';
import * as v from 'valibot';
import {
  RewriteExtensionOptionsSchema,
  rewriteExtension,
} from '../src/index.ts';
import { hrefRules, leaveUnchanged, markdownToHtml } from './utils.ts';

describe('RewriteExtensionOptionsSchema', () => {
  test('accepts an extension converter', () => {
    assert.deepStrictEqual(
      v.parse(RewriteExtensionOptionsSchema, {
        rules: hrefRules(markdownToHtml),
      }),
      { rules: hrefRules(markdownToHtml) },
    );
  });

  test('requires rules', () => {
    assert.throws(() => v.parse(RewriteExtensionOptionsSchema, {}));
  });
});

describe('rewriteExtension plugin shape', () => {
  test('always returns a transformer function (enabled)', () => {
    assert.strictEqual(
      typeof rewriteExtension({
        rules: hrefRules(markdownToHtml),
      }),
      'function',
    );
  });

  test('returns a transformer function for a converter that always returns null', () => {
    assert.strictEqual(
      typeof rewriteExtension({
        rules: hrefRules(leaveUnchanged),
      }),
      'function',
    );
  });

  test('transformer is a no-op when the converter returns null', () => {
    const tree = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'a',
          properties: { href: './sibling.md' },
          children: [{ type: 'text', value: 'link' }],
        },
      ],
    } as unist.Node;
    rewriteExtension({
      rules: hrefRules(leaveUnchanged),
    })(tree);
    assert.deepStrictEqual(tree, {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'a',
          properties: { href: './sibling.md' },
          children: [{ type: 'text', value: 'link' }],
        },
      ],
    });
  });
});
