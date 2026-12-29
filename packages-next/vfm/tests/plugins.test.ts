import type * as hast from 'hast';
import type * as mdast from 'mdast';
import type { Handler } from 'mdast-util-to-hast';
import type { Extension, State, Tokenizer } from 'micromark-util-types';
import remarkGfm from 'remark-gfm';
import type { Plugin, Processor } from 'unified';
import { visit } from 'unist-util-visit';
import * as v from 'valibot';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { inspect } from 'node:util';
import {
  StringifyMarkdownOptionsSchema,
  VFM,
  stringify,
  type StringifyMarkdownOptions,
  type UserPlugins,
} from '../src/index.ts';

/**
 * Convert Markdown to a fragment with user plugins.
 * @param markdown - Markdown.
 * @param plugins - User plugins.
 * @param options - Other options.
 * @returns HTML.
 */
const render = (
  markdown: string,
  plugins?: UserPlugins,
  options: StringifyMarkdownOptions = {},
): string =>
  String(VFM({ partial: true, ...options, plugins }).processSync(markdown));

/**
 * Create a plugin that records the node types (tag names for elements) of the
 * tree it receives.
 * @param seen - Array to add to.
 * @returns Plugin.
 */
const record =
  (seen: string[]): Plugin =>
  () =>
  (tree) => {
    visit(tree as hast.Root | mdast.Root, (node) => {
      seen.push(node.type === 'element' ? node.tagName : node.type);
    });
  };

/**
 * Create a plugin that appends a label to every text node.
 * @param label - Label.
 * @returns Plugin.
 */
const append =
  (label: string): Plugin =>
  () =>
  (tree) => {
    visit(tree as hast.Root | mdast.Root, 'text', (node) => {
      node.value += label;
    });
  };

