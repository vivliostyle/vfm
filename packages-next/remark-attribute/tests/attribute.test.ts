import { fromMarkdown } from 'mdast-util-from-markdown';
import type * as mdast from 'mdast';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { describe, expect, test } from 'vitest';
import {
  attributeFromMarkdown,
  attributeSyntax,
  mdast as attribute,
  type Options,
} from '../src/index.js';

/**
 * Parse Markdown to mdast with attribute support.
 * @param input - Markdown source.
 * @param options - Attribute options.
 * @returns Root.
 */
const parse = (input: string, options?: Options): mdast.Root =>
  fromMarkdown(input, {
    extensions: [attributeSyntax()],
    mdastExtensions: [attributeFromMarkdown(options)],
  });

/**
 * First child of the root with the given type.
 * @param tree - Root.
 * @param type - Node type.
 * @returns The node.
 */
const first = <T extends mdast.RootContent['type']>(
  tree: mdast.Root,
  type: T,
): Extract<mdast.RootContent, { type: T }> => {
  const node = tree.children.find((child) => child.type === type);
  if (!node) throw new Error(`expected child of type "${type}"`);
  return node as Extract<mdast.RootContent, { type: T }>;
};

/**
 * Render Markdown to HTML through remark-gfm and the attribute plugin.
 * @param input - Markdown source.
 * @param options - Attribute options (default: permissive scope).
 * @returns HTML.
 */
const render = (
  input: string,
  options: Options = { scope: 'permissive' },
): string =>
  String(
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(attribute, options)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeStringify, { allowDangerousHtml: true })
      .processSync(input),
  );

