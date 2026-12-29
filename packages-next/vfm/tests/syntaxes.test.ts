import type { Nodes, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VFM } from '../src/index.ts';

// Replaces the remark 8 `defs.test.ts`, which inspected
// `Parser.prototype.inlineMethods` to check that the VFM tokenizers were
// registered. remark-parse 11 has no such list: the syntaxes are micromark
// extensions, so the observable contract is that a processor built with the
// default plugins turns every VFM syntax into its mdast node.

const source = `---
title: T
---
# Heading {#id .cls}

| a | b |
| - | - |
| 1 | 2 |

{漢字|かんじ} $x = y$ note^[inline] ref[^1] ~~del~~ **b**{.x}

$$
a
$$

[^1]: definition
`;

/**
 * Parse Markdown with the default VFM plugins (no transformers).
 * @returns mdast root.
 */
const parse = (): Root => VFM({ partial: true }).freeze().parse(source) as Root;

/**
 * Collect the node types of a tree.
 * @param tree - mdast tree.
 * @returns Node types.
 */
const typesOf = (tree: Nodes): string[] => {
  const types = new Set<string>();
  visit(tree, (node) => {
    types.add(node.type);
  });
  return [...types];
};

test('the default processor parses every VFM syntax into its node', () => {
  const types = typesOf(parse());
  const missing = [
    // remark-frontmatter
    'yaml',
    // remark-gfm
    'table',
    'footnoteReference',
    'footnoteDefinition',
    'delete',
    // remark-math
    'inlineMath',
    'math',
    // VFM
    'ruby',
    'footnote',
  ].filter((type) => !types.includes(type));
  assert.deepStrictEqual(missing, []);
});

test('attributes are attached as hProperties', () => {
  const tree = parse();
  const heading = tree.children.find((node) => node.type === 'heading');
  assert.deepStrictEqual(heading?.data?.hProperties, {
    id: 'id',
    className: ['cls'],
  });
  const strong: Nodes[] = [];
  visit(tree, 'strong', (node) => {
    strong.push(node);
  });
  assert.strictEqual(strong.length, 1);
  assert.deepStrictEqual(strong[0]?.data?.hProperties, { className: ['x'] });
});
