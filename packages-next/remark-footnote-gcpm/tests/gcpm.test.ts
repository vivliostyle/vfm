import rehypeStringify from 'rehype-stringify';
import { mdast as footnoteInline } from '@vivliostyle/remark-footnote-inline-next';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createGcpmFootnotePlugin,
  type GcpmFootnoteOptions,
} from '../src/index.ts';

/**
 * Render Markdown through the footnote-relevant subset of the VFM pipeline so
 * the plugin can be exercised in isolation. Output is partial (no `<head>` /
 * `<body>`), matching the expected strings migrated verbatim from
 * `vfm/tests/footnotes.test.ts`.
 * @param md - Markdown source.
 * @param options - Footnote options.
 * @returns Processed VFile with the rendered HTML as `value`.
 */
const process = (
  md: string,
  options: GcpmFootnoteOptions = { mode: 'gcpm' },
) => {
  const { toHastHandlers, hastTransformer } = createGcpmFootnotePlugin(options);
  return unified()
    .use([
      remarkParse,
      remarkGfm,
      footnoteInline,
      [
        remarkRehype,
        {
          allowDangerousHtml: true,
          handlers: Object.fromEntries(
            Object.entries(toHastHandlers).filter(([, v]) => v !== undefined),
          ),
        },
      ],
      hastTransformer,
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
const stringify = (md: string, options?: GcpmFootnoteOptions): string =>
  String(process(md, options));

test('basic', () => {
  const md = `VFM is developed in the GitHub repository[^1].

[^1]: [VFM](https://github.com/vivliostyle/vfm)`;
  const received = stringify(md);
  const expected = `<p>VFM is developed in the GitHub repository<span class="footnote" id="fn-1" role="doc-footnote"><a href="https://github.com/vivliostyle/vfm">VFM</a></span>.</p>`;
  assert.strictEqual(received, expected);
});

test('inline footnote', () => {
  const md = `Footnotes can also be written inline^[This part is a footnote.].`;
  const received = stringify(md);
  const expected = `<p>Footnotes can also be written inline<span class="footnote" id="fn-1" role="doc-footnote">This part is a footnote.</span>.</p>`;
  assert.strictEqual(received, expected);
});

test('multiple footnotes', () => {
  const md = `First reference[^1].
Second reference[^2].

[^1]: First footnote content

[^2]: Second footnote content`;
  const received = stringify(md);
  const expected = `<p>First reference<span class="footnote" id="fn-1" role="doc-footnote">First footnote content</span>.
Second reference<span class="footnote" id="fn-2" role="doc-footnote">Second footnote content</span>.</p>`;
  assert.strictEqual(received, expected);
});

test('custom properties', () => {
  const md = `Reference[^1].

[^1]: Footnote with custom props`;
  const received = stringify(md, {
    mode: 'gcpm',
    body: { class: 'my-footnote', 'data-type': 'note' },
  });
  const expected = `<p>Reference<span id="fn-1" role="doc-footnote" class="my-footnote" data-type="note">Footnote with custom props</span>.</p>`;
  assert.strictEqual(received, expected);
});

test('custom properties with id override', () => {
  const md = `Reference[^1].

[^1]: Footnote with custom id`;
  const received = stringify(md, {
    mode: 'gcpm',
    body: { id: 'custom-id', class: 'my-footnote' },
  });
  const expected = `<p>Reference<span id="custom-id" role="doc-footnote" class="my-footnote">Footnote with custom id</span>.</p>`;
  assert.strictEqual(received, expected);
});

test('no footnotes present', () => {
  const md = `Just plain text without footnotes.`;
  const received = stringify(md);
  const expected = `<p>Just plain text without footnotes.</p>`;
  assert.strictEqual(received, expected);
});

test('factory selector class via shorthand', () => {
  const md = `Reference[^1].

[^1]: Footnote content`;
  const received = stringify(md, {
    mode: 'gcpm',
    body:
      ({ h }) =>
      (props, children) =>
        h('.foobar', props, ...children),
  });
  const expected = `<p>Reference<span class="foobar" id="fn-1" role="doc-footnote">Footnote content</span>.</p>`;
  assert.strictEqual(received, expected);
});

test('outputs only the leading paragraph of a multi-block definition', () => {
  const md = `Text[^1].

[^1]: First paragraph.

    Second paragraph.

    - item`;
  const received = stringify(md);
  const expected = `<p>Text<span class="footnote" id="fn-1" role="doc-footnote">First paragraph.</span>.</p>`;
  assert.strictEqual(received, expected);
});

test('outputs an empty footnote when the definition does not start with a paragraph', () => {
  const md = `Text[^1].

[^1]: - item

    Paragraph after the list.`;
  const received = stringify(md);
  const expected = `<p>Text<span class="footnote" id="fn-1" role="doc-footnote"></span>.</p>`;
  assert.strictEqual(received, expected);
});

test('warns once when multiple blocks follow the leading paragraph', () => {
  const md = `Text[^1] and again[^1].

[^1]: First paragraph.

    Second paragraph.

    - item`;
  const { messages } = process(md);
  assert.deepStrictEqual(messages.map(String), [
    '5:5-5:22: Footnote content after the first paragraph is omitted in `gcpm` mode',
  ]);
  assert.strictEqual(messages[0]?.fatal, false);
  assert.strictEqual(messages[0]?.source, 'remark-footnote-gcpm');
  assert.strictEqual(messages[0]?.ruleId, 'leading-paragraph');
});

test('warns when a definition does not start with a paragraph', () => {
  const md = `Text[^1].

[^1]: - item

    Paragraph after the list.`;
  const { messages } = process(md);
  assert.deepStrictEqual(messages.map(String), [
    '3:7-3:13: Footnote definition does not start with a paragraph; content is omitted in `gcpm` mode',
  ]);
  assert.strictEqual(messages[0]?.fatal, false);
  assert.strictEqual(messages[0]?.source, 'remark-footnote-gcpm');
  assert.strictEqual(messages[0]?.ruleId, 'leading-paragraph');
});

test('does not warn for single-paragraph footnotes', () => {
  const md = `Text[^1] and inline^[Inline note].

[^1]: First line
    second line.`;
  assert.deepStrictEqual(process(md).messages, []);
});

// Each `float: footnote` element is its own footnote with its own
// ::footnote-call and ::footnote-marker, so duplicating the <span> would
// produce multiple footnotes with the same text.  Instead, GCPM emits the
// <span class="footnote"> only once and uses
// <a class="footnote-duplicated-call"> for later references.
//
// CSS to show the same number at the duplicated call site:
//
//   .footnote-duplicated-call::before {
//     content: target-counter(attr(href url), footnote);
//   }
//
// Style it to match .footnote::footnote-call.

test('same footnote referenced from multiple locations', () => {
  const md = `Aaa[^a] bbb[^b].

Ccc aaa[^a].

[^a]: Aaaaaa
[^b]: Bbbbbb`;
  const received = stringify(md);
  const expected = `<p>Aaa<span class="footnote" id="fn-a" role="doc-footnote">Aaaaaa</span> bbb<span class="footnote" id="fn-b" role="doc-footnote">Bbbbbb</span>.</p>
<p>Ccc aaa<a href="#fn-a" class="footnote-duplicated-call" role="doc-noteref"></a>.</p>`;
  assert.strictEqual(received, expected);
});

test('duplicatedCall with Properties customization', () => {
  const md = `Aaa[^a].

Bbb[^a].

[^a]: Aaaaaa`;
  const received = stringify(md, {
    mode: 'gcpm',
    duplicatedCall: { 'data-custom': 'true' },
  });
  const expected = `<p>Aaa<span class="footnote" id="fn-a" role="doc-footnote">Aaaaaa</span>.</p>
<p>Bbb<a href="#fn-a" class="footnote-duplicated-call" role="doc-noteref" data-custom="true"></a>.</p>`;
  assert.strictEqual(received, expected);
});

test('duplicatedCall with factory customization', () => {
  const md = `Aaa[^a].

Bbb[^a].

[^a]: Aaaaaa`;
  const received = stringify(md, {
    mode: 'gcpm',
    duplicatedCall:
      ({ h }) =>
      (props) =>
        h('a', { ...props, 'data-factory': 'yes' }),
  });
  const expected = `<p>Aaa<span class="footnote" id="fn-a" role="doc-footnote">Aaaaaa</span>.</p>
<p>Bbb<a href="#fn-a" class="footnote-duplicated-call" role="doc-noteref" data-factory="yes"></a>.</p>`;
  assert.strictEqual(received, expected);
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
 * of the note bodies reversed.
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
    '<td>bar<span class="footnote" id="fn-fn1" role="doc-footnote">fn1</span></td>',
    '<td>baz<span class="footnote" id="fn-fn2" role="doc-footnote">fn2</span></td>',
    '<td>bee<span class="footnote" id="fn-fn3" role="doc-footnote">fn3</span></td>',
  ]);
});