describe('inline', () => {
  test('attaches {.class} to strong and removes the list', () => {
    const p = first(parse('**bold**{.myclass}'), 'paragraph');
    expect(p.children).toHaveLength(1);
    expect(p.children[0]?.type).toBe('strong');
    expect(p.children[0]?.data?.hProperties).toEqual({
      className: ['myclass'],
    });
  });

  test('attaches {#id} to emphasis', () => {
    const p = first(parse('*em*{#myid}'), 'paragraph');
    expect(p.children[0]?.data?.hProperties).toEqual({ id: 'myid' });
  });

  test('attaches key=value to inline code', () => {
    const p = first(parse('`code`{style="color:red"}'), 'paragraph');
    expect(p.children[0]?.type).toBe('inlineCode');
    expect(p.children[0]?.data?.hProperties).toEqual({ style: 'color:red' });
  });

  test('attaches several attributes in source order', () => {
    const p = first(
      parse('**bold**{#id .class style="color:red"}'),
      'paragraph',
    );
    expect(Object.entries(p.children[0]?.data?.hProperties ?? {})).toEqual([
      ['id', 'id'],
      ['className', ['class']],
      ['style', 'color:red'],
    ]);
  });

  test('joins class shortcuts and merges with an id shortcut', () => {
    expect(render('*em*{#myid.cls1.cls2}')).toBe(
      '<p><em id="myid" class="cls1 cls2">em</em></p>',
    );
  });

  test('keeps the first value of a repeated name other than class', () => {
    expect(render('**s**{#x #y}')).toBe('<p><strong id="x">s</strong></p>');
    expect(render('**s**{id=x #y}')).toBe('<p><strong id="x">s</strong></p>');
    expect(render('**s**{#x id=y}')).toBe('<p><strong id="x">s</strong></p>');
    expect(render('**s**{k=1 k=2}')).toBe('<p><strong k="1">s</strong></p>');
    expect(render('**s**{k k=2}')).toBe('<p><strong k="">s</strong></p>');
    expect(render('**s**{.a class=b .c}')).toBe(
      '<p><strong class="a b c">s</strong></p>',
    );
  });

  test('joins the values of class into a set of class names', () => {
    expect(render('**s**{.a .b .a}')).toBe(
      '<p><strong class="a b">s</strong></p>',
    );
    expect(render('**s**{.a class="b a" .c}')).toBe(
      '<p><strong class="a b c">s</strong></p>',
    );
    expect(render('**s**{class=" a&#9;b  c "}')).toBe(
      '<p><strong class="a b c">s</strong></p>',
    );
    expect(render('**s**{class="a&nbsp;b"}')).toBe(
      '<p><strong class="a\u00A0b">s</strong></p>',
    );
  });

  test('joins the classes that follow an empty class', () => {
    expect(render('**s**{class="" .a}')).toBe(
      '<p><strong class="a">s</strong></p>',
    );
    expect(render('**s**{class .a}')).toBe(
      '<p><strong class="a">s</strong></p>',
    );
    expect(render('**s**{class=""}')).toBe(
      '<p><strong class="">s</strong></p>',
    );
  });

  test('keeps class where it is first written among the other names', () => {
    expect(render('**s**{#i .a title=t .b}')).toBe(
      '<p><strong id="i" class="a b" title="t">s</strong></p>',
    );
  });

  test('adds classes to the ones the node already has', () => {
    const tree = fromMarkdown('**s**{.a .x #i}', {
      extensions: [attributeSyntax()],
      mdastExtensions: [
        {
          transforms: [
            (root) => {
              const strong = first(root, 'paragraph').children[0];
              if (strong) strong.data = { hProperties: { class: 'x  y' } };
            },
          ],
        },
        attributeFromMarkdown(),
      ],
    });
    expect(first(tree, 'paragraph').children[0]?.data?.hProperties).toEqual({
      className: ['x', 'y', 'a'],
      id: 'i',
    });
  });

  test('writes attributes under their hast property names', () => {
    const p = first(
      parse('**s**{data-foo-bar=x aria-hidden=true disabled key=value}', {
        scope: 'permissive',
      }),
      'paragraph',
    );
    expect(Object.entries(p.children[0]?.data?.hProperties ?? {})).toEqual([
      ['dataFooBar', 'x'],
      ['ariaHidden', 'true'],
      ['disabled', true],
      ['key', 'value'],
    ]);
  });

  test('keeps a boolean attribute written without a value', () => {
    expect(render('**s**{disabled}')).toBe(
      '<p><strong disabled>s</strong></p>',
    );
    expect(render('**s**{hidden}')).toBe('<p><strong hidden>s</strong></p>');
  });

  test('keeps the first value of names that are one attribute in HTML', () => {
    expect(render('**s**{TITLE=a title=b}')).toBe(
      '<p><strong title="a">s</strong></p>',
    );
    expect(render('**s**{ID=a #b}')).toBe('<p><strong id="a">s</strong></p>');
    expect(render('**s**{.a CLASS=b}')).toBe(
      '<p><strong class="a b">s</strong></p>',
    );
  });

  test('merges classes written under other names in source order', () => {
    expect(render('**s**{CLASS=a CLASS=b}')).toBe(
      '<p><strong class="a b">s</strong></p>',
    );
    expect(render('**s**{.a CLASS=b .c}')).toBe(
      '<p><strong class="a b c">s</strong></p>',
    );
  });

  test('drops the names that property-information does not resolve', () => {
    expect(render('**s**{__proto__=x}')).toBe('<p><strong>s</strong></p>');
    expect(render('**s**{constructor=x}')).toBe('<p><strong>s</strong></p>');
    expect(render('**s**{.a __PROTO__=x #i Constructor=y toString=z}')).toBe(
      '<p><strong class="a" id="i" tostring="z">s</strong></p>',
    );
  });

  test('replaces an attribute the node already has under another name', () => {
    const tree = fromMarkdown('**s**{data-x=2}', {
      extensions: [attributeSyntax()],
      mdastExtensions: [
        {
          transforms: [
            (root) => {
              const strong = first(root, 'paragraph').children[0];
              if (strong) strong.data = { hProperties: { 'data-x': '1' } };
            },
          ],
        },
        attributeFromMarkdown(),
      ],
    });
    expect(first(tree, 'paragraph').children[0]?.data?.hProperties).toEqual({
      dataX: '2',
    });
  });

  test('attaches to image, link and link reference', () => {
    expect(render('![alt](img.jpg){height=50}')).toBe(
      '<p><img src="img.jpg" alt="alt" height="50"></p>',
    );
    expect(render('[link](url){rel="external"}')).toBe(
      '<p><a href="url" rel="external">link</a></p>',
    );
    expect(
      render('[Google][google]{hreflang="en"}\n\n[google]: https://g.com'),
    ).toBe('<p><a href="https://g.com" hreflang="en">Google</a></p>');
  });

  test('attaches to delete and footnote reference (GFM)', () => {
    expect(render('~~gone~~{.x}')).toBe('<p><del class="x">gone</del></p>');
    expect(render('text[^1]{.note}\n\n[^1]: Note')).toContain('class="note"');
  });

  test('handles several lists in one paragraph', () => {
    expect(render('*a*{.x} and **b**{.y}')).toBe(
      '<p><em class="x">a</em> and <strong class="y">b</strong></p>',
    );
  });

  test('boolean and empty lists', () => {
    expect(render('**bold**{awesome}')).toBe(
      '<p><strong awesome="">bold</strong></p>',
    );
    expect(render('**bold**{}')).toBe('<p><strong>bold</strong></p>');
  });

  test('decodes character references in values', () => {
    expect(render('**bold**{title="a &amp; b"}')).toBe(
      '<p><strong title="a &#x26; b">bold</strong></p>',
    );
  });

  test('a list that follows text stays text, as written', () => {
    expect(render('This is {not, valid} text')).toBe(
      '<p>This is {not, valid} text</p>',
    );
    expect(render('{.class} some text')).toBe('<p>{.class} some text</p>');
    expect(render('word {key=value} word')).toBe(
      '<p>word {key=value} word</p>',
    );
  });

  test('a list separated from the target by a space stays text', () => {
    expect(render('**bold** {.class}')).toBe(
      '<p><strong>bold</strong> {.class}</p>',
    );
  });

  test('invalid lists stay text', () => {
    expect(render('**bold**{.class')).toBe(
      '<p><strong>bold</strong>{.class</p>',
    );
    expect(render('**bold**{=value}')).toBe(
      '<p><strong>bold</strong>{=value}</p>',
    );
    expect(render('**bold**{.class\n}')).toBe(
      '<p><strong>bold</strong>{.class\n}</p>',
    );
  });
});

