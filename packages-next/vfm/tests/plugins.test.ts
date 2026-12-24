import { bodyOrRoot } from '@vivliostyle/vfm-internal-utils-next';
import type * as hast from 'hast';
import type * as mdast from 'mdast';
import type { Handler } from 'mdast-util-to-hast';
import type { Extension, State, Tokenizer } from 'micromark-util-types';
import remarkGfm from 'remark-gfm';
import type { Plugin, Processor } from 'unified';
import { visit } from 'unist-util-visit';
import * as v from 'valibot';
import { describe, expect, test } from 'vitest';
import {
  StringifyMarkdownOptionsSchema,
  VFM,
  stringify,
  type StringifyMarkdownOptions,
  type UserPlugins,
} from '../src/index.js';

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
    expect(render(markdown, {})).toBe(expected);
    expect(
      render(markdown, {
        preMdast: [],
        postMdast: [],
        handlers: {},
        preHast: [],
        postHast: [],
      }),
    ).toBe(expected);
  });

  test('plugins run in the order of the insertion points', () => {
    expect(
      render('x', {
        postHast: [append('4')],
        preHast: [append('3')],
        postMdast: [append('2')],
        preMdast: [append('1')],
      }),
    ).toBe('<p>x1234</p>');
  });

  test('plugins of one insertion point run in the order of the list', () => {
    expect(render('x', { preHast: [append('1'), append('2')] })).toBe(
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
    expect(pre).toEqual(['root', 'heading', 'text']);
    expect(post).toEqual(['root', 'section', 'heading', 'text']);
  });

  test('preHast and postHast see raw HTML as elements', () => {
    const pre: string[] = [];
    const post: string[] = [];
    render('<div class="a">\n\ntext\n\n</div>', {
      preHast: [record(pre)],
      postHast: [record(post)],
    });
    for (const seen of [pre, post]) {
      expect(seen).toContain('div');
      expect(seen).not.toContain('raw');
    }
  });

  test('preHast runs before and postHast after the VFM hast transforms', () => {
    const replace = [{ test: /foo/, match: () => () => 'BAR' }];
    expect(
      render(
        'foo',
        { preHast: [append(' foo')], postHast: [append(' foo')] },
        { replace },
      ),
    ).toMatch(/^<p>BAR.* foo<\/p>$/);
    expect(render('x', { preHast: [append('foo')] }, { replace })).toBe(
      '<p>xBAR</p>',
    );
    expect(render('x', { postHast: [append('foo')] }, { replace })).toBe(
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
      expect(seen.filter((type) => type !== 'text')).toEqual([
        'root',
        'doctype',
        'html',
        'head',
        'meta',
        'meta',
        'body',
        'p',
      ]);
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
    expect(seen).toEqual(['ja', 'en', 'ja', 'en']);
  });

  test('with `partial`, preHast and postHast see the content alone', () => {
    const pre: string[] = [];
    const post: string[] = [];
    render('text', { preHast: [record(pre)], postHast: [record(post)] });
    for (const seen of [pre, post]) {
      expect(seen).toEqual(['root', 'p', 'text']);
    }
  });

  test('a formula added to `<body>` in postHast loads MathJax', () => {
    /**
     * hast plugin that adds a `<math>` element to the content.
     */
    const addMath: Plugin = () => (tree) => {
      bodyOrRoot(tree as hast.Root).children.push({
        type: 'element',
        tagName: 'math',
        properties: {},
        children: [],
      });
    };
    expect(stringify('text')).not.toContain('MathJax');
    const html = stringify('text', { plugins: { postHast: [addMath] } });
    expect(html).toContain('MathJax');
    expect(html).toContain('<p>text</p><math></math>\n</body>');
  });

  test('`replace` leaves the text outside `<body>` as it is', () => {
    const replace = [{ test: /\n/, match: () => () => 'X' }];
    expect(stringify('a\nb', { title: 'T', replace })).toBe(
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
    expect(String(await processor.process('x'))).toBe('<p>x12</p>');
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
    expect(render('{a|b}', { preMdast: [literalBrace] })).toContain('<ruby>');
  });

  test('postMdast has priority over VFM', () => {
    expect(render('{a|b}', { postMdast: [literalBrace] })).toBe('<p>{a|b}</p>');
  });
});

describe('isolation', () => {
  test('one plugin can be given to several insertion points', () => {
    const plugin = append('!');
    expect(
      render('x', {
        preMdast: [plugin],
        postMdast: [plugin],
        preHast: [plugin],
        postHast: [plugin],
      }),
    ).toBe('<p>x!!!!</p>');
  });

  test('a built-in plugin cannot be turned off', () => {
    const markdown = '| a |\n| --- |\n| b |';
    expect(render(markdown, { postMdast: [[remarkGfm, false]] })).toBe(
      render(markdown),
    );
  });

  test('the same plugin in one list is one plugin, as in unified', () => {
    const plugin = append('!');
    expect(render('x', { preHast: [plugin, plugin] })).toBe('<p>x!</p>');
    expect(render('x', { preHast: [plugin, [plugin, false]] })).toBe(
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
    expect(render('> a', { handlers: { blockquote: wrapIn('div') } })).toBe(
      '<div><blockquote>\n<p>a</p>\n</blockquote></div>',
    );
  });

  test('base is the VFM handler for a type VFM overrides', () => {
    expect(
      render('![cap](a.png)', { handlers: { paragraph: wrapIn('div') } }),
    ).toBe(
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
    expect(html).toContain('<b></b>');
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
    expect(render('x', { postMdast })).toBe('a\n<div>b</div>');
    expect(
      render('x', {
        postMdast,
        handlers: { lit: wrapIn('i'), box: wrapIn('b') },
      }),
    ).toBe('<i>a</i>\n<b><div>b</div></b>');
  });

  test('a handler can replace the output without calling base', () => {
    expect(
      render('a\n\n---\n\nb', {
        handlers: {
          thematicBreak: () => () => ({
            type: 'element',
            tagName: 'div',
            properties: { className: ['break'] },
            children: [],
          }),
        },
      }),
    ).toContain('<div class="break"></div>');
  });

  test('a handler that is not curried throws', () => {
    const plain = (() => undefined) as unknown as () => Handler;
    expect(() => VFM({ plugins: { handlers: { emphasis: plain } } })).toThrow(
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
    expect(v.parse(StringifyMarkdownOptionsSchema, { plugins })).toEqual({
      plugins,
    });
  });

  test.each([
    { preMdast: append('!') },
    { postHast: ['rehype-format'] },
    { handlers: { emphasis: 'em' } },
    { postHast: [{ plugins: 42 }] },
    { postHast: [{ plugins: ['rehype-format'] }] },
    { postHast: [{ plugins: [{ plugins: [[42]] }] }] },
    { postHast: [{ settings: 42 }] },
    { postHast: [{}] },
  ])('rejects %o', (plugins) => {
    expect(v.is(StringifyMarkdownOptionsSchema, { plugins })).toBe(false);
  });
});

test('the removed `editPlugins` option is ignored', () => {
  const options = {
    partial: true,
    editPlugins: () => {
      throw new Error('must not be called');
    },
  } as StringifyMarkdownOptions;
  expect(String(VFM(options).processSync('text'))).toBe('<p>text</p>');
});
