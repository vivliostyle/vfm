import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type * as unist from 'unist';
import {
  rewriteExtension,
  type RewriteExtensionOptions,
} from '../src/index.ts';
import { markdownToHtml } from './utils.ts';

type ElementTree = {
  type: 'root';
  children: [
    {
      type: 'element';
      tagName: string;
      properties: { href: string };
      children: [];
    },
  ];
};

/**
 * Build a root with a single `tagName` element that has `href`.
 * @param tagName - Element name.
 * @param href - Initial `href`.
 * @returns Tree.
 */
const treeWithTagHref = (tagName: string, href: string): ElementTree => ({
  type: 'root',
  children: [
    {
      type: 'element',
      tagName,
      properties: { href },
      children: [],
    },
  ],
});

/**
 * Run `rewriteExtension` with `rules` over a one-element tree.
 * @param tagName - Element name.
 * @param href - Initial `href`.
 * @param rules - Rules to apply.
 * @returns The `href` after rewriting.
 */
const runElementRewrite = (
  tagName: string,
  href: string,
  rules: RewriteExtensionOptions['rules'],
): string => {
  const tree = treeWithTagHref(tagName, href);
  rewriteExtension({
    rules,
  })(tree as unknown as unist.Node);
  return tree.children[0].properties.href;
};

describe('rewriteExtension: rules', () => {
  test('rewrites an element matched by a selector', () => {
    assert.strictEqual(
      runElementRewrite('a', './x.md', [
        {
          selector: 'a[href]',
          property: 'href',
          resolver: markdownToHtml,
        },
      ]),
      './x.html',
    );
  });

  test('rewrites elements matched by any selector', () => {
    const rules = [
      { selector: 'a[href]', property: 'href', resolver: markdownToHtml },
      { selector: 'area[href]', property: 'href', resolver: markdownToHtml },
    ];
    assert.strictEqual(runElementRewrite('a', './x.md', rules), './x.html');
    assert.strictEqual(runElementRewrite('area', './x.md', rules), './x.html');
  });

  test('leaves an unmatched element unchanged', () => {
    assert.strictEqual(
      runElementRewrite('area', './x.md', [
        {
          selector: 'a[href]',
          property: 'href',
          resolver: markdownToHtml,
        },
      ]),
      './x.md',
    );
  });

  test('leaves the tree unchanged when rules is empty', () => {
    assert.strictEqual(runElementRewrite('a', './x.md', []), './x.md');
  });

  test('uses the property and resolver configured for each selector', () => {
    const tree = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'a',
          properties: { href: './chapter.md' },
          children: [],
        },
        {
          type: 'element',
          tagName: 'img',
          properties: { src: './image.svg' },
          children: [],
        },
      ],
    };
    rewriteExtension({
      rules: [
        {
          selector: 'a[href]',
          property: 'href',
          resolver: markdownToHtml,
        },
        {
          selector: 'img[src]',
          property: 'src',
          resolver: ({ extension }) => (extension === 'svg' ? 'png' : null),
        },
      ],
    })(tree as unknown as unist.Node);
    assert.strictEqual(tree.children[0]!.properties.href, './chapter.html');
    assert.strictEqual(tree.children[1]!.properties.src, './image.png');
  });

  test('rewrites a property that the rule names as an attribute', () => {
    const tree = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'a',
          properties: { dataHref: './chapter.md' },
          children: [],
        },
      ],
    };
    rewriteExtension({
      rules: [
        { selector: 'a', property: 'data-href', resolver: markdownToHtml },
      ],
    })(tree as unknown as unist.Node);
    assert.deepStrictEqual(tree.children[0]!.properties, {
      dataHref: './chapter.html',
    });
  });

  test('rewrites matching elements nested inside other elements', () => {
    const tree = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'div',
          properties: {},
          children: [
            {
              type: 'element',
              tagName: 'a',
              properties: { href: './nested.md' },
              children: [],
            },
          ],
        },
      ],
    };
    rewriteExtension({
      rules: [
        {
          selector: 'a[href]',
          property: 'href',
          resolver: markdownToHtml,
        },
      ],
    })(tree as unknown as unist.Node);
    assert.strictEqual(
      tree.children[0]!.children[0]!.properties.href,
      './nested.html',
    );
  });
});
