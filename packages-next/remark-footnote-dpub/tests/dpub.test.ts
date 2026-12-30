import rehypeRaw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';
import { mdast as footnoteInline } from '@vivliostyle/remark-footnote-inline-next';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { type PluggableList, unified } from 'unified';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createDpubFootnotePlugin,
  type DpubFootnoteOptions,
  settleDpubFootnotePositions,
} from '../src/index.ts';

/**
 * Render Markdown through the footnote-relevant subset of the VFM pipeline so
 * the plugin can be exercised in isolation. Output is partial (no `<head>` /
 * `<body>`), matching the expected strings migrated verbatim from
 * `vfm/tests/footnotes.test.ts`.
 * @param md - Markdown source.
 * @param options - Footnote options.
 * @param afterRaw - Plugins to run right after rehype-raw.
 * @returns Processed VFile with the rendered HTML as `value`.
 */
const process = (
  md: string,
  options: DpubFootnoteOptions = { mode: 'dpub' },
  afterRaw: PluggableList = [settleDpubFootnotePositions],
) => {
  const { toHastHandlers } = createDpubFootnotePlugin(options);
  return unified()
    .use([
      remarkParse,
      remarkGfm,
      footnoteInline,
      [remarkRehype, { allowDangerousHtml: true, handlers: toHastHandlers }],
      rehypeRaw,
      ...afterRaw,
      rehypeStringify,
    ])
    .processSync(md);
};

/**
 * Render Markdown to HTML with {@link process}.
 * @param md - Markdown source.
 * @param options - Footnote options.
 * @returns HTML.
 */
const stringify = (md: string, options?: DpubFootnoteOptions): string =>
  String(process(md, options));