describe('heading', () => {
  test('attaches a trailing list to the heading and trims the text', () => {
    const heading = first(parse('# Title {.class}'), 'heading');
    expect(heading.data?.hProperties).toEqual({ className: ['class'] });
    expect(heading.children).toEqual([
      expect.objectContaining({ type: 'text', value: 'Title' }),
    ]);
  });

  test('works without a space before the list', () => {
    expect(render('# Title{.class}')).toBe('<h1 class="class">Title</h1>');
  });

  test('works when the heading ends with an inline element (#46)', () => {
    expect(render('# Heading *test* {#foo}')).toBe(
      '<h1 id="foo">Heading <em>test</em></h1>',
    );
    expect(render('## Heading <span>Test</span>  {#test lang=en}')).toBe(
      '<h2 id="test" lang="en">Heading <span>Test</span></h2>',
    );
  });

  test('works with closing hashes', () => {
    expect(render('## Title {.just-a-heading} ##')).toBe(
      '<h2 class="just-a-heading">Title</h2>',
    );
  });

  test('attaches only the last of several trailing lists', () => {
    expect(render('# Title {.a} {.b}')).toBe('<h1 class="b">Title {.a}</h1>');
    expect(render('# Title {.a}{.b}')).toBe('<h1 class="b">Title {.a}</h1>');
    expect(render('# Title {#x} {#y}')).toBe('<h1 id="y">Title {#x}</h1>');
    expect(render('# *Title*{.a} {.b}')).toBe(
      '<h1 class="b"><em class="a">Title</em></h1>',
    );
  });

  test('a heading that holds only a list keeps it as text', () => {
    const heading = first(parse('# {.class}'), 'heading');
    expect(heading.data).toBeUndefined();
    expect(render('# {.class}')).toBe('<h1>{.class}</h1>');
  });

  test('a list in the middle of a heading attaches to the inline before it', () => {
    expect(render('# A *b*{.x} c')).toBe('<h1>A <em class="x">b</em> c</h1>');
  });

  test('can be disabled', () => {
    expect(render('# Title {.class}', { enableAtxHeaderInline: false })).toBe(
      '<h1>Title {.class}</h1>',
    );
  });
});

