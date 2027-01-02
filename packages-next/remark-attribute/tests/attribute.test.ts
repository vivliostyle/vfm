import { fromMarkdown } from 'mdast-util-from-markdown';
import type * as mdast from 'mdast';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  attributeFromMarkdown,
  attributeSyntax,
  mdast as attribute,
  type Options,
} from '../src/index.ts';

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
    assert.strictEqual(p.children.length, 1);
    assert.strictEqual(p.children[0]?.type, 'strong');
    assert.deepStrictEqual(p.children[0]?.data?.hProperties, {
      className: ['myclass'],
    });
  });

  test('attaches {#id} to emphasis', () => {
    const p = first(parse('*em*{#myid}'), 'paragraph');
    assert.deepStrictEqual(p.children[0]?.data?.hProperties, { id: 'myid' });
  });

  test('attaches key=value to inline code', () => {
    const p = first(parse('`code`{style="color:red"}'), 'paragraph');
    assert.strictEqual(p.children[0]?.type, 'inlineCode');
    assert.deepStrictEqual(p.children[0]?.data?.hProperties, {
      style: 'color:red',
    });
  });

  test('attaches several attributes in source order', () => {
    const p = first(
      parse('**bold**{#id .class style="color:red"}'),
      'paragraph',
    );
    assert.deepStrictEqual(
      Object.entries(p.children[0]?.data?.hProperties ?? {}),
      [
        ['id', 'id'],
        ['className', ['class']],
        ['style', 'color:red'],
      ],
    );
  });

  test('joins class shortcuts and merges with an id shortcut', () => {
    assert.strictEqual(
      render('*em*{#myid.cls1.cls2}'),
      '<p><em id="myid" class="cls1 cls2">em</em></p>',
    );
  });

  test('keeps the first value of a repeated name other than class', () => {
    assert.strictEqual(
      render('**s**{#x #y}'),
      '<p><strong id="x">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{id=x #y}'),
      '<p><strong id="x">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{#x id=y}'),
      '<p><strong id="x">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{k=1 k=2}'),
      '<p><strong k="1">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{k k=2}'),
      '<p><strong k="">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{.a class=b .c}'),
      '<p><strong class="a b c">s</strong></p>',
    );
  });

  test('joins the values of class into a set of class names', () => {
    assert.strictEqual(
      render('**s**{.a .b .a}'),
      '<p><strong class="a b">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{.a class="b a" .c}'),
      '<p><strong class="a b c">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{class=" a&#9;b  c "}'),
      '<p><strong class="a b c">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{class="a&nbsp;b"}'),
      '<p><strong class="a\u00A0b">s</strong></p>',
    );
  });

  test('joins the classes that follow an empty class', () => {
    assert.strictEqual(
      render('**s**{class="" .a}'),
      '<p><strong class="a">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{class .a}'),
      '<p><strong class="a">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{class=""}'),
      '<p><strong class="">s</strong></p>',
    );
  });

  test('keeps class where it is first written among the other names', () => {
    assert.strictEqual(
      render('**s**{#i .a title=t .b}'),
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
    assert.deepStrictEqual(
      first(tree, 'paragraph').children[0]?.data?.hProperties,
      {
        className: ['x', 'y', 'a'],
        id: 'i',
      },
    );
  });

  test('writes attributes under their hast property names', () => {
    const p = first(
      parse('**s**{data-foo-bar=x aria-hidden=true disabled key=value}', {
        scope: 'permissive',
      }),
      'paragraph',
    );
    assert.deepStrictEqual(
      Object.entries(p.children[0]?.data?.hProperties ?? {}),
      [
        ['dataFooBar', 'x'],
        ['ariaHidden', 'true'],
        ['disabled', true],
        ['key', 'value'],
      ],
    );
  });

  test('keeps a boolean attribute written without a value', () => {
    assert.strictEqual(
      render('**s**{disabled}'),
      '<p><strong disabled>s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{hidden}'),
      '<p><strong hidden>s</strong></p>',
    );
  });

  test('keeps the first value of names that are one attribute in HTML', () => {
    assert.strictEqual(
      render('**s**{TITLE=a title=b}'),
      '<p><strong title="a">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{ID=a #b}'),
      '<p><strong id="a">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{.a CLASS=b}'),
      '<p><strong class="a b">s</strong></p>',
    );
  });

  test('merges classes written under other names in source order', () => {
    assert.strictEqual(
      render('**s**{CLASS=a CLASS=b}'),
      '<p><strong class="a b">s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{.a CLASS=b .c}'),
      '<p><strong class="a b c">s</strong></p>',
    );
  });

  test('drops the names that property-information does not resolve', () => {
    assert.strictEqual(
      render('**s**{__proto__=x}'),
      '<p><strong>s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{constructor=x}'),
      '<p><strong>s</strong></p>',
    );
    assert.strictEqual(
      render('**s**{.a __PROTO__=x #i Constructor=y toString=z}'),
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
    assert.deepStrictEqual(
      first(tree, 'paragraph').children[0]?.data?.hProperties,
      {
        dataX: '2',
      },
    );
  });

  test('attaches to image, link and link reference', () => {
    assert.strictEqual(
      render('![alt](img.jpg){height=50}'),
      '<p><img src="img.jpg" alt="alt" height="50"></p>',
    );
    assert.strictEqual(
      render('[link](url){rel="external"}'),
      '<p><a href="url" rel="external">link</a></p>',
    );
    assert.strictEqual(
      render('[Google][google]{hreflang="en"}\n\n[google]: https://g.com'),
      '<p><a href="https://g.com" hreflang="en">Google</a></p>',
    );
  });

  test('attaches to delete and footnote reference (GFM)', () => {
    assert.strictEqual(
      render('~~gone~~{.x}'),
      '<p><del class="x">gone</del></p>',
    );
    assert.ok(render('text[^1]{.note}\n\n[^1]: Note').includes('class="note"'));
  });

  test('handles several lists in one paragraph', () => {
    assert.strictEqual(
      render('*a*{.x} and **b**{.y}'),
      '<p><em class="x">a</em> and <strong class="y">b</strong></p>',
    );
  });

  test('boolean and empty lists', () => {
    assert.strictEqual(
      render('**bold**{awesome}'),
      '<p><strong awesome="">bold</strong></p>',
    );
    assert.strictEqual(render('**bold**{}'), '<p><strong>bold</strong></p>');
  });

  test('decodes character references in values', () => {
    assert.strictEqual(
      render('**bold**{title="a &amp; b"}'),
      '<p><strong title="a &#x26; b">bold</strong></p>',
    );
  });

  test('a list that follows text stays text, as written', () => {
    assert.strictEqual(
      render('This is {not, valid} text'),
      '<p>This is {not, valid} text</p>',
    );
    assert.strictEqual(
      render('{.class} some text'),
      '<p>{.class} some text</p>',
    );
    assert.strictEqual(
      render('word {key=value} word'),
      '<p>word {key=value} word</p>',
    );
  });

  test('a list separated from the target by a space stays text', () => {
    assert.strictEqual(
      render('**bold** {.class}'),
      '<p><strong>bold</strong> {.class}</p>',
    );
  });

  test('invalid lists stay text', () => {
    assert.strictEqual(
      render('**bold**{.class'),
      '<p><strong>bold</strong>{.class</p>',
    );
    assert.strictEqual(
      render('**bold**{=value}'),
      '<p><strong>bold</strong>{=value}</p>',
    );
    assert.strictEqual(
      render('**bold**{.class\n}'),
      '<p><strong>bold</strong>{.class\n}</p>',
    );
  });
});