describe('insertion points', () => {
  test('no plugins and empty plugins give the same output', () => {
    const markdown = '# heading\n\n{a|b} text[^1]\n\n[^1]: note';
    const expected = render(markdown);
    assert.strictEqual(render(markdown, {}), expected);
    assert.strictEqual(
      render(markdown, {
        preMdast: [],
        postMdast: [],
        handlers: {},
        preHast: [],
        postHast: [],
      }),
      expected,
    );
  });

  test('plugins run in the order of the insertion points', () => {
    assert.strictEqual(
      render('x', {
        postHast: [append('4')],
        preHast: [append('3')],
        postMdast: [append('2')],
        preMdast: [append('1')],
      }),
      '<p>x1234</p>',
    );
  });

  test('plugins of one insertion point run in the order of the list', () => {
    assert.strictEqual(
      render('x', { preHast: [append('1'), append('2')] }),
      '<p>x12</p>',
    );
  });

  test('preMdast sees the tree before and postMdast after the VFM transforms', () => {
    const pre: string[] = [];
    const post: string[] = [];
    render('# heading', {
      preMdast: [record(pre)],
      postMdast: [record(post)],
    });
    assert.deepStrictEqual(pre, ['root', 'heading', 'text']);
    assert.deepStrictEqual(post, ['root', 'section', 'heading', 'text']);
  });

  test('preHast and postHast see raw HTML as elements', () => {
    const pre: string[] = [];
    const post: string[] = [];
    render('<div class="a">\n\ntext\n\n</div>', {
      preHast: [record(pre)],
      postHast: [record(post)],
    });
    for (const seen of [pre, post]) {
      assert.ok(seen.includes('div'));
      assert.ok(!seen.includes('raw'));
    }
  });

  test('preHast and postHast see math as MathML', () => {
    const pre: string[] = [];
    const post: string[] = [];
    render('$x$\n\n$$\ny\n$$\n\n<span class="math-inline">z</span>', {
      preHast: [record(pre)],
      postHast: [record(post)],
    });
    for (const seen of [pre, post]) {
      assert.strictEqual(seen.filter((name) => name === 'math').length, 3);
      assert.ok(!seen.includes('code'));
      assert.ok(!seen.includes('pre'));
      assert.ok(!seen.includes('span'));
    }
  });

  for (const [footnote, body] of [
    ['dpub', 'aside'],
    ['pandoc', 'section'],
    ['gcpm', 'span'],
  ] as const) {
    test(`preHast and postHast see footnotes in \`${footnote}\` mode with math converted to MathML`, () => {
      const pre: string[] = [];
      const post: string[] = [];
      render(
        'text[^a]\n\n[^a]: note $x$',
        { preHast: [record(pre)], postHast: [record(post)] },
        { footnote },
      );
      for (const seen of [pre, post]) {
        assert.ok(seen.includes(body));
        assert.ok(seen.includes('math'));
        assert.ok(!seen.includes('code'));
      }
    });
  }

  test('preHast sees `dpub` footnotes at the positions settled with raw HTML', () => {
    const parents: string[] = [];
    const recordParentOfAside: Plugin = () => (tree) => {
      visit(tree as hast.Root, 'element', (node, _index, parent) => {
        if (node.tagName === 'aside') {
          parents.push(
            parent?.type === 'element' ? parent.tagName : (parent?.type ?? ''),
          );
        }
      });
    };
    render('<table><tr><td>\n\nCell^[note]\n\n</td></tr></table>', {
      preHast: [recordParentOfAside],
    });
    assert.deepStrictEqual(parents, ['root']);
  });

  test('preHast runs before and postHast after the VFM hast transforms', () => {
    const replace = [{ test: /foo/, match: () => () => 'BAR' }];
    assert.match(
      render(
        'foo',
        { preHast: [append(' foo')], postHast: [append(' foo')] },
        { replace },
      ),
      /^<p>BAR.* foo<\/p>$/,
    );
    assert.strictEqual(
      render('x', { preHast: [append('foo')] }, { replace }),
      '<p>xBAR</p>',
    );
    assert.strictEqual(
      render('x', { postHast: [append('foo')] }, { replace }),
      '<p>xfoo</p>',
    );
  });

  test('preHast and postHast see the document, with the content in `<body>`', () => {
    const pre: string[] = [];
    const post: string[] = [];
    stringify('text', {
      plugins: { preHast: [record(pre)], postHast: [record(post)] },
    });
    for (const seen of [pre, post]) {
      assert.deepStrictEqual(
        seen.filter((type) => type !== 'text'),
        ['root', 'doctype', 'html', 'head', 'meta', 'meta', 'body', 'p'],
      );
    }
  });

  test('preHast and postHast see the attributes of `<html>` and `<body>`', () => {
    const seen: (string | undefined)[] = [];
    /**
     * hast plugin that records the `lang` of `<html>` and `<body>`.
     */
    const recordLang: Plugin = () => (tree) => {
      visit(tree as hast.Root, 'element', (node) => {
        if (node.tagName === 'html' || node.tagName === 'body') {
          seen.push(String(node.properties.lang));
        }
      });
    };
    stringify('---\nlang: ja\nbody:\n  lang: en\n---\n\ntext', {
      plugins: { preHast: [recordLang], postHast: [recordLang] },
    });
    assert.deepStrictEqual(seen, ['ja', 'en', 'ja', 'en']);
  });

  test('with `partial`, preHast and postHast see the content alone', () => {
    const pre: string[] = [];
    const post: string[] = [];
    render('text', { preHast: [record(pre)], postHast: [record(post)] });
    for (const seen of [pre, post]) {
      assert.deepStrictEqual(seen, ['root', 'p', 'text']);
    }
  });

  test('`replace` leaves the text outside `<body>` as it is', () => {
    const replace = [{ test: /\n/, match: () => () => 'X' }];
    assert.strictEqual(
      stringify('a\nb', { title: 'T', replace }),
      stringify('a\nb', { title: 'T' }).replace('<p>a\nb</p>', '<p>aXb</p>'),
    );
  });

  test('tuples, presets and asynchronous plugins work', async () => {
    /**
     * hast plugin that appends its option asynchronously.
     * @param label - Label.
     * @returns Transformer.
     */
    const appendLater: Plugin<[string]> = (label) => async (tree) => {
      await Promise.resolve();
      visit(tree as hast.Root, 'text', (node) => {
        node.value += label;
      });
    };
    const processor = VFM({
      partial: true,
      plugins: {
        preHast: [[appendLater, '1']],
        postHast: [{ plugins: [[appendLater, '2']] }],
      },
    });
    assert.strictEqual(String(await processor.process('x')), '<p>x12</p>');
  });
});

describe('syntax extensions', () => {
  /**
   * remark plugin that reads `{` as ordinary text, against the ruby syntax.
   */
  const literalBrace: Plugin = function (this: Processor) {
    /**
     * Consume one `{` as data.
     * @param effects - Effects of micromark.
     * @param ok - State on success.
     * @returns Start state.
     */
    const tokenize: Tokenizer =
      (effects, ok): State =>
      (code) => {
        effects.enter('data');
        effects.consume(code);
        effects.exit('data');
        return ok;
      };
    const data = this.data() as { micromarkExtensions?: Extension[] };
    (data.micromarkExtensions ??= []).push({ text: { 123: { tokenize } } });
  };

  test('VFM has priority over preMdast', () => {
    assert.ok(render('{a|b}', { preMdast: [literalBrace] }).includes('<ruby>'));
  });

  test('postMdast has priority over VFM', () => {
    assert.strictEqual(
      render('{a|b}', { postMdast: [literalBrace] }),
      '<p>{a|b}</p>',
    );
  });
});