describe('list alone on its line', () => {
  test('is a paragraph after a heading', () => {
    expect(render('# Title\n{.class}')).toBe('<h1>Title</h1>\n<p>{.class}</p>');
    expect(render('Title\n=====\n{.class}')).toBe(
      '<h1>Title</h1>\n<p>{.class}</p>',
    );
    expect(render('> # Title\n> {.class}')).toBe(
      '<blockquote>\n<h1>Title</h1>\n<p>{.class}</p>\n</blockquote>',
    );
  });

  test('is a paragraph after fenced code', () => {
    expect(render('```\nx\n```\n{.class}')).toBe(
      '<pre><code>x\n</code></pre>\n<p>{.class}</p>',
    );
  });

  test('continues a paragraph', () => {
    expect(render('text\n{.class}')).toBe('<p>text\n{.class}</p>');
  });
});

describe('scope', () => {
  test('extended (default) keeps global, aria-* and data-*, drops the rest', () => {
    expect(
      render('**bold**{style="color:red" onclick="evil()" custom="x"}', {}),
    ).toBe('<p><strong style="color:red">bold</strong></p>');
    expect(render('**bold**{aria-label="t" data-id="1"}', {})).toBe(
      '<p><strong aria-label="t" data-id="1">bold</strong></p>',
    );
    expect(render('![t](i.jpg){data--id=2}', {})).toBe(
      '<p><img src="i.jpg" alt="t"></p>',
    );
  });

  test('extended keeps element-specific attributes', () => {
    expect(render('![t](i.jpg){height=50}', {})).toBe(
      '<p><img src="i.jpg" alt="t" height="50"></p>',
    );
  });

  test('extend adds names per node type or for every type', () => {
    expect(
      render('![t](i.jpg){quality="80" awesomeness="max"}', {
        extend: { image: ['quality'] },
      }),
    ).toBe('<p><img src="i.jpg" alt="t" quality="80"></p>');
    expect(
      render('**b**{ex-attr="true"}', { extend: { '*': ['ex-attr'] } }),
    ).toBe('<p><strong ex-attr="true">b</strong></p>');
  });

  test('permissive keeps everything but DOM event handlers', () => {
    expect(render('**b**{custom="v" onclick="evil()"}')).toBe(
      '<p><strong custom="v">b</strong></p>',
    );
    expect(
      render('**b**{onclick="fn()"}', {
        scope: 'permissive',
        allowDangerousDOMEventHandlers: true,
      }),
    ).toBe('<p><strong onclick="fn()">b</strong></p>');
  });

  test('a list whose attributes are all filtered leaves no data', () => {
    const p = first(
      parse('**b**{onclick="evil()"}', { scope: 'permissive' }),
      'paragraph',
    );
    expect(p.children[0]?.data).toBeUndefined();
  });

  test('none drops everything', () => {
    expect(render('**b**{.x}', { scope: 'none' })).toBe(
      '<p><strong>b</strong></p>',
    );
  });
});

describe('fenced code info string', () => {
  test('is left to the consumer (meta is kept as written)', () => {
    const code = first(parse('```js title=app.js {#code-id}\nx\n```'), 'code');
    expect(code.lang).toBe('js');
    expect(code.meta).toBe('title=app.js {#code-id}');
    expect(code.data).toBeUndefined();
  });
});