describe('heading', () => {
  test('attaches a trailing list to the heading and trims the text', () => {
    const heading = first(parse('# Title {.class}'), 'heading');
    assert.deepStrictEqual(heading.data?.hProperties, { className: ['class'] });
    assert.strictEqual(heading.children.length, 1);
    assert.partialDeepStrictEqual(heading.children[0], {
      type: 'text',
      value: 'Title',
    });
  });

  test('works without a space before the list', () => {
    assert.strictEqual(
      render('# Title{.class}'),
      '<h1 class="class">Title</h1>',
    );
  });

  test('works when the heading ends with an inline element (#46)', () => {
    assert.strictEqual(
      render('# Heading *test* {#foo}'),
      '<h1 id="foo">Heading <em>test</em></h1>',
    );
    assert.strictEqual(
      render('## Heading <span>Test</span>  {#test lang=en}'),
      '<h2 id="test" lang="en">Heading <span>Test</span></h2>',
    );
  });

  test('leaves a list right after an inline element to that element', () => {
    for (const [source, expected] of [
      ['A **b**{.x}', 'A <strong class="x">b</strong>'],
      ['A *b*{.x}', 'A <em class="x">b</em>'],
      ['A `b`{.x}', 'A <code class="x">b</code>'],
      ['A ~~b~~{.x}', 'A <del class="x">b</del>'],
      ['A [b](c){.x}', 'A <a href="c" class="x">b</a>'],
      ['A ![b](c){.x}', 'A <img src="c" alt="b" class="x">'],
      ['**b**{.x}', '<strong class="x">b</strong>'],
    ] as const) {
      const html = `<h1>${expected}</h1>`;
      assert.strictEqual(render(`# ${source}`), html);
      assert.strictEqual(render(`# ${source} #`), html);
      assert.strictEqual(render(`${source}\n===`), html);
    }
    assert.strictEqual(
      render('# A [b]{.x}\n\n[b]: c'),
      '<h1>A <a href="c" class="x">b</a></h1>',
    );
  });

  test('works with closing hashes', () => {
    assert.strictEqual(
      render('## Title {.just-a-heading} ##'),
      '<h2 class="just-a-heading">Title</h2>',
    );
  });

  test('attaches only the last of several trailing lists', () => {
    assert.strictEqual(
      render('# Title {.a} {.b}'),
      '<h1 class="b">Title {.a}</h1>',
    );
    assert.strictEqual(
      render('# Title {.a}{.b}'),
      '<h1 class="b">Title {.a}</h1>',
    );
    assert.strictEqual(
      render('# Title {#x} {#y}'),
      '<h1 id="y">Title {#x}</h1>',
    );
    assert.strictEqual(
      render('# *Title*{.a} {.b}'),
      '<h1 class="b"><em class="a">Title</em></h1>',
    );
  });

  test('a heading that holds only a list keeps it as text', () => {
    const heading = first(parse('# {.class}'), 'heading');
    assert.strictEqual(heading.data, undefined);
    assert.strictEqual(render('# {.class}'), '<h1>{.class}</h1>');
  });

  test('a list in the middle of a heading attaches to the inline before it', () => {
    assert.strictEqual(
      render('# A *b*{.x} c'),
      '<h1>A <em class="x">b</em> c</h1>',
    );
  });

  test('can be disabled', () => {
    assert.strictEqual(
      render('# Title {.class}', { enableAtxHeaderInline: false }),
      '<h1>Title {.class}</h1>',
    );
  });
});