test('basic reference footnote', () => {
  const md = `Text with footnote[^1].

[^1]: Footnote content`;
  const received = stringify(md);
  const expected = `<p>Text with footnote<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('inline footnote', () => {
  const md = `Text with inline^[Inline content].`;
  const received = stringify(md);
  const expected = `<p>Text with inline<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p><aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Inline content</aside>`;
  assert.strictEqual(received, expected);
});

test('multiple footnotes in same paragraph', () => {
  const md = `First[^1] and second[^2].

[^1]: First note

[^2]: Second note`;
  const received = stringify(md);
  const expected = `<p>First<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a> and second<a id="fnref2" href="#fn2" class="footnote-ref" role="doc-noteref"><sup>2</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>First note</aside>
<aside id="fn2" class="footnote" role="doc-footnote"><a href="#fnref2" class="footnote-back" role="doc-backlink"><sup>2</sup></a>Second note</aside>`;
  assert.strictEqual(received, expected);
});

test('footnotes in different paragraphs', () => {
  const md = `First paragraph[^1].

Second paragraph[^2].

[^1]: First note

[^2]: Second note`;
  const received = stringify(md);
  const expected = `<p>First paragraph<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<p>Second paragraph<a id="fnref2" href="#fn2" class="footnote-ref" role="doc-noteref"><sup>2</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>First note</aside>
<aside id="fn2" class="footnote" role="doc-footnote"><a href="#fnref2" class="footnote-back" role="doc-backlink"><sup>2</sup></a>Second note</aside>`;
  assert.strictEqual(received, expected);
});

test('no footnotes present', () => {
  const md = `Just plain text.`;
  const received = stringify(md);
  const expected = `<p>Just plain text.</p>`;
  assert.strictEqual(received, expected);
});

test('aside at definition position, not call position', () => {
  const md = `test[^1]

one more line

[^1]: footnote body`;
  const received = stringify(md);
  const expected = `<p>test<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p>
<p>one more line</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>footnote body</aside>`;
  assert.strictEqual(received, expected);
});

test('aside placed at definition position outside transparent element', () => {
  const md = `<del>

Text with footnote[^1].

</del>

[^1]: Deleted footnote`;
  const received = stringify(md);
  const expected = `<del>
<p>Text with footnote<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
</del>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Deleted footnote</aside>`;
  assert.strictEqual(received, expected);
});

test('aside escapes recursively through nested transparent elements', () => {
  const md = `<del><ins>Text[^1]</ins></del> after.

[^1]: Nested footnote`;
  const received = stringify(md);
  const expected = `<p><del><ins>Text<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></ins></del> after.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Nested footnote</aside>`;
  assert.strictEqual(received, expected);
});

test('call props on reference', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, { mode: 'dpub', call: { class: 'my-ref' } });
  const expected = `<p>Reference<a id="fnref1" href="#fn1" class="my-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('body props on aside', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, { mode: 'dpub', body: { class: 'my-note' } });
  const expected = `<p>Reference<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="my-note" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('body factory can customize backlink', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, {
    mode: 'dpub',
    // backlink is typed as DpubBacklink, so it can be customized
    // in a type-safe manner
    body:
      ({ h }) =>
      (props, [backlink, ...content]) =>
        h('aside', props, backlink, ') ', ...content),
  });
  const expected = `<p>Reference<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>) Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('call factory selector class via shorthand', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, {
    mode: 'dpub',
    call:
      ({ h }) =>
      (props, children) =>
        h('.foobar', props, ...children),
  });
  const expected = `<p>Reference<a class="foobar footnote-ref" id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('body factory selector class via shorthand', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, {
    mode: 'dpub',
    body:
      ({ h }) =>
      (props, children) =>
        h('.foobar', props, ...children),
  });
  const expected = `<p>Reference<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside class="foobar footnote" id="fn1" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Footnote content</aside>`;
  assert.strictEqual(received, expected);
});

test('same footnote referenced from multiple locations', () => {
  const md = `Aaa[^a] bbb[^b].

Ccc aaa[^a].

[^a]: Aaaaaa
[^b]: Bbbbbb`;
  const received = stringify(md);
  const expected = `<p>Aaa<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a> bbb<a id="fnref2" href="#fn2" class="footnote-ref" role="doc-noteref"><sup>2</sup></a>.</p>
<p>Ccc aaa<a id="fnref1-1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Aaaaaa</aside>
<aside id="fn2" class="footnote" role="doc-footnote"><a href="#fnref2" class="footnote-back" role="doc-backlink"><sup>2</sup></a>Bbbbbb</aside>`;
  assert.strictEqual(received, expected);
});

test('outputs only the leading paragraph of a multi-block definition', () => {
  const md = `Text[^1].

[^1]: First paragraph.

    Second paragraph.

    - item`;
  const received = stringify(md);
  const expected = `<p>Text<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>First paragraph.</aside>`;
  assert.strictEqual(received, expected);
});

test('outputs an empty footnote when the definition does not start with a paragraph', () => {
  const md = `Text[^1].

[^1]: - item

    Paragraph after the list.`;
  const received = stringify(md);
  const expected = `<p>Text<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a></aside>`;
  assert.strictEqual(received, expected);
});

test('warns once when multiple blocks follow the leading paragraph', () => {
  const md = `Text[^1] and again[^1].

[^1]: First paragraph.

    Second paragraph.

    - item`;
  const { messages } = process(md);
  assert.deepStrictEqual(messages.map(String), [
    '5:5-5:22: Footnote content after the first paragraph is omitted in `dpub` mode',
  ]);
  assert.strictEqual(messages[0]?.fatal, false);
  assert.strictEqual(messages[0]?.source, 'remark-footnote-dpub');
  assert.strictEqual(messages[0]?.ruleId, 'leading-paragraph');
});

test('warns when a definition does not start with a paragraph', () => {
  const md = `Text[^1].

[^1]: - item

    Paragraph after the list.`;
  const { messages } = process(md);
  assert.deepStrictEqual(messages.map(String), [
    '3:7-3:13: Footnote definition does not start with a paragraph; content is omitted in `dpub` mode',
  ]);
  assert.strictEqual(messages[0]?.fatal, false);
  assert.strictEqual(messages[0]?.source, 'remark-footnote-dpub');
  assert.strictEqual(messages[0]?.ruleId, 'leading-paragraph');
});

test('does not warn for single-paragraph footnotes', () => {
  const md = `Text[^1] and inline^[Inline note].

[^1]: First line
    second line.`;
  assert.deepStrictEqual(process(md).messages, []);
});

test('raw HTML in a reference footnote', () => {
  const md = `Text[^1].

[^1]: Press <kbd>K</kbd>`;
  const received = stringify(md);
  const expected = `<p>Text<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p>
<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Press <kbd>K</kbd></aside>`;
  assert.strictEqual(received, expected);
});

test('raw HTML in an inline footnote', () => {
  const md = `Text^[Press <kbd>K</kbd>].`;
  const received = stringify(md);
  const expected = `<p>Text<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a>.</p><aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>Press <kbd>K</kbd></aside>`;
  assert.strictEqual(received, expected);
});

const noteref = (index: number) =>
  `<a id="fnref${index}" href="#fn${index}" class="footnote-ref" role="doc-noteref"><sup>${index}</sup></a>`;

const footnote = (index: number, content: string, extraAttributes = '') =>
  `<aside id="fn${index}" class="footnote" role="doc-footnote"${extraAttributes}><a href="#fnref${index}" class="footnote-back" role="doc-backlink"><sup>${index}</sup></a>${content}</aside>`;

for (const [name, md, expected] of [
  [
    'a table',
    '<table><tr><td>\n\nCell^[note]\n\n</td></tr></table>\n\nafter',
    `<table><tbody><tr><td>\n<p>Cell${noteref(1)}</p>\n</td></tr></tbody></table>${footnote(1, 'note')}\n<p>after</p>`,
  ],
  [
    'a list',
    '<ul><li>\n\nitem^[note]\n\n</li></ul>\n\nafter',
    `<ul><li>\n<p>item${noteref(1)}</p>\n</li></ul>${footnote(1, 'note')}\n<p>after</p>`,
  ],
  [
    'a description list',
    '<dl><dt>\n\nterm^[note]\n\n</dt><dd>desc</dd></dl>\n\nafter',
    `<dl><dt>\n<p>term${noteref(1)}</p>\n</dt><dd>desc</dd></dl>${footnote(1, 'note')}\n<p>after</p>`,
  ],
] as const) {
  test(`places an inline footnote after the raw HTML of ${name} that contains its call`, () => {
    assert.strictEqual(stringify(md), expected);
  });
}

test('keeps the order of inline footnotes placed after the same raw HTML table', () => {
  assert.strictEqual(
    stringify(
      '<table><tr><td>\n\nA^[one]\n\n</td><td>\n\nB^[two]\n\n</td></tr></table>\n\nafter',
    ),
    `<table><tbody><tr><td>\n<p>A${noteref(1)}</p>\n</td><td>\n<p>B${noteref(2)}</p>\n</td></tr></tbody></table>${footnote(1, 'one')}${footnote(2, 'two')}\n<p>after</p>`,
  );
});

test('numbers a call inside an inline footnote placed after a raw HTML table by its position there', () => {
  assert.strictEqual(
    stringify(
      '<table><tr><td>\n\nA^[outer ^[inner]]\n\n</td><td>\n\nB^[two]\n\n</td></tr></table>',
    ),
    `<table><tbody><tr><td>\n<p>A${noteref(1)}</p>\n</td><td>\n<p>B${noteref(2)}</p>\n</td></tr></tbody></table>${footnote(1, `outer ${noteref(3)}`)}${footnote(2, 'two')}${footnote(3, 'inner')}`,
  );
});

test('keeps an inline footnote inside a raw HTML flow container', () => {
  assert.strictEqual(
    stringify('<div>\n\ntext^[note]\n\n</div>\n\nafter'),
    `<div>\n<p>text${noteref(1)}</p>${footnote(1, 'note')}\n</div>\n<p>after</p>`,
  );
});

test('keeps a footnote at its definition inside a raw HTML table', () => {
  assert.strictEqual(
    stringify(
      '<table><tr><td>\n\nCell[^a]\n\n[^a]: note\n\n</td></tr></table>\n\nafter',
    ),
    `<table><tbody><tr><td>\n<p>Cell${noteref(1)}</p>\n${footnote(1, 'note')}\n</td></tr></tbody></table>\n<p>after</p>`,
  );
});

test('marks only an inline footnote as provisionally placed until its position is settled', () => {
  const md = 'Text^[note] and[^1].\n\n[^1]: def';
  assert.strictEqual(
    String(process(md, { mode: 'dpub' }, [])),
    `<p>Text${noteref(1)} and${noteref(2)}.</p>${footnote(1, 'note', ' _remark-footnote-dpub-provisional-position=""')}\n${footnote(2, 'def')}`,
  );
  assert.strictEqual(
    stringify(md),
    `<p>Text${noteref(1)} and${noteref(2)}.</p>${footnote(1, 'note')}\n${footnote(2, 'def')}`,
  );
});

// Regression test for https://github.com/vivliostyle/vfm/issues/129
// Footnote references placed inside table cells must resolve to the
// matching footnote body in definition order.

const issue129Md = `| Label     | Col |
|-----------|-----|
| bar[^fn1] | x   |
| baz[^fn2] | x   |
| bee[^fn3] | x   |

[^fn1]: fn1
[^fn2]: fn2
[^fn3]: fn3
`;

/**
 * Assert that every fragment occurs in `received`, in strictly ascending
 * order. Catches fixes that relabel ids correctly but leave the physical order
 * of `<ol>` / `<aside>` reversed.
 * @param received - HTML.
 * @param fragments - Fragments in the expected order.
 */
const expectInOrder = (received: string, fragments: string[]) => {
  fragments
    .map((fragment) => {
      const pos = received.indexOf(fragment);
      assert.ok(pos >= 0, `fragment not found: ${fragment}`);
      return { fragment, pos };
    })
    .flatMap((curr, i, arr) => {
      const prev = arr[i - 1];
      return prev === undefined ? [] : [{ prev, curr }];
    })
    .forEach(({ prev, curr }, i) => {
      assert.ok(
        curr.pos > prev.pos,
        `fragments out of order at index ${i + 1}: ${curr.fragment}`,
      );
    });
};

test('issue #129: table footnote calls resolve to matching bodies', () => {
  const received = stringify(issue129Md);
  expectInOrder(received, [
    '<td>bar<a id="fnref1" href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></td>',
    '<td>baz<a id="fnref2" href="#fn2" class="footnote-ref" role="doc-noteref"><sup>2</sup></a></td>',
    '<td>bee<a id="fnref3" href="#fn3" class="footnote-ref" role="doc-noteref"><sup>3</sup></a></td>',
    '<aside id="fn1" class="footnote" role="doc-footnote"><a href="#fnref1" class="footnote-back" role="doc-backlink"><sup>1</sup></a>fn1</aside>',
    '<aside id="fn2" class="footnote" role="doc-footnote"><a href="#fnref2" class="footnote-back" role="doc-backlink"><sup>2</sup></a>fn2</aside>',
    '<aside id="fn3" class="footnote" role="doc-footnote"><a href="#fnref3" class="footnote-back" role="doc-backlink"><sup>3</sup></a>fn3</aside>',
  ]);
});