describe('isolation', () => {
  test('one plugin can be given to several insertion points', () => {
    const plugin = append('!');
    assert.strictEqual(
      render('x', {
        preMdast: [plugin],
        postMdast: [plugin],
        preHast: [plugin],
        postHast: [plugin],
      }),
      '<p>x!!!!</p>',
    );
  });

  test('a built-in plugin cannot be turned off', () => {
    const markdown = '| a |\n| --- |\n| b |';
    assert.strictEqual(
      render(markdown, { postMdast: [[remarkGfm, false]] }),
      render(markdown),
    );
  });

  test('the same plugin in one list is one plugin, as in unified', () => {
    const plugin = append('!');
    assert.strictEqual(render('x', { preHast: [plugin, plugin] }), '<p>x!</p>');
    assert.strictEqual(
      render('x', { preHast: [plugin, [plugin, false]] }),
      '<p>x</p>',
    );
  });
});

describe('handlers', () => {
  /**
   * Create a handler factory that puts the result of `base` in an element.
   * @param tagName - Tag name.
   * @returns Handler factory.
   */
  const wrapIn =
    (tagName: string) =>
    ({ base }: { base: Handler }): Handler =>
    (state, node, parent) => {
      const result = base(state, node, parent);
      const children = Array.isArray(result) ? result : result ? [result] : [];
      return { type: 'element', tagName, properties: {}, children };
    };

  test('base is the default handler for a type VFM does not override', () => {
    assert.strictEqual(
      render('> a', { handlers: { blockquote: wrapIn('div') } }),
      '<div><blockquote>\n<p>a</p>\n</blockquote></div>',
    );
  });

  test('base is the VFM handler for a type VFM overrides', () => {
    assert.strictEqual(
      render('![cap](a.png)', { handlers: { paragraph: wrapIn('div') } }),
      '<div><figure><img src="a.png" alt="cap"><figcaption aria-hidden="true">cap</figcaption></figure></div>',
    );
  });

  test('base is the default handler where VFM leaves the type to it', () => {
    // The pandoc mode has no handler for footnote definitions. The default one
    // outputs nothing, unlike the fallback for an unknown type.
    const html = render(
      'a[^1]\n\n[^1]: note',
      { handlers: { footnoteDefinition: wrapIn('b') } },
      { footnote: 'pandoc' },
    );
    assert.ok(html.includes('<b></b>'));
  });

  test('base is a fallback for an unknown type', () => {
    /**
     * mdast plugin that adds a literal and a parent of unknown types.
     */
    const addUnknown: Plugin = () => (tree) => {
      (tree as unknown as { children: unknown[] }).children = [
        { type: 'lit', value: 'a' },
        { type: 'box', children: [{ type: 'text', value: 'b' }] },
      ];
    };
    const postMdast = [addUnknown];
    assert.strictEqual(render('x', { postMdast }), 'a\n<div>b</div>');
    assert.strictEqual(
      render('x', {
        postMdast,
        handlers: { lit: wrapIn('i'), box: wrapIn('b') },
      }),
      '<i>a</i>\n<b><div>b</div></b>',
    );
  });

  test('a handler can replace the output without calling base', () => {
    assert.ok(
      render('a\n\n---\n\nb', {
        handlers: {
          thematicBreak: () => () => ({
            type: 'element',
            tagName: 'div',
            properties: { className: ['break'] },
            children: [],
          }),
        },
      }).includes('<div class="break"></div>'),
    );
  });

  test('a handler that is not curried throws', () => {
    const plain = (() => undefined) as unknown as () => Handler;
    assert.throws(
      () => VFM({ plugins: { handlers: { emphasis: plain } } }),
      new TypeError(
        'plugins.handlers.emphasis must be curried: ({ base }) => (state, node, parent) => element',
      ),
    );
  });
});

describe('schema', () => {
  test('accepts plugins, tuples, presets and handler factories', () => {
    const plugins: UserPlugins = {
      preMdast: [remarkGfm],
      postMdast: [[remarkGfm, { singleTilde: false }]],
      handlers: {
        emphasis: ({ base }) => base,
      },
      preHast: [{ settings: {} }],
      postHast: [
        { plugins: [append('!'), [append('?')], { plugins: [append('.')] }] },
      ],
    };
    assert.deepStrictEqual(
      v.parse(StringifyMarkdownOptionsSchema, { plugins }),
      {
        plugins,
      },
    );
  });

  for (const plugins of [
    { preMdast: append('!') },
    { postHast: ['rehype-format'] },
    { handlers: { emphasis: 'em' } },
    { postHast: [{ plugins: 42 }] },
    { postHast: [{ plugins: ['rehype-format'] }] },
    { postHast: [{ plugins: [{ plugins: [[42]] }] }] },
    { postHast: [{ settings: 42 }] },
    { postHast: [{}] },
  ]) {
    test(`rejects ${inspect(plugins, { depth: null })}`, () => {
      assert.strictEqual(
        v.is(StringifyMarkdownOptionsSchema, { plugins }),
        false,
      );
    });
  }
});

test('the removed `editPlugins` option is ignored', () => {
  const options = {
    partial: true,
    editPlugins: () => {
      throw new Error('must not be called');
    },
  } as StringifyMarkdownOptions;
  assert.strictEqual(String(VFM(options).processSync('text')), '<p>text</p>');
});