describe('list alone on its line', () => {
  test('is a paragraph after a heading', () => {
    assert.strictEqual(
      render('# Title\n{.class}'),
      '<h1>Title</h1>\n<p>{.class}</p>',
    );
    assert.strictEqual(
      render('Title\n=====\n{.class}'),
      '<h1>Title</h1>\n<p>{.class}</p>',
    );
    assert.strictEqual(
      render('> # Title\n> {.class}'),
      '<blockquote>\n<h1>Title</h1>\n<p>{.class}</p>\n</blockquote>',
    );
  });

  test('is a paragraph after fenced code', () => {
    assert.strictEqual(
      render('```\nx\n```\n{.class}'),
      '<pre><code>x\n</code></pre>\n<p>{.class}</p>',
    );
  });

  test('continues a paragraph', () => {
    assert.strictEqual(render('text\n{.class}'), '<p>text\n{.class}</p>');
  });
});

describe('scope', () => {
  test('extended (default) keeps global, aria-* and data-*, drops the rest', () => {
    assert.strictEqual(
      render('**bold**{style="color:red" onclick="evil()" custom="x"}', {}),
      '<p><strong style="color:red">bold</strong></p>',
    );
    assert.strictEqual(
      render('**bold**{aria-label="t" data-id="1"}', {}),
      '<p><strong aria-label="t" data-id="1">bold</strong></p>',
    );
    assert.strictEqual(
      render('![t](i.jpg){data--id=2}', {}),
      '<p><img src="i.jpg" alt="t"></p>',
    );
  });

  test('extended keeps element-specific attributes', () => {
    assert.strictEqual(
      render('![t](i.jpg){height=50}', {}),
      '<p><img src="i.jpg" alt="t" height="50"></p>',
    );
  });

  test('extend adds names per node type or for every type', () => {
    assert.strictEqual(
      render('![t](i.jpg){quality="80" awesomeness="max"}', {
        extend: { image: ['quality'] },
      }),
      '<p><img src="i.jpg" alt="t" quality="80"></p>',
    );
    assert.strictEqual(
      render('**b**{ex-attr="true"}', { extend: { '*': ['ex-attr'] } }),
      '<p><strong ex-attr="true">b</strong></p>',
    );
  });

  test('permissive keeps everything but DOM event handlers', () => {
    assert.strictEqual(
      render('**b**{custom="v" onclick="evil()"}'),
      '<p><strong custom="v">b</strong></p>',
    );
    assert.strictEqual(
      render('**b**{onclick="fn()"}', {
        scope: 'permissive',
        allowDangerousDOMEventHandlers: true,
      }),
      '<p><strong onclick="fn()">b</strong></p>',
    );
  });

  test('a list whose attributes are all filtered leaves no data', () => {
    const p = first(
      parse('**b**{onclick="evil()"}', { scope: 'permissive' }),
      'paragraph',
    );
    assert.strictEqual(p.children[0]?.data, undefined);
  });

  test('none drops everything', () => {
    assert.strictEqual(
      render('**b**{.x}', { scope: 'none' }),
      '<p><strong>b</strong></p>',
    );
  });
});

describe('fenced code info string', () => {
  test('is left to the consumer (meta is kept as written)', () => {
    const code = first(parse('```js title=app.js {#code-id}\nx\n```'), 'code');
    assert.strictEqual(code.lang, 'js');
    assert.strictEqual(code.meta, 'title=app.js {#code-id}');
    assert.strictEqual(code.data, undefined);
  });
});
